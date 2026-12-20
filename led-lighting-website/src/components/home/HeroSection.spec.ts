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
  it('keeps the product action and 30s loop without film or scene controls', async () => {
    const wrapper = mountHero()
    expect(wrapper.findAll('h1')).toHaveLength(1)
    const bg = wrapper.get<HTMLVideoElement>('.hero-video')
    expect(bg.element.muted).toBe(true)
    expect(bg.element.loop).toBe(true)
    expect(bg.findAll('source').map((source) => source.attributes('src'))).toEqual([
      '/videos/light-space-mobile.mp4?v=30s',
      '/videos/light-space.mp4?v=30s',
    ])
    expect(wrapper.find('.watch, .reel, dialog, [data-motion-control]').exists()).toBe(false)
    await wrapper.get('.products').trigger('click')
    expect(wrapper.emitted('primaryClick')).toHaveLength(1)
    wrapper.unmount()
  })
  it('leaves the poster and product stills visible with reduced motion', () => {
    vi.mocked(window.matchMedia).mockReturnValue({ matches: true } as MediaQueryList)
    const wrapper = mountHero()
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
    expect(wrapper.get('.hero-video').attributes('poster')).toBe('/videos/light-space.jpg')
    expect(wrapper.find('.journey-video').exists()).toBe(false)
    expect(wrapper.get('.journey-moldbar').text()).toContain('LED 몰드바')
    expect(wrapper.get('.journey-parking').text()).toContain('LED 주차장등')
    wrapper.unmount()
  })

  it('preserves the matching pose, always advances and holds the last decoded frame', () => {
    expect(journeyFrame(0, 12.5)).toBe(0)
    expect(journeyFrame(0, 13)).toBe(15)
    expect(journeyFrame(0, 0)).toBe(0)
    expect(journeyFrame(0.16, 0)).toBeLessThanOrEqual(5)
    expect(journeyFrame(0.24, 0)).toBe(25)
    expect(journeyFrame(0.5, 0)).toBe(154)
    for (const start of [0, 12.5, 13, 15, 16.5, 24.55]) {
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

  it('coalesces rapid seeks, disables faded controls and resumes the hero on return', async () => {
    const { wrapper, viewport, camera, scroll, setSeeking } = await mountJourney()
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    await wrapper.get('.discover').trigger('click')
    expect(scrollTo).toHaveBeenCalledWith({
      top: expect.closeTo(window.scrollY + 408),
      behavior: 'smooth',
    })
    const background = wrapper.get<HTMLVideoElement>('.hero-video').element
    Object.defineProperty(background, 'paused', { value: false })
    vi.mocked(HTMLMediaElement.prototype.play).mockClear()

    await scroll(0.04)
    expect(wrapper.get('.actions').attributes('inert')).toBeUndefined()
    background.currentTime = 13
    await scroll(0.07)
    expect(vi.mocked(background.pause).mock.contexts).toContain(background)
    expect(camera.element.currentTime).toBe(0.5)
    await scroll(0.04)
    background.currentTime = 14
    await scroll(0.07)
    expect(camera.element.currentTime).toBe(1.5)
    await scroll(0.25)
    const first = camera.element.currentTime
    expect(first).toBeGreaterThan(0)
    expect(wrapper.get('.actions').attributes('inert')).toBeDefined()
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
    vi.mocked(background.play).mockClear()
    await scroll(0)
    expect(camera.element.currentTime).toBe(0)
    expect(wrapper.get('.actions').attributes('inert')).toBeUndefined()
    expect(vi.mocked(background.play).mock.contexts).toContain(background)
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
