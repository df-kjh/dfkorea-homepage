// @vitest-environment node
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { createEvent } from 'h3'
import { describe, expect, it } from 'vitest'
import { applyVideoRange } from './video-range'

function request(
  range?: string,
  path = '/videos/journey.mp4?version=1',
  method = 'GET',
  ifRange?: string,
) {
  const req = new IncomingMessage(new Socket())
  req.url = path
  req.method = method
  if (range) req.headers.range = range
  if (ifRange) req.headers['if-range'] = ifRange
  const res = new ServerResponse(req)
  const response = { body: Buffer.from('0123456789') }
  res.setHeader('Content-Type', 'video/mp4')
  res.setHeader('Content-Length', response.body.length)
  res.setHeader('ETag', '"current"')
  applyVideoRange(createEvent(req, res), response)
  return { res, body: response.body.toString() }
}

describe('Nitro static MP4 range responses', () => {
  it.each([
    ['bytes=2-5', '2-5', '2345'],
    ['bytes=8-', '8-9', '89'],
    ['bytes=-3', '7-9', '789'],
    ['bytes=9-99', '9-9', '9'],
    ['bytes=0-', '0-9', '0123456789'],
  ])('returns an inclusive slice for %s', (range, interval, expected) => {
    const { res, body } = request(range)
    expect(res.statusCode).toBe(206)
    expect(res.getHeader('Accept-Ranges')).toBe('bytes')
    expect(res.getHeader('Content-Range')).toBe(`bytes ${interval}/10`)
    expect(res.getHeader('Content-Length')).toBe(expected.length)
    expect(body).toBe(expected)
  })

  it.each(['bytes=10-', 'bytes=4-2', 'bytes=-0'])('rejects an empty range %s', (range) => {
    const { res, body } = request(range)
    expect(res.statusCode).toBe(416)
    expect(res.getHeader('Content-Range')).toBe('bytes */10')
    expect(res.getHeader('Content-Length')).toBe(0)
    expect(body).toBe('')
  })

  it.each([undefined, 'bytes=0-1,4-5', 'bytes=-', 'other=2-5'])('ignores %s', (range) => {
    const { res, body } = request(range)
    expect(res.statusCode).toBe(200)
    expect(res.getHeader('Content-Range')).toBeUndefined()
    expect(body).toBe('0123456789')
  })

  it('checks If-Range before reusing cached bytes', () => {
    expect(request('bytes=0-1', undefined, 'GET', '"old"').res.statusCode).toBe(200)
    expect(request('bytes=0-1', undefined, 'GET', '"current"').res.statusCode).toBe(206)
  })

  it('advertises range support for HEAD without altering the size or changing API responses', () => {
    const { res } = request('bytes=0-1', undefined, 'HEAD')
    expect(res.statusCode).toBe(200)
    expect(res.getHeader('Content-Length')).toBe(10)
    expect(res.getHeader('Accept-Ranges')).toBe('bytes')
    const api = request('bytes=0-1', '/api/videos/journey.mp4')
    expect(api.res.getHeader('Accept-Ranges')).toBeUndefined()
    expect(api.body).toBe('0123456789')
  })
})
