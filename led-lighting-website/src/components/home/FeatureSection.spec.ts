import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import FeatureSection from './FeatureSection.vue'

it('pairs each expanded application with one image and description', async () => {
  const wrapper = mount(FeatureSection)
  const controls = wrapper.findAll('button[aria-controls]')
  expect(controls).toHaveLength(3)
  for (const index of [0, 1, 2, 0]) {
    const button = controls[index]!
    await button.trigger('click')
    expect(wrapper.findAll('[aria-expanded=true]')).toHaveLength(1)
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(
      wrapper.get('#' + button.attributes('aria-controls')).attributes('hidden'),
    ).toBeUndefined()
    expect(wrapper.findAll('img[aria-hidden=false]')).toHaveLength(1)
    expect(wrapper.findAll('img')[index]!.attributes('aria-hidden')).toBe('false')
  }
  await wrapper.get('.public-action').trigger('click')
  expect(wrapper.emitted('ctaClick')).toHaveLength(1)
  wrapper.unmount()
})
