<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-vue-next'
import PublicAction from '@/components/common/site/PublicAction.vue'

const emit = defineEmits<{ primaryClick: []; secondaryClick: []; scrollDown: [] }>()
const hero = ref<HTMLElement>()
const background = ref<HTMLVideoElement>()
const player = ref<HTMLDialogElement>()
const film = ref<HTMLVideoElement>()
const playing = ref(false)
const failed = ref(false)
const filmError = ref(false)
const time = ref(0)
const chapters = [
  { start: 0, label: '빛의 물결' },
  { start: 7.5, label: 'LED 소자' },
  { start: 12.34, label: '공간 조명' },
]
const current = computed(() => chapters.filter(({ start }) => time.value >= start).length - 1)
let observer: IntersectionObserver | undefined
let motion: MediaQueryList | undefined
let inView = true
let wantsMotion = false

function syncPlayback() {
  const video = background.value
  if (!video || failed.value) return
  if (!wantsMotion || !inView || document.hidden || player.value?.open) {
    if (!video.paused) video.pause()
    return
  }
  // 저전력 모드 등에서 자동 재생이 거절되면 정지 화면과 수동 재생을 유지한다.
  video.muted = true
  void video.play()?.catch(() => {
    playing.value = !video.paused
  })
}
function preference() {
  wantsMotion = !motion?.matches
  syncPlayback()
}
function toggle() {
  wantsMotion = !playing.value
  syncPlayback()
}
function move(delta: number) {
  const video = background.value
  if (!video) return
  const index = (current.value + delta + chapters.length) % chapters.length
  time.value = chapters[index]!.start
  video.currentTime = time.value
}
function openFilm() {
  if (!player.value || !film.value) return
  player.value.showModal()
  syncPlayback()
  filmError.value = false
  film.value.currentTime = 0
  void film.value.play()?.catch(() => {
    filmError.value = !!film.value?.error
  })
}
function showCompany() {
  player.value?.close()
  emit('secondaryClick')
}
function finishFilm() {
  film.value?.pause()
  syncPlayback()
}
function scrollDown() {
  if (!hero.value) return
  emit('scrollDown')
  window.scrollTo({
    top:
      window.scrollY +
      hero.value.getBoundingClientRect().bottom -
      (document.querySelector('[data-site-header]')?.getBoundingClientRect().height ?? 0),
    behavior: motion?.matches ? 'auto' : 'smooth',
  })
}
onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener?.('change', preference)
  document.addEventListener('visibilitychange', syncPlayback)
  if (hero.value && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(([entry]) => {
      inView = !!entry?.isIntersecting
      syncPlayback()
    })
    observer.observe(hero.value)
  }
  preference()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  motion?.removeEventListener?.('change', preference)
  document.removeEventListener('visibilitychange', syncPlayback)
  wantsMotion = false
  if (player.value?.open) player.value.close()
  if (film.value && !film.value.paused) film.value.pause()
  syncPlayback()
})
</script>
<template>
  <section ref="hero" class="hero-shell" data-light-hero aria-label="디에프코리아 LED 조명">
    <video
      ref="background"
      class="hero-video"
      poster="/videos/light-space.jpg"
      muted
      loop
      playsinline
      preload="none"
      aria-hidden="true"
      tabindex="-1"
      @playing="playing = true"
      @pause="playing = false"
      @timeupdate="time = background?.currentTime || 0"
      @error="failed = true"
    >
      <source src="/videos/light-space-mobile.mp4" media="(max-width: 700px)" type="video/mp4" />
      <source src="/videos/light-space.mp4" type="video/mp4" />
    </video>
    <div class="hero-stage public-container">
      <div class="hero-copy">
        <p class="eyebrow">DF KOREA LIGHTING</p>
        <h1>빛으로 공간을<br />설계합니다<span>.</span></h1>
        <p class="intro">LED 조명 설계부터 제조, 스마트 제어까지</p>
        <div class="actions" data-test="hero-actions">
          <PublicAction variant="light" class="products" @click="emit('primaryClick')"
            >제품 둘러보기 <ArrowRight :size="19" aria-hidden="true"
          /></PublicAction>
          <button class="watch" type="button" @click="openFilm" aria-haspopup="dialog">
            <span><Play :size="15" fill="currentColor" stroke-width="1" aria-hidden="true" /></span
            >회사 소개 영상
          </button>
        </div>
      </div>
      <div v-if="!failed" class="reel" role="group" aria-label="배경 영상 제어">
        <button aria-label="이전 장면" @click="move(-1)"><ChevronLeft :size="20" /></button>
        <button aria-label="다음 장면" @click="move(1)"><ChevronRight :size="20" /></button>
        <span class="number" :aria-label="chapters[current]?.label">0{{ current + 1 }}</span>
        <div class="track" aria-hidden="true">
          <i :style="{ transform: 'scaleX(' + Math.min(1, time / 18) + ')' }" />
        </div>
        <span class="end">03</span>
        <button
          class="motion"
          data-motion-control
          :aria-label="playing ? '배경 영상 일시정지' : '배경 영상 재생'"
          @click="toggle"
        >
          <component
            :is="playing ? Pause : Play"
            :size="15"
            fill="currentColor"
            aria-hidden="true"
          />
        </button>
      </div>
      <button
        class="discover"
        data-test="hero-scroll-down"
        aria-label="다음 섹션으로 이동"
        @click="scrollDown"
      >
        <ArrowDown :size="19" stroke-width="1.4" />Scroll
      </button>
    </div>
    <dialog
      ref="player"
      class="film-player"
      aria-label="디에프코리아 회사 소개 영상"
      @close="finishFilm"
      @click.self="player?.close()"
    >
      <div class="film-frame">
        <div class="film-tools">
          <strong>DF KOREA</strong
          ><button aria-label="영상 닫기" @click="player?.close()"><X :size="24" /></button>
        </div>
        <video
          ref="film"
          aria-label="디에프코리아 LED 조명 소개"
          src="/videos/dfk-brand-film.mp4"
          preload="none"
          controls
          playsinline
          @error="filmError = true"
        ></video>
        <div class="film-links">
          <span v-if="filmError" role="alert">영상을 불러오지 못했습니다.</span
          ><button @click="showCompany">회사소개 <ArrowRight :size="18" /></button>
        </div>
      </div>
    </dialog>
  </section>
</template>
<style scoped>
.hero-shell {
  position: relative;
  isolation: isolate;
  background: #070e1b url('/videos/light-space.jpg') center / cover;
  color: #fff;
  overflow: clip;
}
.hero-video,
.hero-shell::before {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: -2;
  pointer-events: none;
}
.hero-shell::before {
  content: '';
  z-index: -1;
  background:
    linear-gradient(90deg, rgba(3, 9, 19, 0.62), rgba(3, 9, 19, 0.36) 38%, transparent 70%),
    linear-gradient(180deg, #0309195c, transparent 28%, transparent 66%, #03091673);
}
.hero-stage {
  min-height: max(640px, 100svh);
  position: relative;
  display: flex;
  align-items: center;
  padding-block: 124px 102px;
}
.hero-shell button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  line-height: 1.3;
}
.hero-copy {
  padding-bottom: 1.4vh;
}
.eyebrow {
  display: flex;
  align-items: center;
  gap: 16px;
  font-weight: 570;
  letter-spacing: 0.21em;
  font-size: 13px;
  line-height: 1.2;
}
.eyebrow::before {
  content: '';
  display: block;
  width: 42px;
  height: 2px;
  background: #9cdcff;
  box-shadow: 0 0 12px 2px #3385ff98;
}
h1 {
  margin: 28px 0 0;
  font-size: clamp(62px, 6vw, 106px);
  font-weight: 665;
  line-height: 1.13;
  letter-spacing: -0.064em;
  color: inherit;
  word-break: keep-all;
}
h1 span {
  color: #639cff;
}
.intro {
  margin: 24px 0 0;
  font-size: clamp(18px, 1.45vw, 24px);
  font-weight: 430;
  color: #ffffffe0;
  letter-spacing: -0.027em;
}
.actions {
  display: flex;
  align-items: center;
  gap: 32px;
  margin-top: 42px;
}
.hero-shell .products {
  border-radius: 40px;
  padding: 16px 24px;
  gap: 20px;
  font-weight: 650;
}
.watch {
  font-size: 16px;
  gap: 12px;
  font-weight: 580;
  letter-spacing: -0.02em;
}
.watch span {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid #ffffff90;
  transition: 0.25s;
}
.watch svg {
  margin-left: 2px;
}
.watch:hover span {
  background: white;
  color: var(--df-ink);
}
.reel,
.discover {
  position: absolute;
  bottom: clamp(29px, 5.3vh, 64px);
  display: flex;
  align-items: center;
  gap: 6px;
  height: 44px;
}
.reel {
  left: var(--df-gutter);
  font-size: 14px;
  font-weight: 570;
  font-variant-numeric: tabular-nums;
}
.reel button {
  width: 38px;
  height: 42px;
  transition: background 0.2s;
  border-radius: 40px;
}
.reel button:hover {
  background: #fff2;
}
.number {
  margin-left: 18px;
}
.track {
  width: clamp(84px, 10vw, 165px);
  height: 2px;
  background: #ffffff4d;
  margin-inline: 10px;
}
.track i {
  display: block;
  background: white;
  height: 100%;
  transform-origin: left;
  transition: transform 0.2s linear;
}
.end {
  opacity: 0.65;
}
.motion {
  margin-left: 5px;
}
.discover {
  left: 50%;
  transform: translateX(-50%);
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-weight: 500;
}
.discover svg {
  transition: transform 0.2s;
}
.discover:hover svg {
  transform: translateY(4px);
}
.film-player {
  position: fixed;
  inset: 0;
  max-width: none;
  max-height: none;
  width: 100%;
  height: 100dvh;
  border: 0;
  padding: 0;
  background: #030713ee;
  color: white;
  overflow: auto;
  margin: 0;
}
.film-player[open] {
  display: grid;
  place-items: center;
}
.film-player::backdrop {
  background: #060a15b3;
  backdrop-filter: blur(10px);
}
.film-frame {
  width: min(92vw, 1440px, calc((100dvh - 120px) * 16 / 9));
}
.film-tools,
.film-links {
  display: flex;
  align-items: center;
  min-height: 54px;
  gap: 14px;
  justify-content: space-between;
  font-size: 15px;
}
.film-tools button {
  width: 44px;
  height: 44px;
}
.film-links button {
  margin-left: auto;
  gap: 10px;
  min-height: 44px;
}
.film-player video {
  width: 100%;
  aspect-ratio: 16/9;
  background: #000;
  display: block;
}
:global(body:has(.film-player[open])) {
  overflow: hidden;
}
@media (max-width: 900px) {
  .hero-shell .discover {
    display: none;
  }
  .hero-shell .products {
    padding: 15px 20px;
  }
  .hero-video {
    object-position: 61% center;
  }
}
@media (max-width: 700px) {
  .hero-shell {
    background-position: 79% center;
  }
  .hero-shell::before {
    background:
      linear-gradient(180deg, #03091a70 0%, transparent 26%, #050c1d6b 46%, #050b18ed 92%),
      linear-gradient(90deg, #01091959, transparent);
  }
  .hero-stage {
    min-height: max(600px, 100svh);
    padding-block: 140px 140px;
    align-items: flex-end;
  }
  .hero-copy {
    padding: 0;
  }
  .hero-video {
    object-position: 52% center;
  }
  .eyebrow {
    font-size: 11px;
    gap: 12px;
  }
  .eyebrow::before {
    width: 26px;
  }
  h1 {
    margin-top: 18px;
    font-size: clamp(42px, 12.35vw, 72px);
    line-height: 1.15;
  }
  .intro {
    margin-top: 14px;
    font-size: clamp(14px, 4.1vw, 18px);
  }
  .actions {
    margin-top: 26px;
    gap: 20px;
  }
  .hero-shell .products,
  .watch {
    font-size: 14px;
    gap: 9px;
  }
  .hero-shell .products {
    padding: 13px 16px;
  }
  .watch span {
    width: 32px;
    height: 32px;
  }
  .reel {
    bottom: 24px;
    gap: 2px;
    font-size: 12px;
  }
  .track {
    width: 60px;
    margin-inline: 6px;
  }
  .number {
    margin-left: 6px;
  }
  .reel button {
    width: 32px;
  }
}
@media (max-width: 420px) {
  .reel button:not(.motion) {
    display: none;
  }
  .number {
    margin-left: 0;
  }
}
@media (max-width: 365px) {
  .hero-shell .products {
    padding: 10px 12px;
  }
  .actions {
    gap: 12px;
  }
  .watch {
    gap: 6px;
  }
  .watch span {
    width: 27px;
    height: 27px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .track i,
  .watch span,
  .discover svg {
    transition: none;
  }
}
</style>
