import { existsSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import AboutHero from './AboutHero.vue'

it('shows the company photos independently of the optional hero override', async () => {
  const wrapper = mount(AboutHero, { global: { stubs: { NuxtLink: true } } })
  const hero = wrapper.get('header img')
  expect(hero.attributes('src')).toBe('/images/about/led-board.webp')
  expect(hero.attributes('alt')).toBe('')
  for (const image of wrapper.findAll('img')) {
    expect(existsSync('public' + image.attributes('src'))).toBe(true)
  }
  await wrapper.setProps({ heroImage: '/company.webp' })
  expect(hero.attributes('src')).toBe('/company.webp')
  expect(wrapper.findAll('figure img').map((img) => img.attributes('src'))).toEqual([
    '/images/about/panels-lit.webp',
    '/images/product-detail/photos/guidance-lit.webp',
  ])
})
