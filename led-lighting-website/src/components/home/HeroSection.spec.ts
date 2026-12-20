import { nextTick } from 'vue'
import { journeyFrame } from './useLightJourney'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import HeroSection from './HeroSection.vue'

describe('DF Korea film hero', () => {
  const mountHero = () => mount(HeroSection, { global: { stubs: { NuxtLink: true } } })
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
    expect(wrapper.find('.journey-video').exists()).toBe(false)
    expect(wrapper.get('.journey-moldbar').text()).toContain('LED 몰드바')
    expect(wrapper.get('.journey-parking').text()).toContain('LED 주차장등')
    await wrapper.get('[data-motion-control]').trigger('click')
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce()
    await wrapper.get('[aria-label="이전 장면"]').trigger('click')
    expect(wrapper.get('.number').text()).toBe('05')
    await wrapper.get('[aria-label="다음 장면"]').trigger('click')
    expect(wrapper.get('.number').text()).toBe('01')
    await wrapper.get('.hero-video').trigger('error')
    expect(wrapper.find('.reel').exists()).toBe(false)
    expect(wrapper.find('.watch').exists()).toBe(true)
    wrapper.unmount()
  })

  it('seeks to the product scenes and wraps after the last space', async () => {
    const wrapper = mountHero()
    const video = wrapper.get<HTMLVideoElement>('.hero-video').element
    for (const start of [3.75, 6.25, 8.5, 12.75, 0]) {
      await wrapper.get('[aria-label="다음 장면"]').trigger('click')
      expect(video.currentTime).toBe(start)
    }
    wrapper.unmount()
  })

  it('preserves the matching pose, always advances and holds the last decoded frame', () => {
    expect(journeyFrame(0, 6.25)).toBe(0)
    expect(journeyFrame(0, 6.75)).toBe(15)
    expect(journeyFrame(0, 0)).toBe(0)
    expect(journeyFrame(0.16, 0)).toBeLessThanOrEqual(5)
    expect(journeyFrame(0.24, 0)).toBe(25)
    expect(journeyFrame(0.5, 0)).toBe(154)
    for (const start of [0, 6.25, 6.75, 7.75, 8.5, 12.75]) {
      const frames = Array.from({ length: 101 }, (_, i) => journeyFrame(i / 100, start))
      expect(frames).toEqual([...frames].sort((a, b) => a - b))
      expect(frames[94]).toBe(359)
      expect(frames[100]).toBe(359)
    }
  })

  async function mountJourney() {
    const wrapper = mountHero()
    const root = wrapper.get<HTMLElement>('[data-light-journey]').element
    const viewport = wrapper.get<HTMLElement>('.hero-viewport').element
    Object.defineProperty(root, 'offsetHeight', { value: 3200 })
    Object.defineProperty(viewport, 'offsetHeight', { value: 800 })
    let top = 0
    vi.spyOn(root, 'getBoundingClientRect').mockImplementation(() => ({ top }) as DOMRect)
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    const camera = wrapper.get<HTMLVideoElement>('.journey-video')
    let seeking = false
    Object.defineProperties(camera.element, {
      readyState: { value: 4 },
      seeking: { get: () => seeking },
    })
    const scroll = async (progress: number) => {
      top = -2400 * progress
      window.dispatchEvent(new Event('scroll'))
      await new Promise(requestAnimationFrame)
      await nextTick()
    }
    await camera.trigger('loadeddata')
    return {
      wrapper,
      viewport,
      camera,
      scroll,
      setSeeking: (value: boolean) => {
        seeking = value
      },
    }
  }

  it('shows the matching still after a failed seek and only retries on a different frame', async () => {
    const { wrapper, viewport, camera, scroll } = await mountJourney()
    expect(camera.classes()).toContain('ready')
    const setTime = vi.fn()
    let actualTime = 0
    Object.defineProperty(camera.element, 'currentTime', {
      get: () => actualTime,
      set: setTime,
    })
    await scroll(0.7)
    await camera.trigger('seeked')
    await camera.trigger('seeked')
    await camera.trigger('loadeddata')
    await scroll(0.70001)
    expect(setTime).toHaveBeenCalledOnce()
    expect(camera.classes()).not.toContain('ready')
    expect(viewport.style.getPropertyValue('--reveal')).toBe('1')
    await scroll(0.25)
    expect(setTime).toHaveBeenCalledTimes(2)
    actualTime = journeyFrame(0.25, 0) / 30
    await camera.trigger('seeked')
    expect(camera.classes()).toContain('ready')
    expect(setTime).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('coalesces rapid seeks, disables faded controls and restores the paused hero on return', async () => {
    const { wrapper, viewport, camera, scroll, setSeeking } = await mountJourney()
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    await wrapper.get('.discover').trigger('click')
    expect(scrollTo).toHaveBeenCalledWith({
      top: expect.closeTo(window.scrollY + 408),
      behavior: 'smooth',
    })
    await wrapper.get('.hero-video').trigger('playing')
    await wrapper.get('[data-motion-control]').trigger('click')
    vi.mocked(HTMLMediaElement.prototype.play).mockClear()

    await scroll(0.04)
    expect(wrapper.get('.reel').attributes('inert')).toBeUndefined()
    const background = wrapper.get<HTMLVideoElement>('.hero-video').element
    background.currentTime = 6.75
    await scroll(0.07)
    expect(camera.element.currentTime).toBe(0.5)
    await scroll(0.04)
    background.currentTime = 7.25
    await scroll(0.07)
    expect(camera.element.currentTime).toBe(1.5)
    await scroll(0.25)
    const first = camera.element.currentTime
    expect(first).toBeGreaterThan(0)
    expect(wrapper.get('.actions').attributes('inert')).toBeDefined()
    expect(wrapper.get('.reel').attributes('inert')).toBeDefined()
    expect(wrapper.get('.discover').attributes('inert')).toBeDefined()
    setSeeking(true)
    await scroll(0.8)
    await scroll(0.5)
    expect(camera.element.currentTime).toBe(first)
    setSeeking(false)
    await camera.trigger('seeked')
    expect(camera.element.currentTime).toBe(journeyFrame(0.5, 0) / 30)
    await scroll(1)
    expect(viewport.style.getPropertyValue('--facts')).toBe('1')
    await camera.trigger('error')
    expect(camera.classes()).not.toContain('ready')
    await scroll(0)
    expect(camera.element.currentTime).toBe(0)
    expect(wrapper.get('.actions').attributes('inert')).toBeUndefined()
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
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
