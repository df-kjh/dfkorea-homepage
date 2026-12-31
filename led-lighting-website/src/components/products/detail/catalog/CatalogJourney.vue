<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { type Story, photoFrame, placementRows } from './catalog'
import { clamp, fade, journeyFrame } from './catalog-motion'

const props = defineProps<{ story: Story }>()
const fixture = computed(() => photoFrame(props.story))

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
        v-for="([src, title, body, credit, aim, plate], index) in story.shots"
        :key="src"
        class="shot"
        :class="{ studio: credit === '제품 실사', cutout: credit === 'AI 제품 연출' }"
        :style="[{ '--aim': aim }, frame.frames[index]]"
      >
        <div class="visual" aria-hidden="true">
          <img
            class="spacePhoto"
            :src="src"
            alt=""
            decoding="async"
            :loading="index ? 'lazy' : 'eager'"
          />
          <div v-if="plate && fixture" class="plate">
            <div :class="{ ceiling: 'width' in plate }">
              <div
                v-for="(position, row) in placementRows(plate)"
                :key="row"
                :class="{ position: 'width' in plate }"
                :style="position"
              >
                <div class="mount" :class="plate.type" :style="fixture.style">
                  <div
                    v-for="n in plate.type === 'row' ? 3 : 1"
                    :key="n"
                    class="fixture"
                    :class="fixture.shape"
                  >
                    <img :src="story.front" alt="" :style="fixture.crop" />
                  </div>
                </div>
              </div>
            </div>
          </div>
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
.plate :deep(.mount) {
  position: absolute;
  inset: 0 0 28%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: min(7vw, 10svh);
  filter: drop-shadow(0 3px 3px #23263063) drop-shadow(0 0 38px #ffffff98);
}
.plate :deep(.fixture) {
  position: relative;
  flex: none;
  overflow: hidden;
  aspect-ratio: var(--ratio);
  width: var(--wide);
  border-radius: 2px;
  filter: brightness(1.1);
}
.plate :deep(.fixture img) {
  position: absolute;
  max-width: none;
  height: auto;
}
.plate :deep(.fixture.round) {
  border-radius: 50%;
}
.plate :deep(.fixture.cob) {
  clip-path: polygon(0 0, 100% 0, 97% 100%, 3% 100%);
}
.plate :deep(.fixture.wall) {
  border-radius: 0;
  clip-path: polygon(0 0, 100% 0, 100% 94%, 56.5% 94%, 56.5% 100%, 43.5% 100%, 43.5% 94%, 0 94%);
  filter: none;
}
.plate :deep(.fixture.sign) {
  width: min(70vw, 760px);
  filter: none;
}
.plate :deep(.row .fixture) {
  width: min(21vw, 26svh);
}
.plate :deep(.row .fixture.wall) {
  width: min(25vw, 37svh);
}
.visual:has(.plate) .spacePhoto {
  filter: brightness(0.8);
}
.visual:has(.ceiling) {
  container-type: size;
}
.plate :deep(.ceiling) {
  position: absolute;
  top: 50%;
  left: 50%;
  width: max(100cqw, 177.69cqh);
  aspect-ratio: 1672/941;
  transform: translate(-50%, -50%);
}
.plate :deep(.position) {
  position: absolute;
  top: var(--y);
  left: 50%;
  width: var(--size);
  transform: translate(-50%, -50%);
  filter: drop-shadow(0 -1px 1px #29394d93) drop-shadow(0 2px 8px #ffffffaf);
}
.plate :deep(.position .mount) {
  display: block;
  position: static;
  filter: none;
  transform: perspective(72cqh) rotateX(var(--pitch));
}
.plate :deep(.position .fixture) {
  width: 100%;
  filter: brightness(1.18);
}
.visual:has(.ceiling):after {
  background:
    linear-gradient(0deg, #060d1aed, transparent 50%),
    linear-gradient(45deg, #030b1ed6, transparent 48%);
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
@media (min-aspect-ratio: 16/9) {
  .visual:has(.ceiling) .spacePhoto {
    object-position: 50% 65%;
  }
  .plate :deep(.ceiling) {
    top: 65%;
    transform: translate(-50%, -65%);
  }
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
  .plate :deep(.row) {
    flex-direction: column;
    gap: 4svh;
  }
  .plate :deep(.row .fixture) {
    width: min(32vw, 14svh);
  }
  .plate :deep(.row .fixture:is(.wall, .panel)) {
    width: min(40vw, calc(14svh * var(--ratio)));
  }
  .plate :deep(.ceiling .position) {
    width: min(78cqw, var(--size));
  }
  .visual:has(.ceiling):after {
    background: linear-gradient(0deg, #050e1cf5, #091525a1 25%, transparent 64%);
  }
  .studio .visual:after {
    background: linear-gradient(0deg, #08111ff5 4%, #091120bc 24%, transparent 58%);
  }
  .studio .spacePhoto {
    width: 135%;
    height: auto;
    top: 36%;
    left: -17.5%;
    transform: translateY(-50%);
    mask-image: linear-gradient(0deg, transparent, #000 10% 90%, transparent);
  }
  [data-key='p15'] .studio .spacePhoto {
    left: -35%;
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
