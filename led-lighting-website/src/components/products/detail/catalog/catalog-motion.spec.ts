import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { dimmingFrame, journeyFrame } from './catalog-motion'
import CatalogDimming from './CatalogDimming.vue'
import CatalogJourney from './CatalogJourney.vue'
import type { Story } from './catalog'

const shot = (title: string, index: number): Story['shots'][number] => [
  '/' + index + '.webp',
  title,
  '설치 공간 설명',
  '제품 사진 · 배경 연출',
  '50% 50%',
  null,
]
const story = { key: 'wall', shots: [shot('벽면', 0), shot('통로', 1), shot('계단', 2)] } as Story

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('제품 상세 설치 공간', () => {
  it('스크롤 순서와 무관하게 같은 위치에서 같은 장면을 표시한다', () => {
    expect([0, 0.5, 1, 0.5, 0].map((n) => journeyFrame(n).index)).toEqual([0, 1, 2, 1, 0])
    for (let i = 0; i <= 100; i++) {
      const parts = journeyFrame(i / 100).frames
      expect(parts.filter((part) => part['--type'] > 0).length).toBeLessThanOrEqual(1)
      for (const part of parts) {
        expect(part['--mix']).toBeGreaterThanOrEqual(0)
        expect(part['--mix']).toBeLessThanOrEqual(1)
      }
    }
  })
  it('SSR 문서에 세 장면, 설명과 출처를 포함한다', async () => {
    const app = createSSRApp({ render: () => h(CatalogJourney, { story }) })
    const html = await renderToString(app)
    expect(html.match(/<figure/g)).toHaveLength(3)
    expect(html.match(/제품 사진 · 배경 연출/g)).toHaveLength(3)
    expect(html).toContain('id="space"')
  })
  it('언마운트 시 스크롤 간섭과 애니메이션을 정리한다', () => {
    const cancel = vi.spyOn(window, 'cancelAnimationFrame')
    const remove = vi.spyOn(window, 'removeEventListener')
    const wrapper = mount(CatalogJourney, { props: { story } })
    window.dispatchEvent(new Event('scroll'))
    wrapper.unmount()
    expect(cancel).toHaveBeenCalled()
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function))
  })
})

describe('제품 상세 디밍 비교', () => {
  it('그룹 모드는 세 대가 같이 밝아졌다가 모두 대기로 복귀한다', () => {
    expect(dimmingFrame(0, '그룹디밍').lights).toEqual([0, 0, 0, 0, 0])
    expect(dimmingFrame(0.43, '그룹디밍').lights).toEqual([0, 1, 1, 1, 0])
    expect(dimmingFrame(0.95, '그룹디밍').lights).toEqual([0, 0, 0, 0, 0])
  })
  it('개별 모드는 이동에 맞춰 차례대로 반응한다', () => {
    expect(dimmingFrame(0.29, '개별디밍').lights).toEqual([0, 1, 0, 0, 0])
    expect(dimmingFrame(0.43, '개별디밍').lights).toEqual([0, 0, 1, 0, 0])
    expect(dimmingFrame(0.61, '개별디밍').lights).toEqual([0, 0, 0, 1, 0])
  })
  it('동작 줄이기는 감지 시점에서 멈추고 선택한 모드를 견적으로 보낸다', async () => {
    const remove = vi.fn()
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: remove,
    }))
    const wrapper = mount(CatalogDimming, { props: { story } })
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.ds-caption').text()).toContain('조명 세 대가 함께')
    expect(wrapper.find('button[aria-label="재생"]').exists()).toBe(true)
    await wrapper.findAll('.ds-modes button')[1]!.trigger('click')
    expect(wrapper.get('.ds-caption').text()).toContain('가까운 조명')
    expect(wrapper.emitted('mode')).toEqual([['개별디밍']])
    wrapper.unmount()
    expect(remove).toHaveBeenCalledWith('change', expect.any(Function))
  })
})
