import { mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import type { Product } from '@/types'
import ProductCarousel from './ProductCarousel.vue'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
it('disables both arrow controls when the loaded products fit without scrolling', () => {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
  const carousel = mount(ProductCarousel, {
    props: { products: [] },
    global: { stubs: { NuxtLink: { template: '<a><slot /></a>' } } },
  })
  const arrows = carousel.findAll('button')
  expect(arrows).toHaveLength(2)
  expect(arrows.every((button) => button.attributes('disabled') !== undefined)).toBe(true)
  expect(arrows[0]!.attributes('aria-label')).toContain('이전')
  carousel.unmount()
})

it('moves by one card including its gap and respects reduced motion', async () => {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(900)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  const carousel = mount(ProductCarousel, {
    attachTo: document.body,
    props: { products: [{ id: 'first' }, { id: 'second' }] as Product[] },
    global: { stubs: { ProductCard: true, NuxtLink: { template: '<a><slot /></a>' } } },
  })
  await carousel.vm.$nextTick()
  const track = carousel.get<HTMLElement>('.products-track').element
  track.style.columnGap = '24px'
  track.scrollBy = vi.fn()
  vi.spyOn(carousel.get('article').element, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 276, 220),
  )
  await carousel.get('[aria-label="다음 제품 보기"]').trigger('click')
  expect(track.scrollBy).toHaveBeenCalledWith({ left: 300, behavior: 'auto' })
  carousel.unmount()
})
