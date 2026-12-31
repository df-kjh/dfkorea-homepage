import { detailDescription, detailValue } from './quote-catalog-detail'
import type { Product } from '@/types'
import {
  isConnectionComponent,
  productCertificationLabels,
} from '@/components/products/presentation'
import { getImageUrl } from '@/utils/image'
import type { QuoteCompany, QuoteDraft, QuoteItem } from '@/types/quote'
export const emptyFilters = () => ({
  power: [] as number[],
  colorTemp: [] as number[],
  certifications: [] as string[],
  options: [] as string[],
})
export function createDraft(): QuoteDraft {
  return {
    open: false,
    showCart: false,
    step: 1,
    company: {
      companyName: '',
      businessNumber: '',
      representativeName: '',
      openingDate: '',
      contactName: '',
      email: '',
      phone: '',
    },
    items: [],
    photos: [],
    consent: false,
    session: null,
    verification: null,
    notes: '',
    requestedDeliveryDate: '',
    error: '',
    busy: false,
    idempotencyKey: '',
    pendingSubmission: null,
    reference: '',
  }
}
export function setOpen(draft: QuoteDraft, open: boolean) {
  draft.open = open
}
export function businessFingerprint(company: QuoteCompany) {
  return JSON.stringify([
    company.companyName,
    company.businessNumber,
    company.representativeName,
    company.openingDate,
  ])
}
export function updateCompany(draft: QuoteDraft, patch: Partial<QuoteCompany>) {
  const before = businessFingerprint(draft.company)
  Object.assign(draft.company, patch)
  if (before !== businessFingerprint(draft.company)) draft.verification = null
}
export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}
const businessKeys = ['companyName', 'businessNumber', 'representativeName', 'openingDate'] as const
const companyKeys = ['contactName', 'email', 'phone', ...businessKeys] as const
export function companyFieldError(company: QuoteCompany, key: keyof QuoteCompany): string {
  const value = company[key]?.trim() ?? ''
  switch (key) {
    case 'companyName':
      if (!value) return '회사명을 입력해 주세요.'
      return value.length > 100 ? '회사명을 100자 이내로 입력해 주세요.' : ''
    case 'businessNumber':
      return /^\d{10}$/.test(value.replace(/-/g, ''))
        ? ''
        : '사업자등록번호 10자리를 입력해 주세요.'
    case 'representativeName':
      if (!value) return '대표자명을 입력해 주세요.'
      return value.length > 100 ? '대표자명을 100자 이내로 입력해 주세요.' : ''
    case 'openingDate':
      if (!value) return '개업일자를 입력해 주세요.'
      return validDate(value) && value <= new Date().toISOString().slice(0, 10)
        ? ''
        : '사업자등록증의 개업일자를 확인해 주세요.'
    case 'contactName':
      if (!value) return '담당자명을 입력해 주세요.'
      return value.length > 50 ? '담당자명을 50자 이내로 입력해 주세요.' : ''
    case 'email':
      if (!value) return '이메일을 입력해 주세요.'
      return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ? ''
        : '회신받을 이메일 주소를 확인해 주세요.'
    case 'phone':
      return !value || /^[+\d][\d ()-]{6,24}$/.test(value)
        ? ''
        : '전화번호는 숫자 또는 +로 시작해 7~25자로 입력하거나 비워 주세요.'
  }
}
export function validateCompany(c: QuoteCompany, businessOnly = false): string {
  for (const key of businessOnly ? businessKeys : companyKeys) {
    const error = companyFieldError(c, key)
    if (error) return error
  }
  return ''
}
export function normalizeSpecValues(value: string): string[] {
  return [
    ...new Set(
      value
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean),
    ),
  ]
}
export function validateItem(item: QuoteItem): string {
  for (const [label, values] of [
    ['필요한 인증', item.certifications],
    ['옵션', item.options],
  ] as const) {
    if (values.length > 20) return `${label}은 최대 20개까지 입력해 주세요.`
    if (new Set(values).size !== values.length) return `${label}의 중복 항목을 제거해 주세요.`
    if (values.some((value) => !value.trim() || value.length > 100))
      return `${label}의 각 항목을 1~100자로 입력해 주세요.`
  }

  if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999999)
    return '수량은 1~999,999 사이의 정수로 입력해 주세요.'
  if (item.kind === 'catalog' && !item.productId) return '제품을 다시 선택해 주세요.'
  if (item.kind === 'custom') {
    if (!item.name?.trim() || item.name.length > 100)
      return '직접 입력할 제품 이름을 100자 이내로 입력해 주세요.'
    if (!item.description?.trim() || item.description.length > 2000)
      return '요구 사양 설명을 2,000자 이내로 입력해 주세요.'
  }
  if (
    [item.power, item.colorTemp].some(
      (value) => value !== undefined && (!Number.isFinite(value) || value <= 0 || value > 1000000),
    )
  )
    return '소비전력과 색온도는 1,000,000 이하의 양수로 입력하거나 비워 주세요.'
  return ''
}
export function specificationKey(item: QuoteItem) {
  return JSON.stringify([
    item.productId,
    item.power ?? null,
    item.colorTemp ?? null,
    detailValue(item.description) ?? null,
    [...item.options].sort(),
    [...item.certifications].sort(),
  ])
}
export function addItem(items: QuoteItem[], item: QuoteItem): QuoteItem[] {
  const error = validateItem(item)
  if (error) throw new Error(error)
  const same =
    item.kind === 'catalog'
      ? items.findIndex(
          (existing) =>
            existing.kind === 'catalog' && specificationKey(existing) === specificationKey(item),
        )
      : -1
  if (same >= 0) {
    const combined = { ...items[same]!, quantity: items[same]!.quantity + item.quantity }
    const combinedError = validateItem(combined)
    if (combinedError) throw new Error(combinedError)
    return items.map((existing, index) => (index === same ? combined : existing))
  }
  if (items.length >= 20) throw new Error('한 번에 최대 20개 품목까지 담을 수 있습니다.')
  return [...items, item]
}
export function validatePhoto(file: File, currentCount: number): string {
  if (currentCount >= 3) return '사진은 견적 요청 전체에서 최대 3장까지 첨부할 수 있습니다.'
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    !/\.(jpe?g|png|webp)$/i.test(file.name)
  )
    return 'JPEG, PNG, WebP 사진만 첨부할 수 있습니다.'
  if (file.size > 5 * 1024 * 1024) return '사진은 한 장당 5MB 이하로 선택해 주세요.'
  return ''
}

// 직접 입력과 연락처가 섞인 초안 전체를 저장하지 않는다. 카탈로그 선택만 명시적으로 허용한다.
export function catalogSelection(items: QuoteItem[]) {
  return items
    .filter((item) => item.kind === 'catalog')
    .map(({ productId, quantity, power, colorTemp, certifications, options, description }) => ({
      detail: detailValue(description),
      productId,
      quantity,
      power,
      colorTemp,
      certifications,
      options,
    }))
}
export type QuoteFilters = ReturnType<typeof emptyFilters>
function registeredNumbers(values: number[] = []) {
  return [...new Set(values.map(Number).filter((v) => Number.isFinite(v) && v > 0 && v <= 1000000))]
}
export function catalogChoices(product: Product) {
  // PIPE는 연결 부품이므로 관리용 전기 사양과 인증을 견적에 사용하지 않는다.
  if (isConnectionComponent(product)) return emptyFilters()
  return {
    power: registeredNumbers(product.power),
    colorTemp: registeredNumbers(product.colorTemp),
    options: product.options ?? [],
    certifications: productCertificationLabels(product),
  }
}
export function catalogItem(product: Product, clientId: string, filters?: QuoteFilters): QuoteItem {
  const choices = catalogChoices(product)
  // 단일 모델 끝의 전력이 실제 등록값과 일치할 때만 우선한다. 복수 모델과 규격 번호는 추정하지 않는다.
  const modelPower = Number(/^DF-[A-Z]+-(\d+)$/i.exec(product.modelName?.trim())?.[1])
  const power = [...(filters?.power ?? []), modelPower].find((v) => choices.power.includes(v))
  const colorTemp = filters?.colorTemp.find((v) => choices.colorTemp.includes(v))
  const path = product.images?.[0]?.image
  return {
    clientId,
    kind: 'catalog',
    productId: product.id,
    name: product.name,
    modelName: product.modelName,
    image: path ? getImageUrl(path) : undefined,
    quantity: 1,
    power: power ?? choices.power[0],
    colorTemp: colorTemp ?? choices.colorTemp[0],
    options: choices.options.filter((v) => filters?.options.includes(v)),
    certifications: choices.certifications.filter((v) => filters?.certifications.includes(v)),
    attachmentIds: [],
  }
}
// 세션 저장소 값은 신뢰하지 않는다. 현재 판매 중인 원 제품과 선택 사양이 일치할 때만 복원한다.
export function restoredCatalog(rows: unknown[], products: Product[]): QuoteItem[] {
  let items: QuoteItem[] = []
  for (const row of rows.slice(0, 20)) {
    if (!row || typeof row !== 'object') continue
    const { productId, quantity, power, colorTemp, certifications, options, detail } =
      row as QuoteItem & { detail?: string }
    const product = products.find((p) => p.id === productId)
    if (!product) continue
    const choices = catalogChoices(product)
    if (
      (power !== undefined && !choices.power.includes(power)) ||
      (colorTemp !== undefined && !choices.colorTemp.includes(colorTemp))
    )
      continue
    if (
      !Array.isArray(options) ||
      !options.every((option) => typeof option === 'string' && choices.options.includes(option)) ||
      !Array.isArray(certifications) ||
      !certifications.every(
        (cert) => typeof cert === 'string' && choices.certifications.includes(cert),
      )
    )
      continue
    const description = detailDescription(product, options, detail)
    if (detail !== undefined && !description) continue
    const item = {
      ...catalogItem(product, crypto.randomUUID()),
      description,
      quantity,
      power,
      colorTemp,
      options,
      certifications,
    }
    if (validateItem(item)) continue
    try {
      items = addItem(items, item)
    } catch {
      // 오래되거나 손상된 중복 행의 합산 한도 초과가 나머지 정상 제품의 복원을 막지 않게 한다.
      continue
    }
  }
  return items
}
export function saveDraftItem(items: QuoteItem[], item: QuoteItem) {
  const index = items.findIndex((i) => i.clientId === item.clientId)
  if (index < 0) return addItem(items, item)
  const result = addItem(
    items.filter((i) => i.clientId !== item.clientId),
    item,
  )
  // 다른 행과 합쳐지지 않았다면 수정한 행을 원래 위치에 돌려놓는다.
  if (result.length === items.length) {
    result.pop()
    result.splice(index, 0, item)
  }
  return result
}
