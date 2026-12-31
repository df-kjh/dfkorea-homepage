<script setup lang="ts">
import { Pause, Play, RotateCcw } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Story } from './catalog'
import DimmingRoom from './DimmingRoom.vue'
import { dimmingFrame, dimmingModes, type DimmingMode } from './catalog-motion'

const props = defineProps<{ story: Story }>()
const emit = defineEmits<{ mode: [mode: DimmingMode] }>()
const layout = computed(() => {
  if (props.story.key === 'wall') return 'wall'
  return ['mold', 'p15'].includes(props.story.key) ? 'linear' : 'panel'
})
const space = ref<HTMLElement>()
const mode = ref<DimmingMode>('그룹디밍')
const position = ref(0)
const paused = ref(false)
const label = computed(() => (paused.value ? '재생' : '일시정지'))
const frame = computed(() => dimmingFrame(position.value, mode.value))
const cycle = 7900
let visible = false
let animation = 0
let lastTick = 0
let observer: IntersectionObserver | undefined
let motion: MediaQueryList | undefined

function tick(now: number) {
  if (!lastTick) lastTick = now
  // 화면에서 벗어난 동안 누적된 시간을 한 번에 반영하지 않는다.
  if (now - lastTick >= 30) {
    position.value = (position.value + Math.min(now - lastTick, 95) / cycle) % 1
    lastTick = now
  }
  animation = requestAnimationFrame(tick)
}

function sync() {
  cancelAnimationFrame(animation)
  lastTick = 0
  if (visible && !paused.value && !document.hidden) animation = requestAnimationFrame(tick)
}
function restart() {
  position.value = 0
  paused.value = false
  sync()
}
function togglePause() {
  paused.value = !paused.value
  sync()
}
function choose(next: DimmingMode) {
  mode.value = next
  // 일시정지 또는 동작 줄이기 상태라면 센서를 통과하는 한 장면에서 두 방식을 비교한다.
  position.value = paused.value ? 0.43 : 0.1
  emit('mode', next)
  sync()
}
function onMotionChange() {
  paused.value = !!motion?.matches
  if (paused.value) position.value = 0.43
  sync()
}
onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', onMotionChange)
  document.addEventListener('visibilitychange', sync)
  if (typeof IntersectionObserver !== 'undefined' && space.value) {
    observer = new IntersectionObserver(
      ([entry]) => {
        visible = !!entry?.isIntersecting && entry.intersectionRatio >= 0.25
        sync()
      },
      { threshold: 0.25 },
    )
    observer.observe(space.value)
  } else {
    visible = true
  }
  onMotionChange()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  if (animation) cancelAnimationFrame(animation)
  document.removeEventListener('visibilitychange', sync)
  motion?.removeEventListener('change', onMotionChange)
})
</script>
<template>
  <section id="dimming" class="ds-band" aria-label="디밍 방식 비교">
    <div class="ds-wrap">
      <h2>움직임에 맞춰 달라지는 빛</h2>
      <p class="ds-intro">
        그룹디밍은 조명 한 대가 움직임을 감지해도 같은 구역 전체가 밝아집니다. 개별디밍은 사람이
        지나는 자리만 밝아집니다.
      </p>
      <div class="ds-controls">
        <div class="ds-modes" role="group" aria-label="디밍 방식 비교">
          <button
            v-for="choice in dimmingModes"
            :key="choice"
            type="button"
            :aria-pressed="mode === choice"
            @click="choose(choice)"
          >
            {{ choice }}
          </button>
        </div>
        <div class="ds-actions">
          <button
            type="button"
            aria-label="처음부터 다시 보기"
            title="처음부터 다시 보기"
            @click="restart"
          >
            <RotateCcw :size="18" aria-hidden="true" />
          </button>
          <button type="button" :aria-label="label" :title="label" @click="togglePause">
            <Play v-if="paused" :size="18" aria-hidden="true" /><Pause
              v-else
              :size="18"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
      <div class="ds-space" ref="space"><DimmingRoom :frame="frame" :layout="layout" /></div>
      <div class="ds-progress"><span :style="{ transform: `scaleX(${position})` }"></span></div>
      <div class="ds-caption">
        <strong>{{ frame.phase }}</strong
        ><span>{{ frame.message }}</span>
      </div>
    </div>
  </section>
</template>
<style scoped>
.ds-band {
  background: #10141c;
  color: #f5f8fd;
  padding-block: clamp(60px, 7vw, 100px);
  word-break: keep-all;
  letter-spacing: -0.022em;
  overflow-wrap: anywhere;
}
.ds-band *,
.ds-band *::after,
.ds-band *::before {
  box-sizing: border-box;
}
.ds-wrap {
  width: min(1160px, 90%);
  margin-inline: auto;
}
.ds-band h2 {
  margin: 0;
  color: inherit;
  font-size: clamp(30px, 3.55vw, 52px);
  line-height: 1.2;
  letter-spacing: -0.04em;
  font-weight: 710;
  text-wrap: balance;
}
.ds-intro {
  margin: 18px 0 34px;
  font-size: clamp(16px, 1.43vw, 20px);
  line-height: 1.65;
  color: #bec9d8;
  max-width: 38em;
  text-wrap: pretty;
}
.ds-controls,
.ds-modes,
.ds-actions,
.ds-caption {
  display: flex;
  align-items: center;
}
.ds-controls {
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 18px;
}
.ds-modes {
  border-radius: 32px;
  background: #242c39;
  padding: 4px;
  gap: 2px;
}
.ds-controls button {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  border: 0;
  border-radius: 100px;
  min-height: 44px;
  min-width: 44px;
  cursor: pointer;
  background: transparent;
  padding: 0;
  font: inherit;
  font-size: 16px;
  font-weight: 610;
  letter-spacing: -0.02em;
  color: #d4deed;
  transition:
    background 0.18s,
    color 0.18s;
}
.ds-controls .ds-modes button {
  padding-inline: 23px;
}
.ds-controls .ds-actions {
  gap: 8px;
}
.ds-actions button {
  border: 1px solid #46505f;
}
.ds-controls button:hover {
  color: white;
  background: #364251;
}
.ds-controls button[aria-pressed='true'] {
  background: #f7f9fd;
  color: #192333;
}
.ds-controls button:focus-visible {
  outline: 3px solid #89b7ff;
  outline-offset: 3px;
}
.ds-space {
  background: #1b2532;
  overflow: hidden;
}
.ds-space .ds-room {
  display: block;
  width: 100%;
  aspect-ratio: 1200 / 558;
  height: auto;
}
.ds-progress {
  background: #364457;
  height: 2px;
}
.ds-progress span {
  display: block;
  background: #a1c5ff;
  height: 100%;
  transform-origin: left;
}
.ds-caption {
  gap: 16px;
  margin: 22px 0 10px;
  font-size: 18px;
  line-height: 1.5;
}
.ds-caption strong {
  font-weight: 660;
  color: #9dc2ff;
  flex: none;
  min-width: 5em;
}
.ds-caption span {
  font-weight: 540;
  color: #f3f7fe;
}
@media (max-width: 680px) {
  .ds-controls {
    margin-bottom: 15px;
  }
  .ds-band h2 {
    font-size: clamp(23px, 6.8vw, 30px);
  }
  .ds-intro {
    margin: 14px 0 24px;
    font-size: 16px;
  }
  .ds-controls .ds-modes button {
    padding-inline: 14px;
    font-size: 15px;
  }
  .ds-controls .ds-actions {
    gap: 6px;
  }
  .ds-space,
  .ds-progress {
    margin-inline: -5.55555%;
  }
  .ds-caption {
    font-size: 16px;
    margin: 18px 0 8px;
    align-items: baseline;
    gap: 8px;
    min-height: 3em;
  }
  .ds-caption strong {
    min-width: 0;
  }
}
@media (max-width: 360px) {
  .ds-controls .ds-modes button {
    padding-inline: 9px;
    font-size: 14px;
  }
  .ds-controls .ds-actions {
    gap: 3px;
  }
  .ds-controls {
    gap: 4px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .ds-controls button {
    transition: none;
  }
}
/* Fit the whole lighting cycle beside the explanation on shorter desktop displays. */
@media (min-width: 960px) {
  .ds-wrap {
    display: grid;
    grid-template-columns: minmax(282px, 31%) minmax(0, 1fr);
    grid-template-rows: auto auto auto auto auto 1fr;
    column-gap: 5%;
    align-items: start;
  }
  .ds-wrap h2 {
    grid-area: 1/1;
    font-size: clamp(34px, 3.6vw, 48px);
    line-height: 1.23;
  }
  .ds-wrap .ds-intro {
    grid-area: 2/1;
    margin: 20px 0 28px;
    font-size: 18px;
  }
  .ds-wrap .ds-controls {
    grid-area: 3/1;
    margin: 0;
  }
  .ds-wrap .ds-controls .ds-modes button {
    font-size: 15px;
    padding-inline: clamp(10px, 1.4vw, 20px);
  }
  .ds-wrap .ds-space {
    grid-area: 1/2/5/3;
  }
  .ds-wrap .ds-progress {
    grid-area: 5/2;
  }
  .ds-wrap .ds-caption {
    grid-area: 6/2;
    font-size: 17px;
    margin: 18px 0 0;
  }
  .ds-wrap .ds-room {
    object-fit: cover;
  }
}
@media (min-width: 960px) and (max-width: 1070px) {
  .ds-wrap .ds-controls .ds-modes button {
    padding-inline: 9px;
  }
  .ds-wrap .ds-controls .ds-actions {
    gap: 4px;
  }
}
</style>
