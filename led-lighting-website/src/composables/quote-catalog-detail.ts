import type { Product } from '@/types'
import { isEdge1018 } from '@/components/products/edge-1018'

// 등록 옵션은 '센서'까지만 구분한다. 구체적인 센서 종류와 길이는 서버에서
// 이미 지원하는 품목별 요청사항으로 보낸다. 임의 규격은 선택·복원하지 않는다.
export function detailChoices(product: Product, options: string[]) {
  if (product.modelName === 'PIPE' || product.modelName === 'DF-HAN13-40') {
    const values = product.dimensions.split(',').flatMap((dimension) => {
      const length = Number(dimension.split(/[*×x]/i)[0])
      return Number.isSafeInteger(length) && length > 0
        ? [length.toLocaleString('ko-KR') + ' mm']
        : []
    })
    return { label: '길이', values }
  }
  if (
    options.includes('센서') &&
    options.some((option) => option === '그룹디밍' || option === '개별디밍')
  ) {
    switch (product.modelName) {
      case 'DF-MOL-40':
        return { label: '센서', values: ['M/W', 'PIR'] }
      case 'DF-RES-40':
        return { label: '센서', values: ['PIR', 'M/W'] }
      case 'DF-WR-40':
        return { label: '센서', values: ['M/W'] }
    }
  }
  return null
}

export function detailDescription(product: Product, options: string[], value?: string) {
  // 이 모델은 센서 단독 옵션도 M/W로 고정한다. 상시형과 잘못된 복원값은 제외한다.
  if (isEdge1018(product) && options.includes('센서'))
    return value === undefined || value === 'M/W' ? '센서 M/W' : undefined
  const detail = detailChoices(product, options)
  return detail && value && detail.values.includes(value) ? detail.label + ' ' + value : undefined
}

// 자유 입력한 설명이나 개인정보가 세션 저장소에 섞이지 않도록 정형 값만 뽑는다.
export function detailValue(description?: string) {
  return description?.match(/^(?:길이|센서) (M\/W|PIR|\d{1,3}(?:,\d{3})* mm)$/)?.[1]
}
