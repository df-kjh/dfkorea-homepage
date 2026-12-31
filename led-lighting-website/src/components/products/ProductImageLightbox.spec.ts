import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import ProductImageLightbox from './ProductImageLightbox.vue'

enableAutoUnmount(afterEach)

function open(url: string) {
  return mount(ProductImageLightbox, {
    props: { title: '제품 구조', image: { url, alt: '제품 사진' } },
    global: { stubs: { teleport: true } },
  })
}

describe('제품 사진과 도면 확대', () => {
  it.each(['field/mold-joints.svg', 'field/moisture-dimensions.svg', '29.webp'])(
    '%s의 원본 URL을 유지하며 확대하고 다시 맞춘다',
    async (name) => {
      const url = '/images/catalog/' + name
      const wrapper = open(url)
      const control = () => wrapper.get('button[aria-pressed]')
      expect(control().attributes('aria-pressed')).toBe('false')
      await control().trigger('click')
      expect(control().attributes('aria-pressed')).toBe('true')
      expect(wrapper.get('img').attributes('src')).toBe(url)
      expect(wrapper.get('.zoomed').attributes('tabindex')).toBe('0')
      await wrapper.get('img').trigger('click')
      expect(control().attributes('aria-pressed')).toBe('false')
      expect(wrapper.emitted('close')).toBeUndefined()
    },
  )

  it('다른 사진이나 다시 연 사진은 화면에 맞추고 기존 닫기 동작을 유지한다', async () => {
    const wrapper = open('/images/catalog/29.webp')
    await wrapper.get('img').trigger('click')
    await wrapper.setProps({ image: { url: '/images/catalog/28.webp', alt: '직부등' } })
    expect(wrapper.get('button[aria-pressed]').attributes('aria-pressed')).toBe('false')
    await wrapper.get('img').trigger('click')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('close')).toHaveLength(1)
    await wrapper.setProps({ image: null })
    await wrapper.setProps({ image: { url: '/images/catalog/28.webp', alt: '직부등' } })
    expect(wrapper.find('.zoomed').exists()).toBe(false)
    await wrapper.get('[aria-label="이미지 상세보기 닫기"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(2)
  })

  it('크린룸 배선 사진의 기존 잘림과 일반 등록 사진을 보존한다', async () => {
    const wrapper = open('/images/catalog/50.webp')
    expect(wrapper.get('picture.wiring img').attributes('src')).toBe('/images/catalog/50.webp')
    expect(wrapper.find('button[aria-pressed]').exists()).toBe(false)
    await wrapper.setProps({ image: { url: '/uploads/other.jpg', alt: '등록 사진' } })
    expect(wrapper.find('button[aria-pressed]').exists()).toBe(false)
  })
})
