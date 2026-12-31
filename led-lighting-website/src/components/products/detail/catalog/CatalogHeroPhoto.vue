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
.p04 > img,
.p12 > img {
  width: min(100%, 1010px);
}
.p15 > img {
  width: min(100%, 900px);
  transform: rotate(-2.6deg);
}
.mold {
  mix-blend-mode: multiply;
  filter: none;
  overflow: hidden;
}
.mold img {
  object-fit: cover;
  height: 100%;
}
.photo:is(.p01, .p02, .p03, .p10, .p14, .p16) img {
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
.photo:is(.p14, .p16) img {
  transform: rotate(14deg);
}
.photo.p01 img {
  clip-path: polygon(
    41% 34%,
    59% 34%,
    59% 38%,
    58% 38%,
    58% 57%,
    85% 57%,
    85% 62%,
    15% 62%,
    15% 57%,
    42% 57%,
    42% 38%,
    41% 38%
  );
}
.photo.p02 img {
  clip-path: polygon(16% 46%, 86% 46%, 86% 53%, 63% 53%, 64% 61%, 39% 61%, 40% 53%, 16% 53%);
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
  clip-path: polygon(2% 36%, 98% 36%, 98% 59%, 57% 59%, 57% 84%, 42% 84%, 42% 59%, 2% 59%);
}
.photo.p14 img {
  clip-path: polygon(17.5% 52%, 89% 34%, 90% 40%, 24% 67%, 17.5% 61%);
}
.photo.p16 img {
  clip-path: polygon(10.5% 51%, 88% 33%, 89% 39%, 16% 70%, 10.5% 61%);
}
</style>
