import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'
import type { Product } from '@/types'
import { nextTick } from 'vue'
const api = vi.hoisted(() => ({
  catalog: vi.fn(),
  session: vi.fn(),
  verify: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
  submit: vi.fn(),
}))
vi.mock('@/api/quotes', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/quotes')>()),
  quotesAPI: api,
}))
const company = {
  companyName: '테스트 회사',
  businessNumber: '123-45-67890',
  representativeName: '대표',
  openingDate: '2020-01-01',
  contactName: '담당',
  email: 'customer@example.com',
  phone: '',
}
const future = () => new Date(Date.now() + 3600000).toISOString()
function failure(status: number, code?: string) {
  return new AxiosError('request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data: { code },
    statusText: 'failed',
    headers: {},
    config: {} as never,
  })
}
async function controller() {
  const quote = (await import('./useQuoteDraft')).useQuoteDraft()
  Object.assign(quote.draft.company, company)
  quote.draft.session = {
    sessionToken: 'anonymous-only',
    expiresAt: future(),
    privacy: { version: 'v1', retentionDays: 365 },
  }
  quote.draft.verification = { verificationToken: 'verified-company', expiresAt: future() }
  quote.draft.consent = true
  quote.add({
    clientId: 'item1',
    kind: 'custom',
    name: '등기구',
    description: '옥외 설치',
    quantity: 1,
    options: [],
    certifications: [],
    attachmentIds: [],
  })
  return quote
}
beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  sessionStorage.clear()
  api.session.mockResolvedValue({
    data: {
      sessionToken: 'renewed',
      expiresAt: future(),
      privacy: { version: 'v1', retentionDays: 365 },
    },
  })
  api.submit.mockResolvedValue({ data: { reference: 'DQ-one', status: 'RECEIVED' } })
  vi.stubGlobal(
    'URL',
    class extends URL {
      static override createObjectURL() {
        return 'blob:local-photo'
      }
      static override revokeObjectURL() {}
    },
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
describe('quote asynchronous draft lifecycle', () => {
  it('clears business verification as soon as its validity period expires', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-06T00:00:00.000Z'))
    const quote = await controller()
    quote.draft.verification = {
      verificationToken: 'short-lived',
      expiresAt: new Date(Date.now() + 1_000).toISOString(),
    }

    await vi.advanceTimersByTimeAsync(1_001)

    expect(quote.draft.verification).toBeNull()
    expect(quote.isVerified()).toBe(false)
  })

  it('uses one stable photo identity when an upload response is lost', async () => {
    const quote = await controller()
    quote.addPhoto('item1', new File(['a'], 'one.jpg', { type: 'image/jpeg' }))
    const identity = quote.draft.photos[0]!.clientId
    api.upload
      .mockRejectedValueOnce(new AxiosError('response lost'))
      .mockResolvedValueOnce({ data: { id: 'same-server-photo' } })
    await quote.submit()
    await quote.submit()
    expect(api.upload.mock.calls[0]![2]).toBe(identity)
    expect(api.upload.mock.calls[1]![2]).toBe(identity)
    expect(api.submit.mock.calls[0]![1].items[0].attachmentIds).toEqual(['same-server-photo'])
  })
  it('prevents submission while remote photo deletion is unresolved', async () => {
    const quote = await controller()
    quote.addPhoto('item1', new File(['a'], 'one.jpg', { type: 'image/jpeg' }))
    quote.draft.photos[0]!.attachmentId = 'old-photo'
    let resolve!: (value: unknown) => void
    api.remove.mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done
        }),
    )
    const deleting = quote.removePhoto(quote.draft.photos[0]!.clientId)
    await quote.submit()
    expect(api.submit).not.toHaveBeenCalled()
    resolve({ data: { success: true } })
    await deleting
    await quote.submit()
    expect(api.submit.mock.calls[0]![1].items[0].attachmentIds).toEqual([])
  })
  it('keeps the original photo and identity after failed remote deletion', async () => {
    const quote = await controller()
    quote.addPhoto('item1', new File(['a'], 'one.jpg', { type: 'image/jpeg' }))
    quote.draft.photos[0]!.attachmentId = 'original'
    const identity = quote.draft.photos[0]!.clientId
    api.remove.mockRejectedValueOnce(new Error('offline'))
    await quote.replacePhoto(identity, new File(['b'], 'replacement.jpg', { type: 'image/jpeg' }))
    expect(quote.draft.photos).toHaveLength(1)
    expect(quote.draft.photos[0]!.clientId).toBe(identity)
    expect(quote.draft.photos[0]!.file.name).toBe('one.jpg')
    expect(quote.draft.busy).toBe(false)
  })

  it('ignores a verification result if registered company data changed while waiting', async () => {
    const quote = await controller()
    let resolve!: (value: unknown) => void
    api.verify.mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done
        }),
    )
    const pending = quote.verify()
    await vi.waitFor(() => expect(api.verify).toHaveBeenCalled())
    quote.updateCompany({ companyName: '수정한 회사' })
    resolve({ data: { verificationToken: 'stale', expiresAt: future() } })
    await pending
    expect(quote.draft.verification).toBeNull()
  })
  it('keeps the same key and request snapshot after an ambiguous timeout', async () => {
    const quote = await controller()
    api.submit.mockRejectedValueOnce(new AxiosError('timeout', 'ECONNABORTED'))
    await quote.submit()
    const original = JSON.parse(JSON.stringify(api.submit.mock.calls[0]![1]))
    expect(quote.draft.pendingSubmission).not.toBeNull()
    await quote.submit()
    expect(api.submit.mock.calls[1]![1]).toEqual(original)
    expect(quote.draft.reference).toBe('DQ-one')
  })
  it('unlocks a definitively rejected request for correction without clearing entered data', async () => {
    const quote = await controller()
    api.submit.mockRejectedValueOnce(failure(422))
    await quote.submit()
    expect(quote.draft.pendingSubmission).toBeNull()
    expect(quote.draft.idempotencyKey).toBe('')
    expect(quote.draft.company.companyName).toBe(company.companyName)
    expect(quote.draft.items).toHaveLength(1)
  })
  it('preserves uploaded photos and retries only the failed upload', async () => {
    const quote = await controller()
    quote.addPhoto('item1', new File(['a'], 'one.jpg', { type: 'image/jpeg' }))
    quote.addPhoto('item1', new File(['b'], 'two.jpg', { type: 'image/jpeg' }))
    api.upload
      .mockResolvedValueOnce({ data: { id: 'photo1' } })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ data: { id: 'photo2' } })
    await quote.submit()
    expect(quote.draft.photos[0]?.attachmentId).toBe('photo1')
    expect(quote.draft.photos).toHaveLength(2)
    expect(quote.draft.pendingSubmission).toBeNull()
    await quote.submit()
    expect(api.upload).toHaveBeenCalledTimes(3)
    expect(api.submit.mock.calls[0]![1].items[0].attachmentIds).toEqual(['photo1', 'photo2'])
  })
  it('does not upload photos for an unfinished custom item that is not in the request', async () => {
    const quote = await controller()
    quote.addPhoto('unfinished-item', new File(['a'], 'one.jpg', { type: 'image/jpeg' }))
    await quote.submit()
    expect(api.upload).not.toHaveBeenCalled()
    expect(api.submit.mock.calls[0]![1].items[0].attachmentIds).toEqual([])
  })
  it('does not renew an expired session while a previous submission result is unresolved', async () => {
    const quote = await controller()
    api.submit.mockRejectedValueOnce(new AxiosError('timeout'))
    await quote.submit()
    quote.draft.session!.expiresAt = '2000-01-01'
    await expect(quote.ensureSession()).rejects.toThrow()
    expect(api.session).not.toHaveBeenCalled()
    expect(quote.draft.session!.sessionToken).toBe('anonymous-only')
  })
  it('guards duplicate clicks while submitting', async () => {
    const quote = await controller()
    let resolve!: (value: unknown) => void
    api.submit.mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done
        }),
    )
    const first = quote.submit()
    await quote.submit()
    expect(api.submit).toHaveBeenCalledTimes(1)
    resolve({ data: { reference: 'DQ-one', status: 'RECEIVED' } })
    await first
  })
  it('retains an uncertain submission when its session expires instead of resubmitting as a new session', async () => {
    const quote = await controller()
    api.submit.mockRejectedValueOnce(new AxiosError('timeout')).mockRejectedValueOnce(failure(401))
    await quote.submit()
    await quote.submit()
    expect(quote.draft.pendingSubmission).not.toBeNull()
    expect(api.session).not.toHaveBeenCalled()
    expect(quote.draft.reference).toBe('')
  })
})

const product = {
  id: 'id-1',
  name: '벽부등',
  modelName: 'DF-WR-40',
  images: [{ image: '/wall.png' }],
  power: [25, 40],
  colorTemp: [5700],
  options: ['센서'],
  certifications: ['KS'],
} as Product

describe('product-first quote flow', () => {
  it('accepts product selection without identity and requires contact, consent and verification before review', async () => {
    const quote = (await import('./useQuoteDraft')).useQuoteDraft()
    await quote.next()
    expect(quote.draft.step).toBe(1)
    quote.addProduct(product)
    expect(quote.draft.showCart).toBe(true)
    expect(quote.draft.items[0]?.image).toContain('/wall.png')
    expect(quote.draft.items[0]).toMatchObject({
      power: 40,
      colorTemp: 5700,
      options: [],
      certifications: [],
    })
    await quote.next()
    expect(quote.draft.step).toBe(2)
    await quote.next()
    expect(quote.draft.error).toBe('담당자명을 입력해 주세요.')
    Object.assign(quote.draft.company, company)
    await quote.next()
    expect(quote.draft.error).toContain('동의')
    expect(api.verify).not.toHaveBeenCalled()
    api.verify.mockResolvedValue({ data: { verificationToken: 'verified', expiresAt: future() } })
    quote.draft.consent = true
    await Promise.all([quote.next(), quote.next()])
    expect(api.verify).toHaveBeenCalledTimes(1)
    expect(quote.draft.step).toBe(3)
    quote.draft.step = 2
    quote.draft.company.contactName = '담당자2'
    await quote.next()
    expect(api.verify).toHaveBeenCalledTimes(1)
    quote.draft.step = 2
    quote.draft.company.representativeName = '대표2'
    await quote.next()
    expect(api.verify).toHaveBeenCalledTimes(2)
    await quote.submit()
    const request = api.submit.mock.calls[0]![1]
    expect(request.company.businessNumber).toBe('1234567890')
    expect(request.items[0]).toEqual({
      clientId: expect.any(String),
      kind: 'catalog',
      productId: 'id-1',
      quantity: 1,
      power: 40,
      colorTemp: 5700,
      options: [],
      certifications: [],
      attachmentIds: [],
    })
    expect(quote.draft.reference).toBe('DQ-one')
    quote.addProduct(product)
    expect(quote.draft.reference).toBe('')
    expect(quote.draft.items[0]?.quantity).toBe(1)
    expect(quote.draft.consent).toBe(false)
  })
  it('blocks mismatched businesses with entered values preserved and no mail request', async () => {
    const quote = await controller()
    await quote.next()
    quote.draft.company.openingDate = '2024-01-31'
    api.verify.mockRejectedValueOnce(failure(422, 'BUSINESS_MISMATCH'))
    await quote.next()
    expect(quote.draft.step).toBe(2)
    expect(quote.draft.error).toContain('등록번호')
    expect(quote.draft.items).toHaveLength(1)
    expect(api.submit).not.toHaveBeenCalled()
  })
  it('blocks stale consent upon session renewal', async () => {
    const quote = await controller()
    quote.draft.step = 2
    quote.draft.session!.expiresAt = '2000-01-01'
    api.session.mockResolvedValueOnce({
      data: {
        sessionToken: 'new',
        expiresAt: future(),
        privacy: { version: 'v2', retentionDays: 60 },
      },
    })
    await quote.next()
    expect(quote.draft.consent).toBe(false)
    expect(quote.draft.step).toBe(2)
    expect(api.verify).not.toHaveBeenCalled()
  })
  it('moves review back for expired verification without losing notes or the cart', async () => {
    vi.useFakeTimers()
    const quote = await controller()
    quote.draft.verification!.expiresAt = new Date(Date.now() + 1000).toISOString()
    quote.draft.step = 3
    quote.draft.notes = '현장 납품'
    await vi.advanceTimersByTimeAsync(1001)
    expect(quote.draft.step).toBe(2)
    expect(quote.draft.notes).toBe('현장 납품')
    expect(quote.draft.items).toHaveLength(1)
  })
  it.each([
    [410, 'ATTACHMENT_PAYLOAD_UNAVAILABLE', 1, '사진', true],
    [410, 'VERIFICATION_EXPIRED', 2, '사업자', false],
    [422, 'SPECIFICATION_UNAVAILABLE', 1, '사양', true],
    [422, 'CONSENT_REQUIRED', 2, '동의', false],
  ] as const)(
    'routes %i %s to the correct correction step',
    async (status, code, step, message, verified) => {
      const quote = await controller()
      quote.draft.step = 3
      api.submit.mockRejectedValueOnce(failure(status, code))
      await quote.submit()
      expect(quote.draft.pendingSubmission).toBeNull()
      expect(quote.draft.step).toBe(step)
      expect(quote.draft.error).toContain(message)
      expect(quote.isVerified()).toBe(verified)
    },
  )
  it('merges an edited SKU into an existing row and keeps originals when the merge overflows', async () => {
    const quote = await controller()
    quote.addProduct(product)
    const first = quote.draft.items[1]!
    await quote.saveItem({ ...first, clientId: 'other', power: 25, quantity: 2 })
    expect(quote.draft.items).toHaveLength(3)
    expect(await quote.saveItem({ ...first, power: 25, quantity: 999999 })).toBe(false)
    expect(quote.draft.items[1]?.quantity).toBe(1)
    expect(await quote.saveItem({ ...first, power: 25, quantity: 4 })).toBe(true)
    expect(quote.draft.items).toHaveLength(2)
    expect(quote.draft.items[1]).toMatchObject({ clientId: 'other', quantity: 6 })
  })
  it('preserves custom photos during editing and restores files with fresh IDs after undo', async () => {
    const quote = await controller()
    const file = new File(['x'], 'lamp.jpg', { type: 'image/jpeg' })
    const original = quote.draft.items[0]!
    await quote.saveItem(original, [file])
    const photo = quote.draft.photos[0]!
    const id = photo.clientId
    photo.attachmentId = 'old'
    expect(await quote.saveItem({ ...original, quantity: 10 }, [photo])).toBe(true)
    expect(quote.draft.photos[0]?.attachmentId).toBe('old')
    api.remove.mockRejectedValueOnce(new Error('offline'))
    expect(await quote.removeItem(original.clientId)).toBe(false)
    expect(quote.draft.photos).toHaveLength(1)
    expect(quote.draft.items).toHaveLength(1)
    api.remove.mockResolvedValueOnce({})
    expect(await quote.removeItem(original.clientId)).toBe(true)
    expect(quote.draft.photos).toHaveLength(0)
    expect(quote.undoRemove()).toBe(true)
    expect(quote.undoRemove()).toBe(false)
    expect(quote.draft.items[0]?.quantity).toBe(10)
    expect(quote.draft.photos[0]?.clientId).not.toBe(id)
    expect(quote.draft.photos[0]?.attachmentId).toBeUndefined()
    expect(quote.draft.photos[0]?.file).toBe(file)
  })
  it('saves only the catalog selection in session storage and clears it after submission', async () => {
    const quote = await controller()
    quote.draft.notes = 'private'
    await quote.restore()
    quote.addProduct(product)
    quote.draft.items[1]!.quantity = 48
    await nextTick()
    expect(JSON.parse(sessionStorage.getItem('dfk.quote.catalog.v1')!)).toEqual([
      {
        productId: 'id-1',
        quantity: 48,
        power: 40,
        colorTemp: 5700,
        options: [],
        certifications: [],
      },
    ])
    await quote.submit()
    await nextTick()
    expect(sessionStorage.getItem('dfk.quote.catalog.v1')).toBeNull()
  })
  it('reloads only currently offered specifications, deriving display fields from catalog', async () => {
    const quote = (await import('./useQuoteDraft')).useQuoteDraft()
    const row = {
      productId: product.id,
      quantity: 4,
      power: 40,
      options: [],
      certifications: ['KS'],
      name: 'untrusted',
      description: 'ignored',
    }
    sessionStorage.setItem(
      'dfk.quote.catalog.v1',
      JSON.stringify([
        row,
        { ...row, power: 100 },
        { ...row, options: ['other'] },
        { ...row, certifications: 'other' },
      ]),
    )
    vi.stubGlobal('performance', { getEntriesByType: () => [{ type: 'reload' }] })
    api.catalog.mockResolvedValue({ data: [product] })
    await quote.restore()
    expect(quote.draft.items).toHaveLength(1)
    expect(quote.draft.items[0]).toMatchObject({ name: '벽부등', power: 40, quantity: 4 })
    expect(quote.draft.items[0]?.description).toBeUndefined()
    expect(quote.draft.error).toContain('복원')
    expect(api.session).not.toHaveBeenCalled()
  })
})
