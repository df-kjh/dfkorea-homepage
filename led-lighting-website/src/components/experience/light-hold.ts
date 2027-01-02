// The controller operates in monotonic milliseconds, independently of the camera
// clock. Pausing playback, dragging, resizing or losing frames cannot extend a hold.
const HOLD_MS = 1000
const FADE_MS = 240
const RISE_MS = 180

function smooth(elapsed: number, duration: number) {
  const t = Math.max(0, Math.min(1, elapsed / duration))
  return t * t * (3 - 2 * t)
}

export function lampBank(count: number) {
  const lamps = Array.from({ length: count }, () => ({
    active: false,
    riseStart: 0,
    from: 0,
    until: -Infinity,
  }))
  const levels = new Float32Array(count)
  let group = 0
  function sample(
    zone: number,
    size: number,
    bright: number,
    standby: number,
    now: number,
    reduced: boolean,
    reset: boolean,
  ) {
    let pending = false
    const changed = reset || group !== size
    group = size
    for (const [i, lamp] of lamps.entries()) {
      const active = Math.floor(i / size) === Math.floor(zone / size)
      // A new group configuration or restarted path invalidates the old sensor history.
      if (changed) {
        lamp.active = active
        lamp.riseStart = -Infinity
        lamp.until = -Infinity
      } else if (active !== lamp.active) {
        lamp.active = active
        if (active) {
          // Re-entering a still lit zone must not trigger a second rise from darkness.
          lamp.from = 1 - smooth(now - lamp.until, FADE_MS)
          lamp.riseStart = now
          lamp.until = -Infinity
        } else {
          lamp.until = now + HOLD_MS
        }
      }
      let strength = 0
      if (active) {
        strength = reduced ? 1 : lamp.from + (1 - lamp.from) * smooth(now - lamp.riseStart, RISE_MS)
        pending ||= strength < 1
      } else if (now < lamp.until) {
        strength = 1
        pending = true
      } else if (!reduced) {
        strength = 1 - smooth(now - lamp.until, FADE_MS)
        pending ||= strength > 0
      }
      levels[i] = (standby + strength * (bright - standby)) / 100
    }
    return pending
  }
  return { sample, levels }
}
