import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

const clamp = (value: number) => Math.min(1, Math.max(0, value))
function fade(value: number, from: number, to: number) {
  const x = clamp((value - from) / (to - from))
  return x * x * (3 - 2 * x)
}

const handoff = 0.06
const fps = 30
const lastFrame = 359
const frameTime = (frame: number) => frame / fps

// The 15s loop holds the end cap until 6.5s, then plays the take at 2× speed. When we are already
// near its start, carry that pose forward and converge at the parking reveal.
// For a later shot, dissolve through the push-in instead of rewinding on screen.
export function journeyFrame(progress: number, loopTime: number) {
  const start = loopTime >= 6.5 && loopTime <= 7.75 ? (loopTime - 6.5) * 2 : 0
  // Accelerate for the first 20% and brake for the final 8%. Integrating
  // these linear speed ramps leaves 70% at cruising speed. The end cap is
  // still in view when the crossfade finishes, even on a slow scroll.
  const p = clamp(progress)
  const distance =
    p < 0.3
      ? Math.max(0, p - 0.1) ** 2 / 0.4
      : p > 0.86
        ? 0.7 - Math.max(0, 0.94 - p) ** 2 / 0.16
        : p - 0.2
  const travel = distance / 0.7
  const offset = start * fps * Math.max(0, 1 - travel / 0.42)
  return Math.round(travel * lastFrame + offset)
}

export function useLightJourney(background: Ref<HTMLVideoElement | undefined>) {
  const journey = ref<HTMLElement>()
  const viewport = ref<HTMLElement>()
  const camera = ref<HTMLVideoElement>()
  const progress = ref(0)
  const controlsHidden = computed(() => progress.value > handoff)
  const ready = ref(false)
  const enabled = ref(false)
  let frame = 0
  let loopTime = 0
  let requestedFrame = 0
  let attempted = false
  let distance = 0

  const style = computed(() => {
    const p = progress.value
    const blend = fade(p, handoff, 0.145)
    const facts = fade(p, 0.78, 0.94)
    const reveal = fade(p, 0.44, 0.5)
    return {
      '--intro': 1 - fade(p, 0, 0.105),
      '--push': 1 + 0.32 * fade(p, 0.02, 0.145),
      '--departure': Math.min(1, p / 0.12),
      '--travel': blend,
      '--moldbar': fade(p, 0.105, 0.17) * (1 - reveal),
      '--parking': fade(p, 0.5, 0.58) * (1 - fade(p, 0.72, 0.8)),
      '--reveal': reveal,
      '--facts': facts,
    }
  })

  // Only one seek in flight. The browser may still be decoding an older GOP
  // when the user reverses direction. On seeked, skip to the newest request.
  function seek() {
    const video = camera.value
    if (!video || video.error || video.readyState < 1 || video.seeking) return
    const target = frameTime(requestedFrame)
    if (Math.abs(video.currentTime - target) > 0.5 / fps) {
      // A server without byte ranges can report "seeked" at 0 after every
      // assignment. Never reissue that request from its own completion event.
      if (attempted) {
        ready.value = false
        return
      }
      attempted = true
      try {
        video.currentTime = target
      } catch {
        // Some mobile decoders reject seeking until media is available.
        ready.value = false
      }
    } else if (video.readyState >= 2) {
      ready.value = true
    }
  }
  function update() {
    frame = 0
    const root = journey.value
    const next = distance && root ? clamp(-root.getBoundingClientRect().top / distance) : 0
    if (next === progress.value) return
    // Until the controls fade, playback or a manual chapter change can still
    // alter the pose. Capture it at the same threshold that pauses the loop.
    if (!controlsHidden.value && next > handoff) loopTime = background.value?.currentTime ?? 0
    if (next <= handoff) loopTime = 0
    progress.value = next
    const target = journeyFrame(next, loopTime)
    if (target !== requestedFrame) attempted = false
    requestedFrame = target
    seek()
  }
  function schedule() {
    if (!frame && distance) frame = requestAnimationFrame(update)
  }
  function measure() {
    // CSS reserves all scroll room before hydration. In reduced motion and on
    // short viewports both heights match and the sections flow normally.
    distance = Math.max(0, (journey.value?.offsetHeight ?? 0) - (viewport.value?.offsetHeight ?? 0))
    if (!distance) ready.value = false
    if (frame) cancelAnimationFrame(frame)
    enabled.value = distance > 0
    update()
  }
  function destination() {
    const root = journey.value!
    const bounds = root.getBoundingClientRect()
    if (distance) return window.scrollY + bounds.top + distance * 0.17
    const header = document.querySelector('[data-site-header]')?.getBoundingClientRect().height ?? 0
    return (
      window.scrollY +
      (root.querySelector('.hero-shell')?.getBoundingClientRect().bottom ?? bounds.bottom) -
      header
    )
  }

  let observer: ResizeObserver | undefined
  onMounted(() => {
    measure()
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure)
      observer.observe(viewport.value!)
      observer.observe(journey.value!)
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', measure)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', measure)
    observer?.disconnect()
    cancelAnimationFrame(frame)
  })
  return { journey, viewport, camera, ready, enabled, controlsHidden, style, seek, destination }
}
