<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Building,
  Building2,
  Car,
  ChevronDown,
  Pause,
  Play,
  RotateCcw,
  Sun,
  SunDim,
} from 'lucide-vue-next'

const rooms = {
  parking: { label: '지하주차장', icon: Car },
  building: { label: '빌딩', icon: Building2 },
  apartment: { label: '아파트', icon: Building },
}
type Space = keyof typeof rooms
const props = defineProps<{ space: Space }>()
const emit = defineEmits<{
  change: [
    settings: { mode: '그룹디밍' | '개별디밍'; group: number; standby: number; bright: number },
  ]
  room: [space: Space]
}>()
const modes = ['그룹디밍', '동시 비교', '개별디밍'] as const
const fields = [
  { key: 'standby', label: '대기 밝기', icon: SunDim, min: 0, max: 50 },
  { key: 'bright', label: '감지 밝기', icon: Sun, min: 55, max: 100 },
] as const
const mode = ref<(typeof modes)[number]>('동시 비교')
const compare = computed(() => mode.value === '동시 비교')
const size = ref(3)
const brightness = ref({ standby: 20, bright: 100 })
const settings = computed(() => ({
  mode: mode.value === '개별디밍' ? ('개별디밍' as const) : ('그룹디밍' as const),
  group: mode.value === '개별디밍' ? 1 : size.value,
  ...brightness.value,
}))
const subject = computed(() => (props.space === 'parking' ? '차량' : '사람'))
const stage = ref<HTMLCanvasElement>()
const position = ref(0.08)
const playing = ref(false)
const playLabel = computed(() =>
  playing.value ? '일시정지' : position.value === 1 ? '다시 재생' : '이동 재생',
)
const status = ref<'loading' | 'ready' | 'error'>('loading')
const motion = ref(false)
let renderer: ReturnType<typeof import('./lighting.js').sceneRenderer> | undefined
let visible = false,
  disposed = false,
  resetPath = true,
  dirty = true
let raf = 0,
  last = 0,
  transition = 0
let media: MediaQueryList, observer: IntersectionObserver, resize: ResizeObserver
function schedule() {
  if (!raf && renderer && !disposed && !document.hidden && (visible || status.value === 'loading'))
    raf = requestAnimationFrame(tick)
}
function paint() {
  dirty = true
  schedule()
}
function fail() {
  if (disposed) return
  status.value = 'error'
  playing.value = false
  renderer?.dispose()
  renderer = undefined
}
function tick(now: number) {
  raf = 0
  if (!renderer || disposed || document.hidden) return
  try {
    const dt = last ? Math.min((now - last) / 1000, 0.07) : 0
    last = now
    if (status.value === 'ready' && playing.value) {
      if (transition) {
        const previous = transition
        transition += dt
        if (previous < 0.36 && transition >= 0.36) {
          position.value = 0
          resetPath = true
        }
        if (stage.value)
          stage.value.style.opacity = String(Math.min(1, Math.abs(transition - 0.36) / 0.36))
        if (transition >= 0.72) transition = 0
      } else {
        position.value = Math.min(1, position.value + dt / (props.space === 'parking' ? 10 : 15))
        if (position.value === 1) {
          if (motion.value) playing.value = false
          else transition = 0.001
        }
      }
      dirty = true
    }
    if (dirty) {
      dirty = renderer.draw(
        { ...settings.value, position: position.value },
        performance.now(),
        motion.value,
        resetPath,
      )
      resetPath = false
    }
    if (status.value === 'loading' && renderer.ready()) {
      status.value = 'ready'
      last = 0
    }
    if (playing.value || dirty || status.value === 'loading') schedule()
  } catch {
    fail()
  }
}
function endTransition() {
  transition = last = 0
  if (stage.value) stage.value.style.opacity = '1'
}
function seek(value: number) {
  playing.value = false
  endTransition()
  position.value = Math.min(1, Math.max(0, value))
  paint()
}
function restart() {
  seek(0)
  resetPath = true
  playing.value = true
}
function toggle() {
  if (!playing.value && position.value === 1) return restart()
  endTransition()
  playing.value = !playing.value
  paint()
}
function reset() {
  seek(0.08)
  resetPath = true
  mode.value = '동시 비교'
  size.value = 3
  brightness.value = { standby: 20, bright: 100 }
}
let drag: { id: number; x: number; y: number; start: number; moved: boolean } | undefined
function startDrag(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0 || status.value !== 'ready') return
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: position.value, moved: false }
  stage.value?.setPointerCapture(e.pointerId)
  if (e.pointerType === 'mouse') seek(position.value)
}
function scrub(e: PointerEvent, up = false) {
  if (!drag || e.pointerId !== drag.id || !stage.value) return
  const dx = e.clientX - drag.x
  if (!up && !drag.moved && (Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(e.clientY - drag.y)))
    return
  const bounds = stage.value.getBoundingClientRect()
  // Tap to jump, drag relative to the starting position, allow vertical page swipes.
  if (!up) drag.moved = true
  seek(drag.moved ? drag.start + dx / bounds.width : (e.clientX - bounds.left) / bounds.width)
  if (up) drag = undefined
}
function resizeScene() {
  renderer?.resize()
  paint()
}
function resume() {
  last = 0
  paint()
}
function syncMotion() {
  motion.value = media.matches
  if (motion.value) seek(position.value)
}
watch(
  settings,
  (value) => {
    emit('change', value)
    paint()
  },
  { flush: 'post' },
)
watch(compare, resizeScene, { flush: 'post' })
onMounted(() => {
  emit('change', settings.value)
  media = matchMedia('(prefers-reduced-motion: reduce)')
  syncMotion()
  playing.value = !motion.value
  media.addEventListener('change', syncMotion)
  document.addEventListener('visibilitychange', resume)
  observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    if (visible) resume()
  })
  resize = new ResizeObserver(resizeScene)
  observer.observe(stage.value!)
  resize.observe(stage.value!)
  // Give the browser a paint before building WebGL geometry even on a warm module cache.
  raf = requestAnimationFrame(() => {
    raf = requestAnimationFrame(async () => {
      raf = 0
      try {
        const { sceneRenderer } = await import('./lighting.js')
        if (disposed || !stage.value) return
        renderer = sceneRenderer(stage.value, props.space, fail)
        resizeScene()
      } catch {
        fail()
      }
    })
  })
})
onBeforeUnmount(() => {
  disposed = true
  cancelAnimationFrame(raf)
  observer?.disconnect()
  resize?.disconnect()
  media?.removeEventListener('change', syncMotion)
  document.removeEventListener('visibilitychange', resume)
  renderer?.dispose()
})
</script>
<template>
  <section id="demo" aria-label="디밍 체험" :data-compare="String(compare)" :data-place="space">
    <div class="wrap">
      <div class="dm-head">
        <div>
          <div class="dm-title">
            <h2 class="section-title">디밍 체험</h2>
            <label class="dm-select">
              <component :is="rooms[space].icon" aria-hidden="true" />
              <select
                data-room
                aria-label="설치 공간 변경"
                :value="space"
                @change="emit('room', ($event.target as HTMLSelectElement).value as Space)"
              >
                <option v-for="(room, key) in rooms" :key="key" :value="key">
                  {{ room.label }}
                </option>
              </select>
              <ChevronDown aria-hidden="true" />
            </label>
          </div>
          <p class="lead">화면을 좌우로 밀어 밝아지는 구간을 비교하세요.</p>
        </div>
        <div class="dm-switch" role="group" aria-label="디밍 방식">
          <button
            v-for="item in modes"
            :key="item"
            type="button"
            :data-both="item === '동시 비교' ? '' : undefined"
            :aria-pressed="mode === item"
            @click="mode = item"
          >
            {{ item }}
          </button>
        </div>
      </div>
      <div class="dm-view">
        <div class="dm-photo">
          <canvas
            ref="stage"
            data-stage
            role="img"
            :aria-label="rooms[space].label + '의 ' + subject + ' 이동과 조명 밝기 시뮬레이션'"
            :aria-busy="status === 'loading'"
            @pointerdown="startDrag"
            @pointermove="scrub($event)"
            @pointerup="scrub($event, true)"
            @pointercancel="drag = undefined"
            @lostpointercapture="drag = undefined"
          ></canvas>
          <div v-if="status === 'loading'" class="dm-loader" role="status">
            <span class="dm-spinner" aria-hidden="true"></span
            ><span>3D 공간을 불러오고 있습니다</span>
          </div>
          <div v-else-if="status === 'error'" class="dm-error" role="alert">
            3D 화면을 열 수 없습니다. WebGL 2를 지원하는 브라우저에서 새로고침해 주세요.
          </div>
          <div v-else-if="compare" class="dm-labels" aria-hidden="true">
            <span
              >그룹디밍 · <b>{{ size }}개</b></span
            ><span>개별디밍 · 1개</span>
          </div>
        </div>
        <div class="dm-controls">
          <button
            type="button"
            data-play
            :disabled="status !== 'ready'"
            :title="playLabel"
            :aria-label="playLabel"
            @click="toggle"
          >
            <component :is="playing ? Pause : Play" fill="currentColor" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-replay
            :disabled="status !== 'ready'"
            aria-label="처음부터 재생"
            title="처음부터 재생"
            @click="restart"
          >
            <RotateCcw aria-hidden="true" />
          </button>
          <div class="dm-rail">
            <div aria-hidden="true"><i v-for="n in 6" :key="n"></i></div>
            <input
              type="range"
              data-position
              min="0"
              max="1000"
              step="1"
              :disabled="status !== 'ready'"
              :aria-label="subject + ' 위치'"
              :aria-valuetext="Math.round(position * 100) + '%'"
              :value="Math.round(position * 1000)"
              @input="seek(($event.target as HTMLInputElement).valueAsNumber / 1000)"
            />
          </div>
          <span class="dm-direction">{{ subject }} 위치</span>
        </div>
      </div>
      <div class="dm-editor">
        <div class="dm-group">
          <span>함께 켜지는 조명</span>
          <div v-if="mode !== '개별디밍'" role="group" aria-label="그룹당 조명 수">
            <button
              v-for="n in [2, 3, 6]"
              :key="n"
              type="button"
              :data-size="n"
              :aria-pressed="size === n"
              @click="size = n"
            >
              {{ n }}개
            </button>
          </div>
          <p v-else>감지한 조명 1개만 밝아집니다.</p>
        </div>
        <label v-for="field in fields" :key="field.key" class="dm-level">
          <span
            ><component :is="field.icon" aria-hidden="true" />{{ field.label
            }}<output>{{ brightness[field.key] }}%</output></span
          >
          <input
            v-model.number="brightness[field.key]"
            type="range"
            :aria-label="field.label"
            :aria-valuetext="brightness[field.key] + '%'"
            :data-standby="field.key === 'standby' ? '' : undefined"
            :data-bright="field.key === 'bright' ? '' : undefined"
            :min="field.min"
            :max="field.max"
            step="5"
            :style="{
              '--fill': (100 * (brightness[field.key] - field.min)) / (field.max - field.min) + '%',
            }"
          />
        </label>
        <button type="button" data-reset @click="reset">
          <RotateCcw aria-hidden="true" />초기화
        </button>
      </div>
    </div>
  </section>
</template>
<style scoped src="./dimming.css"></style>
