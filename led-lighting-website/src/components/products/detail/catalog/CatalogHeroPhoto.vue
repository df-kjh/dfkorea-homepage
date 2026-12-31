<script setup lang="ts">
import { computed } from 'vue'
import { type Story, photoFrame } from './catalog'

const props = defineProps<{ story: Story }>()
const fixture = computed(() => photoFrame(props.story))
</script>
<template>
  <span class="photo" :class="story.key">
    <span v-if="fixture" class="fixture" :class="fixture.shape" :style="fixture.style">
      <img :src="story.front" :alt="story.alt" :style="fixture.crop" fetchpriority="high" />
    </span>
    <img v-else :src="story.front" :alt="story.alt" fetchpriority="high" />
  </span>
</template>
<style scoped>
.photo {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  filter: drop-shadow(0 10px 9px #34486629);
}
.photo > img {
  width: 100%;
  height: auto;
}
.fixture {
  position: relative;
  display: block;
  overflow: hidden;
  aspect-ratio: var(--ratio);
  width: min(95%, 830px, calc(32svh * var(--ratio)));
  filter: brightness(1.035);
}
.fixture img {
  position: absolute;
  max-width: none;
  height: auto;
}
.round {
  border-radius: 50%;
  width: min(48vw, 32svh);
}
.wall .fixture {
  width: min(81vw, 620px, 80svh);
  clip-path: polygon(0 0, 100% 0, 100% 94%, 56.5% 94%, 56.5% 100%, 43.5% 100%, 43.5% 94%, 0 94%);
}
.cob {
  width: min(74vw, 570px, 77svh);
  clip-path: polygon(0 0, 100% 0, 97% 100%, 3% 100%);
}
.sign {
  width: min(100%, 856px);
  filter: none;
}
.p04 > img {
  width: min(100%, 1010px);
}
.p02 > img {
  width: min(100%, 900px);
}
.photo:is(.p12, .p14, .p15, .p16, .mold) > img {
  width: min(100%, 1020px);
}
.photo:is(.p01, .p03, .p10) img {
  width: min(121vw, 1150px, 112svh);
  max-width: none;
  aspect-ratio: 4/3;
  object-fit: contain;
  filter: brightness(1.09);
}
.photo.p03 img {
  width: min(94vw, 83svh);
}
.photo.p10 img {
  width: min(89vw, 82svh);
  transform: translateY(-9%);
}
.photo.p01 img {
  filter: grayscale(85%) brightness(1.06);
  /* 02.webp(1448×1086)의 원판과 두 파이프가 만드는 빈 공간도 함께 도려낸다.
     바 중앙에서 외곽을 닫고 같은 선을 왕복해 안쪽 윤곽을 연결해야 가운데가 비친다. */
  clip-path: polygon(
    evenodd,
    50.276% 57.532%,
    58.494% 57.532%,
    84.392% 57.532%,
    84.53% 58.195%,
    84.53% 60.221%,
    84.254% 61.372%,
    15.608% 61.372%,
    15.262% 60.497%,
    15.262% 58.471%,
    15.331% 57.551%,
    42.334% 57.551%,
    42.334% 56.906%,
    42.548% 56.722%,
    42.914% 36.924%,
    42.127% 36.556%,
    41.575% 35.912%,
    41.34% 35.359%,
    41.34% 34.53%,
    41.506% 34.07%,
    41.989% 33.794%,
    43.025% 33.425%,
    44.89% 32.965%,
    47.169% 32.689%,
    49.862% 32.505%,
    52.901% 32.551%,
    55.525% 32.781%,
    57.528% 33.241%,
    58.771% 33.61%,
    59.323% 34.07%,
    59.489% 34.438%,
    59.489% 35.267%,
    59.254% 35.82%,
    58.771% 36.28%,
    57.942% 36.832%,
    58.204% 56.722%,
    58.377% 56.906%,
    58.425% 57.532%,
    50.276% 57.532%,
    50.276% 37.523%,
    54.213% 37.385%,
    55.525% 37.247%,
    57.044% 37.017%,
    57.286% 56.722%,
    57.113% 56.906%,
    57.113% 57.532%,
    43.646% 57.532%,
    43.577% 56.906%,
    43.494% 56.722%,
    43.854% 37.017%,
    45.994% 37.385%,
    48.273% 37.523%,
    50.276% 37.523%
  );
}
.photo.p03 img {
  clip-path: polygon(
    13% 50%,
    14% 43%,
    18% 38%,
    24% 33%,
    33% 29%,
    42% 27%,
    53% 27%,
    64% 29%,
    73% 32%,
    80% 32%,
    81% 39%,
    86% 41%,
    86% 45%,
    92% 46%,
    92% 58%,
    86% 58%,
    85% 64%,
    81% 65%,
    80% 69%,
    70% 70%,
    56% 73%,
    40% 72%,
    29% 69%,
    21% 64%,
    15% 57%
  );
}
.photo.p10 img {
  /* 현장 표지판의 윗덮개와 기둥은 폭이 달라 경계를 분리한다. */
  clip-path: polygon(
    5.5% 34.1%,
    95% 34.1%,
    95% 36.8%,
    94.4% 36.8%,
    94.3% 56.6%,
    55.7% 56.6%,
    55.6% 80.8%,
    43.7% 80.8%,
    43.8% 56.6%,
    5.9% 56.6%,
    5.9% 36.8%,
    5.5% 36.8%
  );
}
</style>
