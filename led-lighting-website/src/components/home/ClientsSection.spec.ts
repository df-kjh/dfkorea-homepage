import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import ClientsSection from './ClientsSection.vue'

it('shows all fifteen partners once without playback controls', () => {
  const wrapper = mount(ClientsSection)
  const logos = wrapper.findAll('img').map((logo) => logo.attributes('alt'))
  expect(logos).toHaveLength(15)
  for (const logo of wrapper.findAll('img')) {
    expect(logo.attributes('src')).toMatch(/^\/images\/clients\/[a-z0-9-]+\.(svg|png)$/i)
  }
  expect(new Set(logos).size).toBe(15)
  const lastRow = wrapper.findAll('img').slice(-5)
  expect(lastRow.map((logo) => [logo.attributes('alt'), logo.attributes('src')])).toEqual([
    ['LH 한국토지주택공사 로고', '/images/clients/lh.png'],
    ['롯데건설 로고', '/images/clients/lotte-enc.svg'],
    ['KCC건설 로고', '/images/clients/kcc-enc.png'],
    ['호반건설 로고', '/images/clients/hoban-enc.svg'],
    ['서울특별시교육청 로고', '/images/clients/seoul-education.png'],
  ])
  expect(wrapper.find('button').exists()).toBe(false)
  wrapper.unmount()
})

it('falls back to the partner name and retries a replacement image', async () => {
  const wrapper = mount(ClientsSection, {
    props: { clients: [{ name: '파트너 A', logo: '/a.svg' }] },
  })
  await wrapper.get('img').trigger('error')
  expect(wrapper.get('.partner-name').text()).toBe('파트너 A')
  await wrapper.setProps({ clients: [{ name: '파트너 A', logo: '/replacement.svg' }] })
  expect(wrapper.get('img').attributes('src')).toBe('/replacement.svg')
  expect(wrapper.get('img').attributes('alt')).toBe('파트너 A 로고')
  wrapper.unmount()
})
