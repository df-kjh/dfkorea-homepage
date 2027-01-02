import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRouter, createMemoryHistory, RouterLink } from 'vue-router'
import TheNavigation from './TheNavigation.vue'
import TheFooter from './TheFooter.vue'

const wrappers: VueWrapper[] = []
const originalWidth = window.innerWidth
async function setup(path = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
  })
  await router.push(path)
  const wrapper = mount(TheNavigation, {
    attachTo: document.body,
    global: { plugins: [router], stubs: { NuxtLink: RouterLink } },
  })
  wrappers.push(wrapper)
  await flushPromises()
  return { wrapper, router }
}
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
})
describe('public navigation', () => {
  it('observes a newly resolved home Hero and ignores late callbacks from a departed route', async () => {
    const callbacks: IntersectionObserverCallback[] = []
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          callbacks.push(callback)
        }
        observe() {}
        disconnect() {}
      },
    )
    const content = document.createElement('main')
    content.id = 'public-content'
    document.body.append(content)
    const { wrapper, router } = await setup('/')
    expect(wrapper.get('[data-site-header]').attributes('data-tone')).toBe('paper')
    content.innerHTML = '<section data-light-hero></section>'
    await new Promise((resolve) => setTimeout(resolve, 0))
    callbacks[0]?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    await flushPromises()
    expect(wrapper.get('[data-site-header]').attributes('data-tone')).toBe('ink')
    await router.push('/products')
    await flushPromises()
    callbacks[0]?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    await flushPromises()
    expect(wrapper.get('[data-site-header]').attributes('data-tone')).toBe('paper')
    content.replaceChildren()
    await router.push('/')
    await flushPromises()
    content.innerHTML = '<section data-light-hero></section>'
    await new Promise((resolve) => setTimeout(resolve, 0))
    callbacks[1]?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    await flushPromises()
    expect(wrapper.get('[data-site-header]').attributes('data-tone')).toBe('ink')
  })
  it('keeps the home header readable while scrolling and using the full menu', async () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const hero = document.createElement('section')
    hero.dataset.lightHero = ''
    document.body.append(hero)
    const rect = vi
      .spyOn(hero, 'getBoundingClientRect')
      .mockReturnValue({ top: 0, bottom: 800 } as DOMRect)
    const { wrapper } = await setup()
    const header = wrapper.get('[data-site-header]')
    expect(header.attributes('data-tone')).toBe('ink')
    expect(wrapper.get('.public-brand').attributes('href')).toBe('/')
    expect(wrapper.get('.public-brand__logo').attributes('src')).toBe(
      '/branding/df-korea-logo-clear.webp',
    )
    expect(wrapper.get('.public-nav__kinda').attributes('href')).toBe(
      'https://kinda.dfkorealed.com/',
    )
    const toggle = wrapper.get('[data-menu-toggle]')
    await toggle.trigger('click')
    expect(header.attributes('data-tone')).toBe('paper')
    expect(wrapper.get('.public-brand__logo').attributes('src')).toBe(
      '/branding/df-korea-logo-clear.webp',
    )
    expect(wrapper.get('.public-nav__secondary a').attributes('href')).toBe('/about#history')
    await toggle.trigger('click')
    expect(header.attributes('data-tone')).toBe('ink')
    vi.stubGlobal('scrollY', 100)
    window.dispatchEvent(new Event('scroll'))
    await flushPromises()
    expect(header.attributes('data-tone')).toBe('ink')
    rect.mockReturnValue({ top: -760, bottom: 40 } as DOMRect)
    window.dispatchEvent(new Event('scroll'))
    await flushPromises()
    expect(header.attributes('data-tone')).toBe('paper')
    rect.mockReturnValue({ top: 0, bottom: 800 } as DOMRect)
    vi.stubGlobal('scrollY', 0)
    window.dispatchEvent(new Event('scroll'))
    await flushPromises()
    expect(header.attributes('data-tone')).toBe('ink')
  })
  it('uses the same contrast switch on a public detail masthead', async () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const hero = document.createElement('header')
    hero.dataset.pageHero = ''
    document.body.append(hero)
    const rect = vi
      .spyOn(hero, 'getBoundingClientRect')
      .mockReturnValue({ top: 0, bottom: 420 } as DOMRect)
    const { wrapper } = await setup('/blog/article')
    const header = wrapper.get('[data-site-header]')
    expect(header.attributes('data-tone')).toBe('ink')
    rect.mockReturnValue({ top: -390, bottom: 30 } as DOMRect)
    window.dispatchEvent(new Event('scroll'))
    await flushPromises()
    expect(header.attributes('data-tone')).toBe('paper')
  })
  it('retains company details, all menu routes and external links in the footer', async () => {
    const { router } = await setup('/about')
    const footer = mount(TheFooter, {
      global: { plugins: [router], stubs: { NuxtLink: RouterLink } },
    })
    wrappers.push(footer)
    expect(footer.findAll('a').map((link) => link.attributes('href'))).toEqual([
      '/',
      '/about',
      '/products',
      '/experience',
      '/certificates',
      '/blog',
      '/about#history',
      'https://blog.naver.com/kknkju',
      'https://kinda.dfkorealed.com/',
    ])
    expect(footer.text()).toContain('032-551-2954')
  })
  it('keeps the public routes and marks a detail page parent current', async () => {
    const { wrapper } = await setup('/products/example')
    const links = wrapper.findAll('.public-nav__desktop a')
    expect(links.map((link) => link.attributes('href'))).toEqual([
      '/about',
      '/products',
      '/experience',
      '/certificates',
      '/blog',
    ])
    expect(links.map((link) => link.text())).toEqual(['회사소개', '제품', '체험', '인증', '소식'])
    expect(links[1]?.attributes('aria-current')).toBe('page')
    expect(wrapper.get('[data-site-header]').attributes('data-tone')).toBe('paper')
  })
  it('links the experience in the desktop and expanded menus', async () => {
    const { wrapper } = await setup('/experience')
    await wrapper.get('[data-menu-toggle]').trigger('click')
    for (const menu of ['.public-nav__desktop', '.public-nav__mobile']) {
      const link = wrapper.get(menu + ' a[href="/experience"]')
      expect(link.text()).toContain('체험')
    }
  })
  it('supports mobile disclosure, Escape focus return, route close and desktop reset', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    const { wrapper, router } = await setup('/about')
    const toggle = wrapper.get('[data-menu-toggle]')
    expect(toggle.attributes('aria-controls')).toBe('public-mobile-navigation')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    ;(wrapper.get('.public-nav__mobile a').element as HTMLAnchorElement).focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle.element)
    await toggle.trigger('click')
    await router.push('/blog')
    await flushPromises()
    expect(toggle.attributes('aria-expanded')).toBe('false')
    await toggle.trigger('click')
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 })
    window.dispatchEvent(new Event('resize'))
    await flushPromises()
    expect(toggle.attributes('aria-expanded')).toBe('false')
  })
})
