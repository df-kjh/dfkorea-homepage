<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Story } from './catalog'
import CatalogHeroPhoto from './CatalogHeroPhoto.vue'
import { clamp, fade, journeyFrame } from './catalog-motion'

defineProps<{ story: Story }>()

const section = ref<HTMLElement>()
const scene = ref<HTMLElement>()
const progress = ref(0)
const opening = ref(0)
const frame = computed(() => journeyFrame(progress.value))
let motion: MediaQueryList | undefined
let resize: ResizeObserver | undefined
let pending = 0

function update() {
  pending = 0
  if (!section.value || !scene.value || motion?.matches) return
  const bounds = section.value.getBoundingClientRect()
  // 상단 메뉴 및 제품 안내 바의 실제 높이는 뷰포트 너비에 따라 달라진다.
  const offset = parseFloat(getComputedStyle(scene.value).top) || 0
  const distance = Math.max(1, bounds.height - scene.value.offsetHeight)
  progress.value = clamp((offset - bounds.top) / distance)
  opening.value = fade(window.innerHeight - bounds.top, 0, Math.max(1, window.innerHeight - offset))
}
function schedule() {
  if (!pending && !motion?.matches) pending = requestAnimationFrame(update)
}
onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', schedule)
  window.addEventListener('resize', schedule)
  window.addEventListener('scroll', schedule, { passive: true })
  if (typeof ResizeObserver !== 'undefined' && section.value) {
    resize = new ResizeObserver(schedule)
    resize.observe(section.value)
  }
  update()
})
onBeforeUnmount(() => {
  if (pending) cancelAnimationFrame(pending)
  resize?.disconnect()
  motion?.removeEventListener('change', schedule)
  window.removeEventListener('resize', schedule)
  window.removeEventListener('scroll', schedule)
})
</script>
<template>
  <section id="space" ref="section" aria-label="설치 공간" :data-key="story.key">
    <div ref="scene" class="scene" :style="{ '--open': opening, '--progress': progress }">
      <figure
        v-for="([src, title, body, credit, aim, composition], index) in story.shots"
        :key="src"
        class="shot"
        :class="[
          composition,
          { studio: credit === '제품 실사', cutout: credit === 'AI 제품 연출' },
        ]"
        :style="[{ '--aim': aim }, frame.frames[index]]"
      >
        <div class="visual" aria-hidden="true">
          <picture>
            <source
              v-if="!index && (story.key === 'edge' || story.key === 'p18')"
              media="(max-aspect-ratio: 9/10)"
              :srcset="'/images/catalog/field/' + story.key + '-portrait.webp'" />
            <img
              class="spacePhoto"
              :src="src"
              alt=""
              decoding="async"
              :loading="index ? 'lazy' : 'eager'"
          /></picture>
          <CatalogHeroPhoto v-if="composition === 'product'" :story class="display" />
        </div>
        <figcaption class="sceneText">
          <h2>{{ title }}</h2>
          <p>{{ body }}</p>
          <small>{{ credit }}</small>
        </figcaption>
      </figure>
      <div class="sequence" aria-hidden="true">
        <b>0{{ frame.index + 1 }}</b
        ><i></i><span>03</span>
      </div>
    </div>
  </section>
</template>
<style scoped>
#space {
  position: relative;
  height: 330svh;
  background: #e3e9f2;
  word-break: keep-all;
  overflow-wrap: anywhere;
  letter-spacing: -0.022em;
}
.scene {
  position: sticky;
  top: var(--catalog-offset);
  height: calc(100svh - var(--catalog-offset));
  isolation: isolate;
  overflow: hidden;
  background: #19273a;
  color: white;
  clip-path: inset(0 calc((1 - var(--open, 1)) * 5%) 0 round calc((1 - var(--open, 1)) * 24px));
}
.shot,
.visual,
.spacePhoto,
.visual:after {
  position: absolute;
  inset: 0;
  margin: 0;
  width: 100%;
  height: 100%;
}
.shot {
  opacity: var(--mix, 1);
  overflow: hidden;
}
.visual {
  transform: scale(var(--push, 1));
  transform-origin: 50% 35%;
}
.spacePhoto {
  object-fit: cover;
  object-position: var(--aim);
  max-width: none;
}
.visual:after {
  content: '';
  background: linear-gradient(0deg, #060e1cef, #08132496 27%, transparent 66%);
}
/* 상담실은 화면 아래쪽에 놓인 의자와 테이블도 사진에 담는다. */
[data-key='p25'] .shot:first-child .visual:after,
[data-key='p01'] .shot:nth-child(3) .visual:after {
  background:
    linear-gradient(35deg, #071222fa 0%, #071222b0 23%, transparent 53%),
    linear-gradient(transparent 73%, #071222d6);
}
.sceneText,
.sequence {
  width: min(1160px, 90%);
  margin-inline: auto;
}
.sceneText {
  position: absolute;
  bottom: clamp(82px, 11svh, 138px);
  left: 0;
  right: 0;
  opacity: var(--type, 1);
  transform: translateY(var(--drift, 0));
  text-shadow: 0 2px 24px #030a1466;
}
.sceneText h2 {
  max-width: 18em;
  font-size: clamp(36px, 4.1vw, 60px);
  margin: 0;
  font-weight: 720;
  line-height: 1.18;
  letter-spacing: -0.04em;
  text-wrap: balance;
  color: white;
}
.sceneText p {
  font-size: clamp(19px, 1.6vw, 24px);
  max-width: 30em;
  margin: 16px 0 0;
  color: #f7f9fc;
  line-height: 1.6;
  text-wrap: pretty;
}
.sceneText small {
  position: absolute;
  top: calc(100% + 34px);
  right: 145px;
  color: #e1e7ef;
  font-size: 13px;
}
.sequence {
  display: flex;
  align-items: center;
  position: absolute;
  inset: auto 0 calc(clamp(82px, 11svh, 138px) - 54px);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
  gap: 13px;
  color: #e1e7ef;
}
.sequence i {
  height: 2px;
  width: clamp(74px, 10vw, 165px);
  background: #ffffff52;
}
.sequence i:before {
  content: '';
  display: block;
  height: 100%;
  background: white;
  transform-origin: left;
  transform: scaleX(calc(0.08 + 0.92 * var(--progress, 0)));
}
/* 제품 정면은 대표 사진의 마스크와 배율을 공유한다. 현장 연출에는 겹쳐 그리지 않는다. */
.display {
  position: absolute;
  inset: 0 5% auto;
  width: 90%;
  height: 68%;
}
.product .spacePhoto {
  filter: brightness(0.84);
}
/* 원본에 방향 메타데이터가 없는 세로 현장 사진이다. 안내 문구와 화살표를
   원본대로 유지하고, 가로 화면에는 표지와 노면이 한 프레임 안에 들어오게 배치한다. */
.rotate .visual {
  container-type: size;
  background: #182132;
}
.rotate .spacePhoto {
  width: 100cqh;
  height: min(100cqw, 102cqh);
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%) rotate(90deg);
}
@media (min-aspect-ratio: 1/1) {
  .rotate .spacePhoto {
    left: 69%;
    height: 62cqw;
    object-position: 46% 50%;
    mask-image: linear-gradient(0deg, transparent 0%, black 32%);
  }
  .rotate .visual:after {
    background: linear-gradient(40deg, #0b1527 8%, #101a2a88 36%, transparent 59%);
  }
  .rotate .sceneText :is(h2, p) {
    max-width: 40%;
  }
}
.studio .visual,
.cutout .visual {
  background: radial-gradient(ellipse at 50% 40%, #f9f9fa, #d2d6df);
}
.cutout .visual {
  container-type: size;
}
.cutout .spacePhoto {
  width: 90%;
  height: 70%;
  left: 5%;
  object-fit: contain;
  filter: drop-shadow(0 12px 12px #34486633);
}
/* 끝단 사진은 오른쪽으로 본체가 계속 이어져, 화면 안에 사진 끝이 보일 때만 경계를 흐린다. */
.cutout:nth-child(3) .spacePhoto {
  width: min(100%, 118cqh);
  height: auto;
  left: 50%;
  top: 37%;
  transform: translate(-50%, -50%);
  mask-image: linear-gradient(90deg, #000 78%, transparent);
}
.cutout .visual:after {
  background: linear-gradient(0deg, #081120fa, #101832d9 24%, transparent 48%);
}
.studio .spacePhoto {
  inset: auto 0 14% 0;
  object-fit: contain;
  object-position: 50% 50%;
  mix-blend-mode: multiply;
  mask-image:
    linear-gradient(90deg, transparent, #000 5% 95%, transparent),
    linear-gradient(0deg, transparent, #000 8% 92%, transparent);
  mask-composite: intersect;
  filter: brightness(1.085);
}
.studio .visual:after {
  background: linear-gradient(0deg, #081120fc 0%, #101832d4 21%, transparent 46%);
}
@media (min-aspect-ratio: 4/3) {
  .studio .spacePhoto {
    width: 105%;
    left: -2.5%;
    height: auto;
    top: 39%;
    transform: translateY(-50%);
  }
  [data-key='p04'] .studio .spacePhoto {
    height: 84%;
    width: auto;
    left: 50%;
    transform: translate(-50%, -50%);
  }
}
@media (max-width: 680px) {
  #space {
    height: 304svh;
  }
  /* 견적 배지와 맨 위로 버튼이 고정되어 있어 설명과 출처를 한 줄 위로 올린다. */
  .sceneText {
    bottom: calc(178px + env(safe-area-inset-bottom));
  }
  .sceneText small {
    top: calc(100% + 17px);
    right: 0;
  }
  .sequence {
    bottom: calc(142px + env(safe-area-inset-bottom));
  }
  .sceneText h2 {
    font-size: clamp(27px, 7.7vw, 36px);
  }
  .sceneText p {
    font-size: 17px;
    margin-top: 13px;
  }
  .sceneText small {
    font-size: 12px;
  }
  .visual:after {
    background: linear-gradient(0deg, #050e1cf5, #091525a1 31%, transparent 69%);
  }
  .studio .visual:after {
    background: linear-gradient(0deg, #08111ff5 4%, #091120d9 30%, transparent 61%);
  }
  .studio .spacePhoto {
    width: 100%;
    height: auto;
    top: 30%;
    left: 0;
    transform: translateY(-50%);
    mask-image: linear-gradient(0deg, transparent, #000 10% 90%, transparent);
  }
  .display {
    height: 52%;
  }
  .cutout .spacePhoto {
    height: 52%;
  }
  .cutout:nth-child(3) .spacePhoto {
    top: 26%;
    width: 100%;
    height: min(52%, 95vw);
    object-fit: cover;
    mask-image: linear-gradient(#000 90%, transparent);
  }
  .cutout .visual:after {
    background: linear-gradient(0deg, #081120fa, #101832da 37%, transparent 64%);
  }
}
/* 실사 속 양 끝의 렌즈와 결합부가 스크롤 확대 중에도 보이도록 여백을 남긴다.
   PIR과 M/W는 원본 사진마다 본체가 차지하는 비중이 달라 각기 보정한다. */
[data-key='p01'] .studio .spacePhoto {
  filter: grayscale(85%) brightness(1.065);
}
:is([data-key='p14'], [data-key='p16']) .studio:nth-child(3) .spacePhoto {
  width: 88%;
  left: 6%;
  mask-image: none;
  filter: saturate(0.36) brightness(1.045);
}
:is([data-key='p03'], [data-key='p15']) .studio .spacePhoto {
  width: 100%;
  left: 0;
  mask-image: linear-gradient(#0000, #000 10% 90%, #0000);
}
[data-key='p15'] .studio:nth-child(3) .spacePhoto {
  width: 118%;
  left: -9%;
}
@media (max-aspect-ratio: 9/10) {
  .studio .spacePhoto {
    top: 27%;
    height: auto;
    transform: translateY(-50%);
  }
  /* 가로로 긴 사진은 여백 일부만 덜어내 양쪽 마개를 함께 보여 준다. */
  :is([data-key='p01'], [data-key='p02'], [data-key='p04'], [data-key='p14'], [data-key='p16'])
    .studio:nth-child(2)
    .spacePhoto {
    width: 110%;
    left: -5%;
  }
  [data-key='p01'] .shot:nth-child(3) {
    --portrait-height: 150vw;
  }
  [data-key='p17'] .shot:nth-child(3) {
    --portrait-height: 165vw;
  }
  [data-key='edge'] .shot:nth-child(3) {
    --portrait-height: 102vw;
  }
  :is([data-key='p18'], [data-key='p19']) .shot:nth-child(3) {
    --portrait-height: 125vw;
  }
  [data-key='p05'] .shot:nth-child(3) {
    --portrait-height: 159vw;
  }
  [data-key='p03'] .shot:first-child .spacePhoto {
    object-position: 78% center;
  }
  [data-key='p05'] .shot:first-child .spacePhoto {
    object-position: 21% center;
  }
  [data-key='p02'] .shot:first-child .spacePhoto {
    object-position: 28% center;
  }
  /* 넓은 장면의 핵심 범위만큼 가로 화각을 확보하고 아래 설명으로 이어진다. */
  .shot:not(.studio) .spacePhoto:where([src*='/field/']),
  [data-key='p01'] .shot:first-child .spacePhoto,
  [data-key='p02'] .shot:first-child .spacePhoto,
  [data-key='p03'] .shot:nth-child(3) .spacePhoto,
  [data-key='p05'] .shot:first-child .spacePhoto {
    height: min(100%, var(--portrait-height, 135vw));
    mask-image: linear-gradient(black 76%, transparent);
  }
  [data-key='p01'] {
    --portrait-height: 99vw;
  }
  [data-key='p02'] {
    --portrait-height: 130vw;
  }
  [data-key='p03'] .shot:nth-child(3) .spacePhoto {
    --portrait-height: 88vw;
    object-position: 95% 12%;
  }
  [data-key='p05'] .shot:first-child {
    --portrait-height: 150vw;
  }
  [data-key='p15'] {
    --portrait-height: 98vw;
  }
  [data-key='p16'] {
    --portrait-height: 112vw;
  }
  [data-key='wall'] .shot:nth-child(2) {
    --portrait-height: 109vw;
  }
  :is([data-key='edge'], [data-key='p18']) .shot:first-child {
    --portrait-height: 155vw;
  }
  [data-key='p25'] .shot:first-child {
    --portrait-height: 115vw;
  }
  [data-key='p25'] .shot:first-child .spacePhoto,
  [data-key='p01'] .shot:nth-child(3) .spacePhoto {
    mask-image: linear-gradient(black 87%, transparent);
  }
  [data-key='p25'] .shot:first-child .visual:after,
  [data-key='p01'] .shot:nth-child(3) .visual:after {
    background: linear-gradient(transparent 45%, #071222eb 77%);
  }
  [data-key='p24'] .shot:nth-child(3) {
    --portrait-height: 118vw;
  }
}
/* 세로 화면에서 두 층수와 칠판등 한 대의 양끝이 함께 들어오도록 초점을 조정한다. */
@media (max-aspect-ratio: 9/10) {
  [data-key='p09'] .shot:first-child .spacePhoto,
  [data-key='p02'] .shot:nth-child(3) .spacePhoto {
    height: min(100%, 123vw);
    object-position: 74.5% 30%;
    mask-image: linear-gradient(#000 71%, transparent);
  }
  [data-key='p02'] .shot:nth-child(3) .spacePhoto {
    height: min(100%, 110vw);
    object-position: 18.4% 30%;
  }
  /* 배관 양쪽의 꺾임과 교차 부속이 한 화면 안에 남도록 세로 확대를 제한한다. */
  [data-key='mold'] .shot:nth-child(n + 2) .spacePhoto {
    height: min(100%, 113vw);
    mask-image: linear-gradient(#000 75%, transparent);
  }
  /* 세로 화면에서도 앞뒤 행거 네 개가 가장자리에 걸리지 않게 천장과 함께 배치한다. */
  [data-key='mold'] .shot:nth-child(2) .visual {
    background: linear-gradient(#393530, #302c29 41%, #111d2c 72%);
  }
  [data-key='mold'] .shot:nth-child(2) .spacePhoto {
    top: min(16vw, 10%);
    height: min(90%, 74vw);
    mask-image: linear-gradient(transparent, #000 13% 84%, transparent);
  }
}
@media (max-height: 500px) {
  .sceneText {
    padding-right: 116px;
    bottom: 56px;
  }
  .sceneText h2 {
    font-size: 26px;
  }
  .sceneText p {
    font-size: 16px;
    margin-top: 6px;
  }
  .sequence {
    bottom: 12px;
  }
  .sceneText small {
    right: 128px;
    top: calc(100% + 24px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .sequence {
    display: none;
  }
  #space,
  .scene {
    height: auto;
  }
  .scene {
    position: relative;
    top: 0;
    clip-path: none;
  }
  .shot {
    position: relative;
    opacity: 1;
    min-height: 76svh;
    display: flex;
    align-items: end;
    padding: 120px 0 76px;
  }
  .sceneText {
    position: relative;
    bottom: 0;
    opacity: 1;
    transform: none;
    margin-block: 0;
  }
  .visual {
    transform: none;
  }
}
</style>
