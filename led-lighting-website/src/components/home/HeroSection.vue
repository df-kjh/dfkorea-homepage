<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-vue-next'
import { useLightJourney } from './useLightJourney'
import PublicAction from '@/components/common/site/PublicAction.vue'

const emit = defineEmits<{ primaryClick: []; secondaryClick: []; scrollDown: [] }>()
const background = ref<HTMLVideoElement>()
const { journey, viewport, camera, ready, enabled, controlsHidden, style, seek, destination } =
  useLightJourney(background)
const player = ref<HTMLDialogElement>()
const film = ref<HTMLVideoElement>()
const playing = ref(false)
const failed = ref(false)
const filmError = ref(false)
const time = ref(0)
const cameraSources = {
  desktop: '/videos/journey.mp4',
  mobile: '/videos/journey-mobile.mp4',
}
// The chapter counter changes at the midpoint of each dissolve. For manual
// navigation, land on a clean frame, including when playback is paused.
const chapters = [
  { start: 0, seekTo: 0, label: '빛의 물결' },
  { start: 7.5, seekTo: 7.85, label: 'LED 소자' },
  { start: 12, seekTo: 12.35, label: '몰드바' },
  { start: 17, seekTo: 17, label: '주차장등' },
  { start: 23, seekTo: 23.55, label: '공간 조명' },
]
const current = computed(() => chapters.filter(({ start }) => time.value >= start).length - 1)
let observer: IntersectionObserver | undefined
let motion: MediaQueryList | undefined
let inView = true
let wantsMotion = false

function syncPlayback() {
  const video = background.value
  if (!video || failed.value) return
  if (!wantsMotion || controlsHidden.value || !inView || document.hidden || player.value?.open) {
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
  time.value = chapters[index]!.seekTo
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
  if (!journey.value) return
  emit('scrollDown')
  window.scrollTo({
    top: destination(),
    behavior: motion?.matches ? 'auto' : 'smooth',
  })
}
watch(controlsHidden, syncPlayback)
onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener?.('change', preference)
  document.addEventListener('visibilitychange', syncPlayback)
  if (background.value && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(([entry]) => {
      inView = !!entry?.isIntersecting
      syncPlayback()
    })
    observer.observe(background.value)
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
  <div ref="journey" data-light-journey class="light-journey">
    <div ref="viewport" class="hero-viewport" :style="style">
      <section
        class="hero-shell"
        :class="{ illuminated: time >= 11.5 && time < 23.5 }"
        data-light-hero
        aria-label="디에프코리아 LED 조명"
      >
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
          <source
            src="/videos/light-space-mobile.mp4"
            media="(max-width: 700px)"
            type="video/mp4"
          />
          <source src="/videos/light-space.mp4" type="video/mp4" />
        </video>
        <div class="hero-stage public-container">
          <div class="hero-copy">
            <p class="eyebrow">DF KOREA LIGHTING</p>
            <h1>빛으로 공간을<br />설계합니다<span>.</span></h1>
            <p class="intro">LED 조명 설계부터 제조, 스마트 제어까지</p>
            <div class="actions" :inert="controlsHidden" data-test="hero-actions">
              <PublicAction variant="light" class="products" @click="emit('primaryClick')"
                >제품 둘러보기 <ArrowRight :size="19" aria-hidden="true"
              /></PublicAction>
              <button class="watch" type="button" @click="openFilm" aria-haspopup="dialog">
                <span
                  ><Play :size="15" fill="currentColor" stroke-width="1" aria-hidden="true" /></span
                >회사 소개 영상
              </button>
            </div>
          </div>
          <div
            v-if="!failed"
            class="reel"
            :inert="controlsHidden"
            role="group"
            aria-label="배경 영상 제어"
          >
            <button aria-label="이전 장면" @click="move(-1)"><ChevronLeft :size="20" /></button>
            <button aria-label="다음 장면" @click="move(1)"><ChevronRight :size="20" /></button>
            <span class="number" :aria-label="chapters[current]?.label">0{{ current + 1 }}</span>
            <div class="track" aria-hidden="true">
              <i :style="{ transform: 'scaleX(' + Math.min(1, time / 27) + ')' }" />
            </div>
            <span class="end">0{{ chapters.length }}</span>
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
            :inert="controlsHidden"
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
      <div class="journey-lens" aria-hidden="true">
        <video
          v-if="enabled"
          ref="camera"
          class="journey-video"
          :class="{ ready }"
          preload="auto"
          playsinline
          muted
          tabindex="-1"
          @loadedmetadata="seek"
          @loadeddata="seek"
          @seeked="seek"
          @error="ready = false"
        >
          <source :src="cameraSources.mobile" media="(max-width: 700px)" type="video/mp4" />
          <source :src="cameraSources.desktop" type="video/mp4" />
        </video>
      </div>
      <section class="journey-caption journey-moldbar">
        <div class="public-container">
          <h2 class="eyebrow">LED 몰드바</h2>
          <p>점에서 선으로<span>.</span></p>
        </div>
      </section>
      <section class="journey-caption journey-parking">
        <div class="public-container">
          <h2 class="eyebrow">LED 주차장등</h2>
          <p>선에서 공간으로<span>.</span></p>
        </div>
      </section>
      <div class="journey-facts"><slot /></div>
    </div>
  </div>
</template>
<style scoped>
.light-journey {
  --moldbar-photo: url('/videos/journey-moldbar.jpg');
  --parking-photo: url('/videos/journey-parking.jpg');
  background: #070e1b;
  color: white;
}
.hero-viewport {
  position: relative;
  overflow: clip;
}
.journey-lens {
  display: none;
}
.journey-caption {
  display: flex;
  align-items: flex-end;
  min-height: 60svh;
  padding-block: max(60px, 11svh);
  background:
    linear-gradient(transparent 30%, #030916c9),
    var(--photo) center / cover;
}
.journey-moldbar {
  --photo: var(--moldbar-photo);
  --visibility: var(--moldbar);
}
.journey-parking {
  --photo: var(--parking-photo);
  --visibility: var(--parking);
}
.journey-caption .eyebrow {
  letter-spacing: 0.1em;
  font-size: clamp(14px, 1.2vw, 18px);
}
.journey-caption p {
  margin: 18px 0 0;
  font-size: clamp(32px, 6.5vw, 98px);
  line-height: 1.15;
  letter-spacing: -0.065em;
  font-weight: 600;
}
.journey-caption span {
  color: #89baff;
}
.journey-facts {
  position: relative;
  padding-block: clamp(80px, 10svh, 140px);
  background: #070e1b;
}
/* Reserve the travel distance in CSS, including during SSR. Without scripting,
   or when a fixed scene could crop the controls, keep the two stills in flow. */
@media (prefers-reduced-motion: no-preference) and (scripting: enabled) and (min-height: 640px) {
  .light-journey::after {
    content: '';
    display: block;
    height: 300svh;
  }
  .hero-viewport {
    position: sticky;
    top: 0;
  }
  .hero-shell {
    min-height: 100dvh;
  }
  .hero-video {
    transform: scale(var(--push, 1));
    transform-origin: 64% 48%;
  }
  .hero-stage {
    opacity: var(--intro, 1);
    transform: translateY(calc(var(--departure, 0) * -8svh))
      scale(calc(1 + var(--departure, 0) * 0.06));
  }
  .journey-lens,
  .journey-caption,
  .journey-facts {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .journey-lens {
    display: block;
    opacity: var(--travel, 0);
    background: #070e1b var(--moldbar-photo) center / cover;
  }
  .journey-lens::before,
  .journey-lens::after,
  .journey-video {
    position: absolute;
    content: '';
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .journey-lens::before {
    opacity: var(--reveal, 0);
    background: var(--parking-photo) center / cover;
  }
  .journey-video {
    object-fit: cover;
    opacity: 0;
    transition: opacity 0.2s;
  }
  .journey-video.ready {
    opacity: 1;
  }
  .journey-lens::after {
    background:
      linear-gradient(#020a19cc, #020a1977 10%, transparent 24%, transparent 54%, #03091699),
      linear-gradient(35deg, #0309168c, transparent 45%);
  }
  .journey-caption {
    opacity: var(--visibility, 0);
    background: none;
    padding-bottom: clamp(100px, 16svh, 220px);
    transform: translateY(calc((1 - var(--visibility, 0)) * 5svh));
  }
  .journey-facts {
    display: grid;
    align-items: end;
    background: linear-gradient(transparent 30%, #030916ae 70%, #070e1b);
    opacity: var(--facts, 0);
    padding-bottom: max(calc(155px + env(safe-area-inset-bottom, 0px)), 18svh);
  }
  .journey-facts > :deep(*) {
    transform: translateY(calc((1 - var(--facts, 0)) * 9svh));
  }
}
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
/* The linear luminaire crosses the title and the white logo during the loop. */
.hero-shell::after {
  content: '';
  position: absolute;
  pointer-events: none;
  z-index: -1;
  inset: 0;
  background:
    linear-gradient(#020a19a8, transparent 20%),
    linear-gradient(90deg, #020a1977, #020a194d 38%, transparent 65%);
  opacity: 0;
  transition: opacity 0.45s;
}
.hero-shell.illuminated::after {
  opacity: 1;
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
@media (min-height: 640px) and (max-height: 740px) {
  .hero-stage {
    padding-block: 90px 114px;
  }
  h1 {
    font-size: min(11.5vw, 10svh);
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
  .hero-shell::after,
  .track i,
  .watch span,
  .discover svg {
    transition: none;
  }
}
</style>
