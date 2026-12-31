import type { Product } from '@/types'

export const EDGE_1018_ID = 'e752d849-9d6b-45b1-97ff-f7a3816b63be'
export const EDGE_1018_FRONT = '/images/catalog/80.webp'
export const EDGE_1018_ANGLE = '/images/product-detail/photos/panel-1280-180.webp'

// 같은 계열의 다른 크기에는 외장 센서가 있을 수 있어 확인한 품목에만 적용한다.
export function isEdge1018(product: Pick<Product, 'id' | 'modelName'>) {
  return product.id === EDGE_1018_ID && product.modelName === 'DF-FP-1018'
}
