import type { Product, ProductDetailContent } from '@/types'
import { getImageUrl } from '@/utils/image'
import { EDGE_1018_ANGLE, isEdge1018 } from './edge-1018'
import { MOLDBAR_ANGLE_PHOTO, MOLDBAR_PRESET_ID } from './moldbar'

export const CLEANROOM_PRESET_ID = '40fb2fa3-c344-4547-9071-30d0905f64b9'
export const CLEANROOM_ANGLE_PHOTO = '/images/catalog/cleanroom-u2-angle.webp'

// 버전만 저장된 초기 상태는 기본 상세로 취급하고, 관리자가 편집하면 등록 사진을 유지한다.
export function isDefaultDetail(content?: Partial<ProductDetailContent> | null) {
  return Object.keys(content ?? {}).every((key) => key === 'version')
}

export function cardPhotoPreset(product: Product, view: 'list' | 'quote') {
  if (!isDefaultDetail(product.detailContent)) return
  if (isEdge1018(product)) return EDGE_1018_ANGLE
  if (product.id === CLEANROOM_PRESET_ID) return CLEANROOM_ANGLE_PHOTO
  // 몰드바 견적은 기존처럼 등록 사진을 사용한다.
  if (view === 'list' && product.id === MOLDBAR_PRESET_ID) return MOLDBAR_ANGLE_PHOTO
}

export function quoteProductPhoto(product: Product) {
  const registered = product.images?.[0]?.image
  return cardPhotoPreset(product, 'quote') ?? (registered ? getImageUrl(registered) : undefined)
}
