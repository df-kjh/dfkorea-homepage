import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import catalog from '../__fixtures__/catalog.json'
import { getStory } from './catalog'
import CatalogDetail from './CatalogDetail.vue'

vi.mock('@/composables/useQuoteDraft', () => ({
  useQuoteDraft: () => ({ addProduct: vi.fn() }),
}))

const NuxtLink = defineComponent({
  props: { to: String },
  setup:
    (props, { slots }) =>
    () =>
      h('a', { href: props.to }, slots.default?.()),
})

describe('공개 제품 상세 카탈로그', () => {
  it.each(catalog)(
    '$product.name의 주요 정보와 연결 주소를 초기 HTML에서 제공한다',
    async ({ product }) => {
      const story = getStory(product.id)!
      expect(story?.id).toBe(product.id)
      const registeredImages = product.images.map(({ image, description }) => ({
        url: image,
        alt: description ?? product.name,
      }))
      const app = createSSRApp({
        render: () => h(CatalogDetail, { product, story, registeredImages }),
      })
      app.component('NuxtLink', NuxtLink)
      const root = document.createElement('div')
      root.innerHTML = await renderToString(app)
      expect(root.querySelectorAll('h1')).toHaveLength(1)
      expect(root.querySelector('h1')?.textContent).toContain(story.name)
      expect(root.querySelector('.heroShot img')?.getAttribute('src')).toBe(story.front)
      expect(root.querySelectorAll('#space figure')).toHaveLength(3)
      expect(root.querySelectorAll('#featureRows > article')).toHaveLength(story.feature.length)
      expect(root.querySelector('#specs')?.textContent).toContain(story.scope)
      expect(root.querySelectorAll('#quote [data-quote]')).toHaveLength(1)
      expect(!!root.querySelector('#dimming')).toBe(story.dimming)
      for (const link of root.querySelectorAll<HTMLAnchorElement>('.rail a')) {
        expect(root.querySelector(link.hash)).not.toBeNull()
      }
      const related = [...root.querySelectorAll('.related a')].map((link) =>
        link.getAttribute('href'),
      )
      expect(new Set(related).size).toBe(2)
      for (const url of related) {
        expect(url).not.toBe('/products/' + product.id)
        expect(catalog.some(({ product }) => url === '/products/' + product.id)).toBe(true)
      }
      for (const [name, value] of story.specs) {
        if (name === '광효율') expect(value).toMatch(/^(105|110) lm\/W 이상$/)
      }
      if (['p09', 'p12'].includes(story.key)) {
        expect(root.querySelector('.registered')).toBeNull()
      }
      if (story.key === 'p12') {
        const narrative = [...root.querySelectorAll('#hero, #space, #design')].flatMap(
          (section) => [
            section.textContent,
            ...[...section.querySelectorAll('img')].map((image) => image.alt),
          ],
        )
        expect(narrative.join(' ')).not.toMatch(/\d\s*(?:mm|cm|m\b|㎜)|폭|길이|높이|가느다란|좁은/)
        expect(root.querySelector('#specs')?.textContent).toContain('1,200 × 40 × 60 mm')
      }
    },
  )
})

describe('대표와 구조 사진 및 설치 연출 연결', () => {
  it('교정 사진을 해당 모델에만 노출하고 세 장의 순서를 유지한다', () => {
    const byKey = new Map(
      catalog.map(({ product }) => {
        const story = getStory(product.id)!
        return [story.key, story]
      }),
    )
    const stair = byKey.get('p09')!
    expect(stair.front).toMatch(/stair-front\.webp$/)
    expect(stair.feature[0]?.[0]).toMatch(/stair-four\.webp$/)
    expect(stair.feature.flat().join(' ')).not.toContain('단지 로고')
    expect(stair.shots[0][0]).toMatch(/stairs-v2\.webp$/)
    const clean = byKey.get('p12')!
    expect(clean.front).toBe('/images/catalog/cleanroom-front.webp')
    expect(clean.feature.map(([url]) => url)).toEqual([
      '/images/catalog/cleanroom-u2-angle.webp',
      '/images/catalog/cleanroom-u2-end.webp',
      '/images/catalog/50.webp',
    ])
    expect(clean.shots.map(([url, , , credit]) => [url, credit])).toEqual([
      ['/images/catalog/spaces/cleanroom-u2-install.webp', 'AI 설치 연출'],
      ['/images/catalog/cleanroom-u2-angle.webp', 'AI 제품 연출'],
      ['/images/catalog/cleanroom-u2-end.webp', 'AI 제품 연출'],
    ])
    expect(byKey.get('p02')!.front).toBe('/images/catalog/board-front.svg')
    expect(byKey.get('p14')!.front).toBe('/images/catalog/parking-wide-front.webp')
    expect(byKey.get('p16')!.front).toBe('/images/catalog/parking-steady-front.webp')
    const dimming = byKey.get('p15')!
    expect(dimming.front).toBe('/images/catalog/parking-pir-front.webp')
    expect(dimming.feature.map(([url]) => url)).toEqual([
      dimming.front,
      '/images/catalog/parking-mw-front.webp',
    ])
    const mold = byKey.get('mold')!
    expect(mold.front).toBe('/images/catalog/mold-mw-front.webp')
    expect(mold.feature.map(([url]) => url)).toEqual([
      '/images/catalog/mold-mw-angle.webp',
      '/images/catalog/mold-mw-flat-sensor.webp',
      '/images/catalog/55.webp',
      '/images/catalog/field/mold-joints.svg',
    ])
    expect(mold.shots.slice(1).map(([url, , , credit]) => [url, credit])).toEqual([
      ['/images/catalog/spaces/mold-junction-spaced.webp', 'AI 설치 연출'],
      ['/images/catalog/spaces/mold-offset-hangers.webp', 'AI 설치 연출'],
    ])
    const fronts = new Map([...byKey.values()].map((item) => [item.id, item.front]))
    for (const item of byKey.values()) {
      for (const link of item.related) expect(link.front).toBe(fronts.get(link.id))
    }
    expect(byKey.get('p02')!.shots[2][0]).toMatch(/classroom-v3\.webp$/)
    const moisture = byKey.get('p04')!
    expect(moisture.related.find(({ id }) => id === clean.id)?.tagline).toBe(clean.tagline)
    expect(moisture.front).toMatch(/moisture-front\.webp$/)
    expect(moisture.shots[0].slice(0, 2)).toEqual([
      '/images/catalog/spaces/utility-v2.webp',
      '배관 사이의 긴 통로',
    ])
    expect(moisture.shots[2][1]).toBe('전선이 나오는 끝단')
  })
})

describe('제품 실사와 설치 연출의 구분', () => {
  const stories = catalog.map(({ product }) => getStory(product.id)!)
  const find = (key: string) => stories.find((story) => story.key === key)!
  it('현장 방향을 교정하고, 원본 사진의 글자를 유지한다', () => {
    const guide = find('p10')
    expect(guide.shots.map((s) => s[5])).toEqual([null, 'rotate', 'rotate'])
    expect(guide.shots.every((s) => s[3] === '설치 현장')).toBe(true)
  })
  it('새 설치 장면은 배경 위에 제품을 겹치지 않고 제품별 연출로 표시한다', () => {
    const shots = stories.flatMap((s) => s.shots).filter(([url]) => url.includes('/field/'))
    expect(shots).toHaveLength(30)
    expect(new Set(shots.map(([url]) => url)).size).toBe(shots.length)
    for (const shot of shots) {
      expect(shot[3]).toBe('AI 설치 연출')
      expect(shot[5]).toBeNull()
    }
  })
  it('센서 위치와 정면이 일치하고, 두 도식과 스프링 실사를 연결한다', () => {
    for (const key of ['p21', 'p17']) {
      const item = find(key)
      expect(item.feature[0]?.[0]).toBe(item.front)
      expect(item.shots[1][5]).toBe('product')
    }
    expect(find('mold').feature[3]?.[0]).toMatch(/mold-joints\.svg$/)
    expect(find('p04').feature[1]?.[0]).toMatch(/moisture-dimensions\.svg$/)
    expect(find('p08').feature[1]?.[0]).toMatch(/downlight-rear\.webp$/)
  })
})
