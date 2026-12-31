import axios from 'axios'
import { effectScope, markRaw, reactive, shallowRef, watch } from 'vue'
import type { Product } from '@/types'
import type { QuoteItem, QuotePhoto } from '@/types/quote'
import {
  addItem,
  businessFingerprint,
  catalogItem,
  catalogSelection,
  restoredCatalog,
  saveDraftItem,
  createDraft,
  updateCompany,
  validateCompany,
  validateItem,
  validatePhoto,
  validDate,
} from './quote-draft'
import { quoteErrorCode, quoteError, quotesAPI } from '@/api/quotes'

const storageKey = 'dfk.quote.catalog.v1'
function createController() {
  const draft = reactive(createDraft())
  let opener: HTMLElement | null = null
  let verifyController: AbortController | null = null
  let verificationExpiryTimer: ReturnType<typeof setTimeout> | undefined
  let verificationRevision = 0
  let sessionPromise: Promise<void> | null = null
  const uid = () => crypto.randomUUID()
  const removed = shallowRef<{ item: QuoteItem; index: number; files: File[] } | null>(null)
  let undoTimer: ReturnType<typeof setTimeout> | undefined
  function clearUndo() {
    clearTimeout(undoTimer)
    removed.value = null
  }
  function locked() {
    return draft.busy || !!draft.reference || !!draft.pendingSubmission
  }
  const isVerified = () =>
    !!draft.verification && Date.parse(draft.verification.expiresAt) > Date.now()
  // 작성 상태는 라우트 컴포넌트 수명보다 오래 유지되므로 검증 감시도 분리된 범위에서 실행한다.
  effectScope(true).run(() => {
    watch(
      () => businessFingerprint(draft.company),
      () => {
        draft.verification = null
        verificationRevision++
        verifyController?.abort()
      },
      { flush: 'sync' },
    )
    watch(
      () => draft.consent,
      (value) => {
        if (!value) {
          draft.verification = null
          verificationRevision++
          verifyController?.abort()
        }
      },
      { flush: 'sync' },
    )
    watch(
      () => draft.verification?.expiresAt,
      (expiresAt) => {
        clearTimeout(verificationExpiryTimer)
        verificationExpiryTimer = undefined
        if (!expiresAt) return
        const remaining = Date.parse(expiresAt) - Date.now()
        if (!Number.isFinite(remaining) || remaining <= 0) {
          draft.verification = null
          return
        }
        verificationExpiryTimer = setTimeout(() => {
          if (draft.verification?.expiresAt !== expiresAt) return
          draft.verification = null
          if (draft.step === 3 && !locked()) {
            draft.step = 2
            draft.error =
              '사업자 확인 후 30분이 지났습니다. 담은 제품은 그대로입니다. 다시 확인해 주세요.'
          }
        }, remaining)
      },
      { flush: 'sync' },
    )
  })
  let restoreStarted = false
  function persist() {
    try {
      const selection = catalogSelection(draft.items)
      // 미확정 접수의 새로고침으로 같은 견적을 새 요청으로 오인하지 않도록 완료와 동일하게 지운다.
      if (!selection.length || draft.pendingSubmission || draft.reference)
        sessionStorage.removeItem(storageKey)
      else sessionStorage.setItem(storageKey, JSON.stringify(selection))
    } catch {
      // 저장소 접근이 차단된 브라우저에서도 메모리 안에서 본래의 견적 기능을 제공한다.
    }
  }
  function warnOnExit(event: BeforeUnloadEvent) {
    event.preventDefault()
    event.returnValue = true
  }
  async function restore() {
    if (typeof window === 'undefined' || restoreStarted) return
    restoreStarted = true
    effectScope(true).run(() => {
      watch([() => draft.items, () => draft.reference, () => draft.pendingSubmission], persist, {
        deep: true,
      })
      watch(
        () =>
          !draft.reference &&
          Boolean(
            draft.pendingSubmission ||
            draft.photos.length ||
            draft.items.some((i) => i.kind === 'custom') ||
            Object.values(draft.company).some(Boolean) ||
            draft.notes ||
            draft.requestedDeliveryDate,
          ),
        (dirty) => {
          if (dirty) window.addEventListener('beforeunload', warnOnExit)
          else window.removeEventListener('beforeunload', warnOnExit)
        },
        { immediate: true },
      )
    })
    let rows: unknown
    try {
      const navigation = performance.getEntriesByType?.('navigation')[0] as
        | PerformanceNavigationTiming
        | undefined
      // 새 탭은 opener의 sessionStorage 사본을 받을 수 있다. 동일 탭의 새로고침만 허용한다.
      if (navigation?.type !== 'reload') {
        persist()
        return
      }
      rows = JSON.parse(sessionStorage.getItem(storageKey) || '[]')
    } catch {
      return
    }
    if (!Array.isArray(rows) || !rows.length) return
    try {
      const { data } = await quotesAPI.catalog()
      // 느린 복원 응답이 그 사이에 사용자가 새로 담은 제품을 덮지 않게 한다.
      if (draft.items.length || locked() || draft.step !== 1) return
      draft.items = restoredCatalog(rows, data)
      if (draft.items.length !== rows.length)
        draft.error =
          '변경되었거나 사용할 수 없는 제품 사양은 복원하지 않았습니다. 목록을 확인해 주세요.'
    } catch {
      if (!draft.items.length)
        draft.error = '이전 견적의 제품을 불러오지 못했습니다. 연결을 확인한 후 새로고침해 주세요.'
    }
  }
  function open(event?: Event) {
    const target = event?.currentTarget
    opener =
      target instanceof HTMLElement
        ? target
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
    draft.open = true
    if (draft.reference || draft.pendingSubmission) return
    void ensureSession().catch((error) => {
      draft.error = quoteError(error)
    })
  }
  function close() {
    draft.open = false
    draft.showCart = false
    queueMicrotask(() => {
      if (opener?.isConnected) opener.focus({ preventScroll: true })
      else document.getElementById('quote-launcher')?.focus()
    })
  }
  async function ensureSession() {
    if (draft.session && Date.parse(draft.session.expiresAt) > Date.now()) return
    if (draft.pendingSubmission)
      throw new Error(
        '이전 요청의 접수 결과를 확인할 시간이 지났습니다. 입력을 보관한 채 전화 또는 이메일로 접수 여부를 문의해 주세요.',
      )
    if (sessionPromise) return sessionPromise
    sessionPromise = (async () => {
      const { data } = await quotesAPI.session()
      const previousVersion = draft.session?.privacy.version
      draft.session = data
      draft.verification = null
      // 만료 세션의 파일은 새 세션에서 재사용할 수 없다. 원본을 보관하고 다시 업로드한다.
      draft.photos.forEach((photo) => {
        photo.attachmentId = undefined
      })
      if (previousVersion && previousVersion !== data.privacy.version) draft.consent = false
    })().finally(() => {
      sessionPromise = null
    })
    return sessionPromise
  }
  function resetSession() {
    draft.verification = null
    draft.session = null
    draft.consent = false
    for (const photo of draft.photos) photo.attachmentId = undefined
  }
  async function verify() {
    if (locked()) return
    draft.error = validateCompany(draft.company, true)
    if (draft.error) return
    if (!draft.consent) {
      draft.error = '개인정보 수집·이용에 동의해 주세요.'
      return
    }
    draft.busy = true
    try {
      await ensureSession()
      if (!draft.consent) {
        draft.error = '변경된 개인정보 안내를 확인하고 동의해 주세요.'
        return
      }
      const revision = ++verificationRevision
      verifyController?.abort()
      verifyController = new AbortController()
      const { data } = await quotesAPI.verify(
        draft.session!.sessionToken,
        draft.company,
        draft.session!.privacy.version,
        verifyController.signal,
      )
      if (revision === verificationRevision && draft.consent) draft.verification = data
    } catch (error) {
      if (!verifyController?.signal.aborted) {
        draft.error = quoteError(error)
        if (
          quoteErrorCode(error) === 'CONSENT_REQUIRED' ||
          (axios.isAxiosError(error) && error.response?.status === 401)
        )
          resetSession()
      }
    } finally {
      draft.busy = false
    }
  }
  function add(item: QuoteItem) {
    if (locked()) return false
    try {
      draft.items = addItem(draft.items, item)
      clearUndo()
      draft.error = ''
      return true
    } catch (error) {
      draft.error = quoteError(error)
      return false
    }
  }
  function addProduct(
    product: Product,
    event?: Event,
    selection?: Pick<QuoteItem, 'power' | 'colorTemp' | 'options' | 'quantity' | 'description'>,
  ) {
    if (draft.reference) reset()
    if (!locked()) {
      draft.step = 1
      const item = catalogItem(product, uid())
      // SKU와 발급한 품목 식별자는 호출부에서 덮어쓰지 못하게 한다.
      if (selection) {
        item.power = selection.power
        item.colorTemp = selection.colorTemp
        item.quantity = selection.quantity
        item.options = [...selection.options]
        item.description = selection.description
      }
      draft.showCart = add(item)
    }
    open(event)
  }
  // 삭제가 일부만 성공해도 로컬 원본은 모두 유지한다. 삭제된 사진에는 새 업로드 식별자가 필요하다.
  async function detachRemote(photos: QuotePhoto[]) {
    for (const photo of photos) {
      if (!photo.attachmentId || !draft.session) continue
      if (Date.parse(draft.session.expiresAt) > Date.now()) {
        try {
          await quotesAPI.remove(draft.session.sessionToken, photo.attachmentId)
        } catch (error) {
          // 이미 만료된 첨부는 원격 삭제가 불필요하다.
          if (quoteErrorCode(error) !== 'INVALID_ATTACHMENT') throw error
        }
      }
      photo.attachmentId = undefined
      photo.clientId = uid()
    }
  }
  async function deletePhoto(id: string) {
    const photo = draft.photos.find((entry) => entry.clientId === id)
    if (!photo) return
    await detachRemote([photo])
    URL.revokeObjectURL(photo.preview)
    draft.photos = draft.photos.filter((entry) => entry !== photo)
  }
  async function mutatePhotos(action: () => Promise<void>) {
    if (locked()) return false
    // 원격 삭제/교체 중에는 제출과 단계 이동을 막아 이미 삭제 중인 첨부를 전송하지 않는다.
    draft.busy = true
    try {
      await action()
      draft.error = ''
      return true
    } catch (error) {
      draft.error = quoteError(error)
      return false
    } finally {
      draft.busy = false
    }
  }
  async function removePhoto(id: string) {
    await mutatePhotos(() => deletePhoto(id))
  }
  function newPhoto(itemId: string, file: File): QuotePhoto {
    return { clientId: uid(), itemId, file: markRaw(file), preview: URL.createObjectURL(file) }
  }
  async function saveItem(item: QuoteItem, files: (File | QuotePhoto)[] = []) {
    return mutatePhotos(async () => {
      const nextItems = saveDraftItem(draft.items, item)
      const old = draft.photos.filter((p) => p.itemId === item.clientId)
      const other = draft.photos.filter((p) => p.itemId !== item.clientId)
      if (item.kind === 'catalog' && files.length)
        throw new Error('사진은 직접 입력한 품목에만 첨부할 수 있습니다.')
      const kept = new Set(
        files.filter((f): f is QuotePhoto => !(f instanceof File)).map((f) => f.clientId),
      )
      const discard = old.filter((p) => !kept.has(p.clientId))
      for (const [index, photo] of files.entries()) {
        const error = validatePhoto(
          photo instanceof File ? photo : photo.file,
          other.length + index,
        )
        if (error) throw new Error(error)
      }
      await detachRemote(discard)
      const nextPhotos = files.map((f) => (f instanceof File ? newPhoto(item.clientId, f) : f))
      discard.forEach((photo) => URL.revokeObjectURL(photo.preview))
      draft.photos = [...other, ...nextPhotos]
      draft.items = nextItems
      clearUndo()
    })
  }
  async function removeItem(id: string) {
    const index = draft.items.findIndex((item) => item.clientId === id)
    const item = draft.items[index]
    if (!item) return false
    return mutatePhotos(async () => {
      const photos = draft.photos.filter((photo) => photo.itemId === id)
      await detachRemote(photos)
      photos.forEach((photo) => URL.revokeObjectURL(photo.preview))
      draft.photos = draft.photos.filter((photo) => photo.itemId !== id)
      draft.items.splice(index, 1)
      clearUndo()
      removed.value = { index, item, files: photos.map((p) => p.file) }
      undoTimer = setTimeout(clearUndo, 10000)
    })
  }
  function canUndo() {
    return !!removed.value && !locked() && draft.step === 1
  }
  function undoRemove() {
    if (!canUndo() || !removed.value) return false
    const { index, item, files } = removed.value
    draft.items.splice(index, 0, item)
    draft.photos.push(...files.map((file) => newPhoto(item.clientId, file)))
    clearUndo()
    draft.error = ''
    return true
  }
  function addPhoto(itemId: string, file: File) {
    const error = validatePhoto(file, draft.photos.length)
    if (error) {
      draft.error = error
      return false
    }
    draft.photos.push(newPhoto(itemId, file))
    draft.error = ''
    return true
  }
  async function replacePhoto(id: string, file: File) {
    const error = validatePhoto(file, draft.photos.length - 1)
    if (error) {
      draft.error = error
      return
    }
    const photo = draft.photos.find((entry) => entry.clientId === id)
    if (!photo) return
    await mutatePhotos(async () => {
      await deletePhoto(id)
      addPhoto(photo.itemId, file)
    })
  }

  function validateItems() {
    if (!draft.items.length) return '제품을 한 개 이상 담아 주세요.'
    return draft.items.map(validateItem).find(Boolean) || ''
  }
  async function next() {
    if (locked() || draft.step === 3) return
    draft.error = validateItems()
    if (draft.error) {
      draft.step = 1
      return
    }
    if (draft.step === 1) {
      clearUndo()
      draft.step = 2
      return
    }
    draft.error =
      validateCompany(draft.company) ||
      (!draft.consent ? '개인정보 수집·이용에 동의해 주세요.' : '')
    if (draft.error) return
    if (!isVerified() || !draft.session || Date.parse(draft.session.expiresAt) <= Date.now())
      await verify()
    if (!draft.error && draft.consent && isVerified() && draft.step === 2) draft.step = 3
  }
  async function submit() {
    if (draft.busy || draft.reference) return
    draft.error = ''
    if (!draft.pendingSubmission) {
      draft.error = validateItems()
      if (draft.error) {
        draft.step = 1
        return
      }
      draft.error =
        validateCompany(draft.company) ||
        (!draft.consent ? '개인정보 수집·이용에 동의해 주세요.' : '') ||
        (!isVerified() || !draft.session || Date.parse(draft.session.expiresAt) <= Date.now()
          ? '사업자 정보 확인 시간이 지났습니다. 등록정보를 다시 확인해 주세요.'
          : '')
      if (draft.error) {
        draft.step = 2
        return
      }
      if (draft.notes.length > 2000) draft.error = '추가 요청사항은 2,000자 이내로 입력해 주세요.'
      if (draft.requestedDeliveryDate && !validDate(draft.requestedDeliveryDate))
        draft.error = '희망 납기일을 확인해 주세요.'
      if (draft.error) return
    }
    draft.busy = true
    try {
      if (!draft.session) throw new Error('기업 정보에서 사업자 정보를 다시 확인해 주세요.')
      if (!draft.pendingSubmission) {
        for (const photo of draft.photos.filter((photo) =>
          draft.items.some((item) => item.clientId === photo.itemId),
        )) {
          if (photo.attachmentId) continue
          try {
            const { data } = await quotesAPI.upload(
              draft.session.sessionToken,
              photo.file,
              photo.clientId,
            )
            photo.attachmentId = data.id
            photo.error = ''
          } catch (error) {
            photo.error = '사진을 전송하지 못했습니다. 다시 보내면 이 사진부터 재시도합니다.'
            throw error
          }
        }
        // 사진 업로드 중 30분이 지날 수 있다. 업로드된 파일은 유지하고 사업자 확인만 다시 받는다.
        if (!isVerified()) {
          draft.step = 2
          draft.error = '사업자 정보 확인 시간이 지났습니다. 등록정보를 다시 확인해 주세요.'
          return
        }
        draft.idempotencyKey ||= uid()
        draft.pendingSubmission = {
          idempotencyKey: draft.idempotencyKey,
          verificationToken: draft.verification!.verificationToken,
          company: {
            ...draft.company,
            companyName: draft.company.companyName.trim(),
            representativeName: draft.company.representativeName.trim(),
            businessNumber: draft.company.businessNumber.replace(/\D/g, ''),
            contactName: draft.company.contactName.trim(),
            email: draft.company.email.trim(),
            phone: draft.company.phone?.trim() || undefined,
          },
          items: draft.items.map((source) => {
            const item = { ...source }
            // 모델명과 사진 URL은 표시 전용이며 접수 시 서버의 제품 정보로 스냅샷을 만든다.
            delete item.modelName
            delete item.image
            if (item.kind === 'catalog') delete item.name
            return {
              ...item,
              certifications: [...item.certifications],
              options: [...item.options],
              attachmentIds: draft.photos
                .filter((photo) => photo.itemId === item.clientId)
                .map((photo) => photo.attachmentId!),
            }
          }),
          notes: draft.notes.trim() || undefined,
          requestedDeliveryDate: draft.requestedDeliveryDate || undefined,
          consentVersion: draft.session.privacy.version,
        }
      }
      // 시간초과 뒤에는 동일한 원문을 재전송해 접수 중복을 방지한다. 결과 확인 전 편집은 잠근다.
      const { data } = await quotesAPI.submit(draft.session.sessionToken, draft.pendingSubmission)
      draft.reference = data.reference
      draft.photos.forEach((photo) => URL.revokeObjectURL(photo.preview))
      draft.photos = []
    } catch (error) {
      draft.error = quoteError(error)
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      // 명시적인 입력 거절은 접수되지 않은 요청이다. 사용자가 수정할 수 있도록 잠금/키만 해제한다.
      if ([400, 422, 410].includes(status ?? 0)) {
        draft.pendingSubmission = null
        draft.idempotencyKey = ''
      }
      const code = quoteErrorCode(error)
      if (draft.pendingSubmission) {
        if (status === 401)
          draft.error =
            '접수 결과를 확인할 시간이 지났습니다. 입력은 보관되어 있습니다. 전화 또는 이메일로 이전 요청의 접수 여부를 문의해 주세요.'
        return
      }
      if (code === 'CONSENT_REQUIRED' || status === 401) {
        resetSession()
        draft.step = 2
      } else if (
        code.startsWith('ATTACHMENT_') ||
        [
          'INVALID_ATTACHMENT',
          'INVALID_IMAGE',
          'IMAGE_TOO_LARGE',
          'PRODUCT_UNAVAILABLE',
          'SPECIFICATION_UNAVAILABLE',
          'CUSTOM_DETAILS_REQUIRED',
        ].includes(code)
      ) {
        // 파일 만료도 410을 사용한다. 사업자 확인은 유지하고 실제 문제 품목을 수정할 수 있게 한다.
        if (![409, 503].includes(status ?? 0)) draft.step = 1
      } else if (status === 410 || code.startsWith('VERIFICATION_')) {
        draft.verification = null
        draft.step = 2
      }
    } finally {
      draft.busy = false
    }
  }
  function reset() {
    if (!draft.reference) return
    verificationRevision++
    verifyController?.abort()
    clearUndo()
    Object.assign(draft, createDraft(), { open: true })
    void ensureSession().catch((error) => {
      draft.error = quoteError(error)
    })
  }
  return {
    draft,
    restore,
    saveItem,
    undoRemove,
    canUndo,
    open,
    close,
    verify,
    isVerified,
    ensureSession,
    updateCompany: (patch: Parameters<typeof updateCompany>[1]) => updateCompany(draft, patch),
    add,
    addProduct,
    removeItem,
    removePhoto,
    addPhoto,
    replacePhoto,
    next,
    submit,
    reset,
    uid,
  }
}
// 클라이언트에서만 모듈 수명의 메모리를 사용한다. 서버에서는 요청마다 별도 생성하고 Nuxt payload/useState에 개인정보를 직렬화하지 않는다.
let clientController: ReturnType<typeof createController> | undefined
export function useQuoteDraft() {
  if (typeof window === 'undefined') return createController()
  return (clientController ??= createController())
}
