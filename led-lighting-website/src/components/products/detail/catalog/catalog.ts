import { stories } from './catalog-data'

type Shot = [
  image: string,
  title: string,
  description: string,
  credit: string,
  position: string,
  composition: 'product' | 'rotate' | null,
]
type ProductLink = { id: string; name: string; front: string; tagline: string }

export interface Story extends ProductLink {
  key: string
  alt: string
  variant: string
  focus: string
  feature: [src: string, title: string, description: string][]
  variants: [label: string, value: string, detail: string][]
  scope: string
  specs: [label: string, value: string][]
  fields: Record<string, string[]>
  dimming: boolean
  sizes?: [number, number][]
  // 원본 사진에서 제품을 감싸는 경계의 백분율. 센서와 커버를 함께 포함한다.
  framing?: [left: number, top: number, right: number, bottom: number, shape?: string]
  related: ProductLink[]
  shots: [Shot, Shot, Shot]
}

const byId = new Map(stories.map((story) => [story.id, story]))
export function getStory(id: string) {
  return byId.get(id)
}

export function photoFrame(story: Story) {
  if (!story.framing) return
  const [left, top, right, bottom, shape = 'panel'] = story.framing
  const width = right - left,
    height = bottom - top
  // 벽부등과 계단표시등은 제품만 잘라 낸 원본 비율을 사용한다.
  const aspect = shape === 'wall' ? 2.652 : shape === 'sign' ? 1388 / 216 : 4 / 3
  const ratio = (aspect * width) / height
  return {
    shape,
    style: { '--ratio': ratio, '--wide': ratio > 2.3 ? 'min(72vw,96svh)' : 'min(52vw,38svh)' },
    crop: {
      width: 10000 / width + '%',
      left: (-100 * left) / width + '%',
      top: (-100 * top) / height + '%',
    },
  }
}
