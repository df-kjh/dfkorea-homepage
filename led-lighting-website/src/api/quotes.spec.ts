import { afterEach, describe, expect, it, vi } from 'vitest'
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { Product } from '@/types'

const initialAdapter = axios.defaults.adapter
afterEach(() => {
  axios.defaults.adapter = initialAdapter
  vi.resetModules()
})

describe('견적 요청 HTTP 계약', () => {
  it('사업자 확인에는 등록정보만 전달하고 연락처와 희망 사양은 최종 요청에 포함한다', async () => {
    const calls: InternalAxiosRequestConfig[] = []
    const expiresAt = new Date(Date.now() + 600000).toISOString()
    // 네트워크로 전송하지 않고 Axios 직렬화와 인증 헤더까지 검사한다.
    axios.defaults.adapter = async (config) => {
      calls.push(config)
      const data =
        config.url === '/quotes/sessions'
          ? {
              sessionToken: 'session-only',
              expiresAt,
              privacy: { version: 'privacy-v1', retentionDays: 30 },
            }
          : config.url === '/quotes/business-verifications'
            ? { verificationToken: 'verified-test', expiresAt }
            : { reference: 'Q-TEST', status: 'RECEIVED' }
      return { data, status: 201, statusText: 'Created', headers: {}, config }
    }
    const quote = (await import('@/composables/useQuoteDraft')).useQuoteDraft()
    const product = {
      id: 'fake-sku',
      name: '벽부등',
      modelName: 'model',
      images: [{ image: '/light.png' }],
    } as Product
    quote.addProduct(product)
    await quote.ensureSession()
    await quote.next()
    const business = {
      companyName: '검수용 회사',
      businessNumber: '0000000000',
      representativeName: '가상 대표',
      openingDate: '2000-01-01',
    }
    Object.assign(quote.draft.company, {
      ...business,
      businessNumber: '000-00-00000',
      contactName: '가상 담당',
      email: 'test@example.invalid',
    })
    quote.draft.consent = true
    await quote.next()
    expect(quote.draft.step).toBe(3)
    expect(calls).toHaveLength(2)
    await quote.submit()
    expect(calls.map((call) => [call.method, call.url, call.headers.Authorization])).toEqual([
      ['post', '/quotes/sessions', undefined],
      ['post', '/quotes/business-verifications', 'Bearer session-only'],
      ['post', '/quotes', 'Bearer session-only'],
    ])
    expect(JSON.parse(calls[1]!.data)).toEqual({ ...business, consentVersion: 'privacy-v1' })
    expect(JSON.parse(calls[2]!.data)).toEqual({
      company: { ...business, contactName: '가상 담당', email: 'test@example.invalid' },
      verificationToken: 'verified-test',
      consentVersion: 'privacy-v1',
      idempotencyKey: expect.any(String),
      items: [
        {
          kind: 'catalog',
          productId: 'fake-sku',
          clientId: expect.any(String),
          quantity: 1,
          options: [],
          certifications: [],
          attachmentIds: [],
        },
      ],
    })
    expect(quote.draft.reference).toBe('Q-TEST')
  })
  it('세션이나 등록 정보 불일치 오류에 인증 토큰 또는 외부 오류 원문을 노출하지 않는다', async () => {
    const { quoteError } = await import('./quotes')
    const error = new AxiosError('network detail', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 422,
      statusText: 'Rejected',
      config: {} as never,
      headers: {},
      data: { code: 'BUSINESS_MISMATCH', message: 'private message' },
    })
    expect(quoteError(error)).toContain('등록번호')
    expect(quoteError(error)).not.toContain('private message')
  })
})
