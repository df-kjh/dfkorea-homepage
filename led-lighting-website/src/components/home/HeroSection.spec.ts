import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import HeroSection from './HeroSection.vue'

describe('DF Korea film hero', () => {
  const mountHero = () => mount(HeroSection)
  beforeEach(() => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false } as MediaQueryList)
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())
  it('loads the introduction only when requested and keeps both route actions', async () => {
    const wrapper = mountHero()
    expect(wrapper.findAll('h1')).toHaveLength(1)
    const bg = wrapper.get('.hero-video').element as HTMLVideoElement
    const film = wrapper.get('dialog video').element as HTMLVideoElement
    expect(bg.muted).toBe(true)
    expect(film.preload).toBe('none')
    expect(film.src).toContain('dfk-brand-film.mp4')
    expect(film.controls).toBe(true)
    await wrapper.get('.products').trigger('click')
    expect(wrapper.emitted('primaryClick')).toHaveLength(1)
    await wrapper.get('.watch').trigger('click')
    expect(wrapper.get('dialog').element.open).toBe(true)
    expect(vi.mocked(film.play).mock.contexts).toContain(film)
    await wrapper.get('.film-links button').trigger('click')
    expect(wrapper.emitted('secondaryClick')).toHaveLength(1)
    wrapper.unmount()
  })
  it('respects reduced motion, permits manual playback and loops the scene controls', async () => {
    vi.mocked(window.matchMedia).mockReturnValue({ matches: true } as MediaQueryList)
    const wrapper = mountHero()
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
    await wrapper.get('[data-motion-control]').trigger('click')
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce()
    await wrapper.get('[aria-label="이전 장면"]').trigger('click')
    expect(wrapper.get('.number').text()).toBe('03')
    await wrapper.get('[aria-label="다음 장면"]').trigger('click')
    expect(wrapper.get('.number').text()).toBe('01')
    await wrapper.get('.hero-video').trigger('error')
    expect(wrapper.find('.reel').exists()).toBe(false)
    expect(wrapper.find('.watch').exists()).toBe(true)
    wrapper.unmount()
  })

  it.each([false, true])('retains discover scrolling with reduced-motion=%s', async (reduced) => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: reduced } as MediaQueryList)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      bottom: 860,
    } as DOMRect)
    const wrapper = mountHero()
    await wrapper.get('[data-test="hero-scroll-down"]').trigger('click')
    expect(wrapper.emitted('scrollDown')).toEqual([[]])
    expect(scrollTo).toHaveBeenCalledWith({
      top: window.scrollY + 860,
      behavior: reduced ? 'auto' : 'smooth',
    })
    wrapper.unmount()
  })
})
