import { Buffer } from 'node:buffer'
import {
  getRequestHeader,
  getResponseHeader,
  getResponseStatus,
  setResponseHeader,
  setResponseStatus,
  type H3Event,
} from 'h3'

// Nitro's Node static handler loads the complete file even for a Range request.
// Slice its resolved buffer so browsers can seek paused video during scroll.
// Do not resolve URLs on disk or interfere with CDN or streamed responses.
export function applyVideoRange(event: H3Event, response: { body?: unknown }) {
  const { body } = response
  if (
    !/^\/videos\/[^/?]+\.mp4(?:\?|$)/i.test(event.path) ||
    !Buffer.isBuffer(body) ||
    getResponseStatus(event) !== 200 ||
    getResponseHeader(event, 'content-type') !== 'video/mp4' ||
    getResponseHeader(event, 'content-encoding') ||
    (event.method !== 'GET' && event.method !== 'HEAD')
  )
    return

  setResponseHeader(event, 'Accept-Ranges', 'bytes')
  if (event.method === 'HEAD') return

  // Ignore malformed and multipart requests, and return the complete representation
  // when a cached partial response refers to a different version of the file.
  const range = getRequestHeader(event, 'range')?.match(/^bytes=(\d*)-(\d*)$/i)
  if (!range || (!range[1] && !range[2])) return
  const validator = getRequestHeader(event, 'if-range')
  if (
    validator &&
    validator !== getResponseHeader(event, 'etag') &&
    validator !== getResponseHeader(event, 'last-modified')
  )
    return

  const size = body.length
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
  if (start > end) {
    setResponseStatus(event, 416)
    setResponseHeader(event, 'Content-Range', `bytes */${size}`)
    setResponseHeader(event, 'Content-Length', 0)
    response.body = Buffer.alloc(0)
    return
  }

  setResponseStatus(event, 206)
  setResponseHeader(event, 'Content-Range', `bytes ${start}-${end}/${size}`)
  setResponseHeader(event, 'Content-Length', end - start + 1)
  response.body = body.subarray(start, end + 1)
}
