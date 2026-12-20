<script setup lang="ts">
import { ref } from 'vue'
import PublicAction from '@/components/common/site/PublicAction.vue'

const emit = defineEmits<{ ctaClick: [] }>()
const features = [
  {
    title: '주차장',
    description:
      '차량 동선을 따라 일자형 조명을 배치해 차로와 주차 구역 사이의 밝기 차이를 줄입니다.',
    image: '/images/home/home-feature-2.webp',
    alt: '차량 양쪽으로 일자형 조명이 이어지는 지하 주차장',
  },
  {
    title: '생산 시설',
    description: '천장 높이와 작업대 위치에 맞춰 빛이 퍼지는 각도와 등기구 간격을 정합니다.',
    image: '/images/home/home-feature-1.webp',
    alt: '생산 설비 위에 일정한 간격으로 설치된 천장 조명',
  },
  {
    title: '상업 공간',
    description: '벽과 집기의 색을 고려해 색온도를 고르고, 선형 조명으로 시선을 이끕니다.',
    image: '/images/home/home-feature-3.jpg',
    alt: '노란 벽을 따라 선형 조명을 늘어뜨린 실내',
  },
]
const selected = ref(0)
</script>
<template>
  <section class="home-features" aria-labelledby="features-title">
    <div class="feature-visual">
      <img
        v-for="(feature, index) in features"
        :key="feature.image"
        :src="feature.image"
        :alt="feature.alt"
        :aria-hidden="selected !== index"
        loading="lazy"
      />
    </div>
    <div class="public-container features-layout">
      <div class="features-heading">
        <p class="public-eyebrow">APPLICATIONS</p>
        <h2 id="features-title">공간별 조명 설계</h2>
      </div>
      <div class="feature-list" :style="{ '--index': selected }">
        <button
          v-for="(feature, index) in features"
          :key="feature.title"
          type="button"
          :aria-expanded="selected === index"
          :aria-disabled="selected === index"
          :aria-controls="`application-${index}`"
          @click="selected = index"
        >
          <span aria-hidden="true">0{{ index + 1 }}</span>
          {{ feature.title }}
        </button>
      </div>
      <div class="feature-footer">
        <div aria-live="polite">
          <p
            v-for="(feature, index) in features"
            :key="feature.title"
            :id="`application-${index}`"
            :hidden="selected !== index"
          >
            {{ feature.description }}
          </p>
        </div>
        <PublicAction variant="text" @click="emit('ctaClick')"
          >제품 살펴보기 <span aria-hidden="true">↗</span></PublicAction
        >
      </div>
    </div>
  </section>
</template>
<style scoped>
.home-features {
  position: relative;
  isolation: isolate;
  overflow: clip;
  background: #080f1c;
  color: white;
}
.feature-visual,
.feature-visual img,
.feature-visual::after {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.feature-visual {
  z-index: -1;
}
.feature-visual::after {
  content: '';
  background:
    linear-gradient(
      180deg,
      #080f1c,
      #080f1c6b 21%,
      transparent 43%,
      #080f1c4d 58%,
      #080f1cef 88%,
      #080f1c
    ),
    linear-gradient(125deg, #080f1ca6, transparent 50%);
}
.feature-visual img {
  object-fit: cover;
  opacity: 0;
  transform: scale(1.045);
}
.feature-visual img[aria-hidden='false'] {
  opacity: 1;
  transform: scale(1);
}
.features-layout {
  display: flex;
  flex-direction: column;
  min-height: clamp(670px, 95svh, 1050px);
  padding-block: calc(var(--df-header-height) + 4svh) clamp(62px, 7svh, 110px);
}
.features-heading {
  flex: 1;
  padding-bottom: 180px;
}
.features-heading .public-eyebrow {
  color: #aecaff;
}
.features-heading h2 {
  margin-top: 16px;
  font-size: clamp(34px, 4.8vw, 82px);
  font-weight: 570;
  line-height: 1.22;
  letter-spacing: -0.06em;
}
.feature-list {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-bottom: 1px solid #ffffff54;
}
.feature-list::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  width: calc(100% / 3);
  height: 2px;
  background: #aad6ff;
  box-shadow: 0 0 15px #3e84ff;
  transform: translateX(calc(100% * var(--index)));
}
.feature-list button {
  display: flex;
  align-items: baseline;
  gap: clamp(12px, 1.3vw, 22px);
  padding-block: 20px;
  color: #e0e7f2;
  font-size: clamp(20px, 2.3vw, 38px);
  font-weight: 550;
  letter-spacing: -0.04em;
  text-shadow: 0 1px 18px #080f1c;
}
.feature-list button[aria-expanded='true'],
.feature-list button:hover {
  color: white;
}
.feature-list button[aria-expanded='true'] {
  cursor: default;
}
.feature-list span {
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0;
  font-variant-numeric: tabular-nums;
}
.feature-list [aria-expanded='true'] span {
  color: #a8d8ff;
}
.feature-footer {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 22px;
  margin-top: 24px;
}
.feature-footer p {
  max-width: 31em;
  min-height: 3.3em;
  color: #e5ebf5;
  font-size: clamp(16px, 1.35vw, 21px);
  line-height: 1.65;
  letter-spacing: -0.02em;
  word-break: keep-all;
  text-wrap: balance;
}
.feature-footer :deep(.public-action) {
  flex-shrink: 0;
  padding-top: 0;
  margin-right: 82px;
  color: white;
  border-bottom-color: #ffffff80;
}
.feature-footer :deep(.public-action:hover) {
  color: #a8c1ff;
}
@media (prefers-reduced-motion: no-preference) {
  .feature-visual img {
    transition:
      opacity 0.55s,
      transform 1.1s cubic-bezier(0.2, 0.6, 0.2, 1);
  }
  .feature-list::after {
    transition: transform 0.5s cubic-bezier(0.2, 0.6, 0.2, 1);
  }
}
@media (max-width: 820px) {
  .features-layout {
    padding-bottom: 52px;
    min-height: min(94svh, 800px);
  }
  .feature-list button {
    font-size: clamp(16px, 4.5vw, 24px);
    flex-direction: column;
    gap: 4px;
    padding-block: 14px;
  }
  .feature-list span {
    font-size: 12px;
  }
  .feature-footer {
    flex-direction: column;
    gap: 18px;
  }
  .feature-footer p {
    min-height: 4.95em;
    font-size: 15px;
  }
  .feature-footer :deep(.public-action) {
    margin-right: 0;
  }
}
</style>
