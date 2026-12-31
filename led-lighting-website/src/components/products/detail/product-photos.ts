import type { Product, ProductDetailImage } from '@/types'
import { EDGE_1018_ID } from '../edge-1018'

// A model number may occur in several categories (e.g. classroom and garage).
// Both the checked catalog ID and model must match before adding an archive photo.
const photosById = new Map<string, { model: string; photos: [file: string, caption: string][] }>([
  [
    'e91f1694-61ec-4aa2-a5ae-cf141da9675f',
    { model: 'DF-WA-40', photos: [['moisture-proof-side', '방습등 측면 고정 클립과 전선 인입부']] },
  ],
  [
    '84c6bf7f-5039-4e73-b4f0-e2185d02c8a5',
    {
      model: 'DF-4K-25',
      photos: [
        ['cob-front', '2구 COB 다운라이트의 반사판'],
        ['cob-back', '2구 COB 다운라이트의 후면 방열판'],
      ],
    },
  ],
  [
    '68638535-116f-4737-a5ed-ec6af24e3e71',
    { model: 'DF-DR-15', photos: [['downlight-back', '다운라이트 후면의 방열판과 고정 스프링']] },
  ],
  [
    '67d187d8-c5a8-467b-b5df-9d6bc8eb4c43',
    {
      model: 'DF-HAN13-40',
      photos: [
        ['guidance-face', '주차 구역과 출구 방향을 표시한 차량유도등'],
        ['guidance-lit', '지하주차장 출구 방향을 표시하는 차량유도등'],
      ],
    },
  ],
  [
    'a3516220-2b98-4bfa-87ad-0db77b572aac',
    { model: 'DF-WR-40', photos: [['wall-steady', '상시형 벽부등의 확산 커버와 고정판']] },
  ],
  [
    'c2f1977b-3572-44c6-b6a7-d59a37b237f7',
    {
      model: 'DF-MOL-40',
      photos: [
        ['moldbar-mw', '몰드바 M/W 센서형의 끝단과 배선 공간'],
        ['moldbar-pir', '몰드바 PIR 센서형의 렌즈와 끝단'],
      ],
    },
  ],
  [
    'f57d4c52-bae5-4f96-90e6-51300de6ec15',
    { model: 'DF-RE-80', photos: [['parking-wide', '광폭 주차장등의 확산 커버와 측면']] },
  ],
  [
    'f6bfbddf-a3b8-4127-b352-6ba9c703e252',
    { model: 'DF-RES-40', photos: [['parking-sensor', '주차장 디밍등의 돌출형 센서와 측면']] },
  ],
  [
    '492784ba-6318-4687-b877-9edde0b96b32',
    { model: 'DF-REA-40', photos: [['parking-steady', '주차장 상시등의 끝단과 측면']] },
  ],
  [
    '6bcb142f-ec93-4250-a408-124aae95dc18',
    { model: 'DF-FPE-40S', photos: [['panel-tbar-square', '정사각형 T BAR 평판등의 테두리']] },
  ],
  [
    'b8f1f680-d324-46c4-a691-14bebd1959a4',
    { model: 'DF-FPE-40R', photos: [['panel-tbar-linear', '직사각형 T BAR 평판등의 측면']] },
  ],
  [
    '3ed45855-3616-47ea-8b2a-a64e38109b89',
    { model: 'DF-FPE-80R', photos: [['panel-1280-640', '1280 × 640 엣지평판의 확산판과 모서리']] },
  ],
  [
    '446291b5-3244-4915-89a4-d424961942f3',
    { model: 'DF-FPE-40R', photos: [['panel-1280-320', '1280 × 320 엣지평판의 확산판과 모서리']] },
  ],
  [
    EDGE_1018_ID,
    {
      model: 'DF-FP-1018',
      photos: [['panel-1280-180', '내장형 M/W 센서를 적용한 엣지평판 사선 모습']],
    },
  ],
  [
    'eb1fc8bf-c065-4ac0-babf-4ebdd5d26190',
    { model: 'DF-FPE-40S', photos: [['panel-640-640', '640 × 640 엣지평판 센서형의 모서리']] },
  ],
  [
    '535f7211-2d04-4d3b-9516-489efc0c1c86',
    { model: 'DF-FP-6018', photos: [['panel-640-180', '640 × 180 엣지평판 센서형의 끝단']] },
  ],
  [
    '89baa914-fb46-4546-bf2a-2579b303e403',
    { model: 'DF-FPE-25R', photos: [['panel-640-320', '640 × 320 엣지평판 센서형의 테두리']] },
  ],
])

export function productPhotos(product: Product): ProductDetailImage[] {
  const entry = photosById.get(product.id)
  if (!entry || !product.modelName?.split(',').some((name) => name.trim() === entry.model))
    return []
  return entry.photos.map(([file, caption]) => ({
    url: '/images/product-detail/photos/' + file + '.webp',
    alt: caption,
    caption,
  }))
}
