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
    <div class="public-container features-layout">
      <div class="features-heading">
        <p class="public-eyebrow">APPLICATIONS</p>
        <h2 id="features-title">공간별 조명 설계</h2>
      </div>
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
      <div class="feature-list">
        <div v-for="(feature, index) in features" :key="feature.title" class="feature-row">
          <h3>
            <button
              type="button"
              :aria-expanded="selected === index"
              :aria-disabled="selected === index"
              :aria-controls="`application-${index}`"
              @click="selected = index"
            >
              <span aria-hidden="true">0{{ index + 1 }}</span>
              {{ feature.title }}
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 20 20"
                stroke="currentColor"
                stroke-width="1.5"
              >
                <path d="M2 10h16" />
                <path v-if="selected !== index" d="M10 2v16" />
              </svg>
            </button>
          </h3>
          <p :id="`application-${index}`" :hidden="selected !== index">{{ feature.description }}</p>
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
  padding-block: clamp(64px, 8vw, 128px);
  background: var(--df-ink);
  color: white;
}
.features-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  gap: clamp(30px, 3.5vw, 56px) clamp(44px, 6vw, 100px);
}
.features-heading .public-eyebrow {
  color: #a8c1ff;
}
.features-heading h2 {
  margin-top: 16px;
  font-size: clamp(32px, 3.4vw, 60px);
  line-height: 1.24;
  font-weight: 600;
  letter-spacing: -0.055em;
}
.feature-visual {
  grid-area: 1/1/3/2;
  position: relative;
  overflow: hidden;
  min-height: clamp(430px, 35vw, 560px);
}
.feature-visual img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
}
.feature-visual img[aria-hidden='false'] {
  opacity: 1;
  z-index: 1;
}
@media (prefers-reduced-motion: no-preference) {
  .feature-visual img {
    transition: opacity 0.45s ease;
  }
}
.feature-row {
  border-top: 1px solid #ffffff38;
}
.feature-row button {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 20px 0;
  width: 100%;
  color: #c1ccdc;
  font-size: clamp(20px, 1.8vw, 29px);
  font-weight: 550;
  letter-spacing: -0.035em;
  line-height: 1.35;
}
.feature-row button[aria-expanded='true'],
.feature-row button:hover {
  color: white;
}
.feature-row button[aria-expanded='true'] {
  cursor: default;
}
.feature-row button span {
  width: 18px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: #a8c1ff;
}
.feature-row button svg {
  margin-left: auto;
}
.feature-row p {
  margin: -6px 0 26px 42px;
  color: #c1ccdc;
  font-size: clamp(15px, 1.2vw, 18px);
  line-height: 1.7;
  letter-spacing: -0.02em;
  word-break: keep-all;
  overflow-wrap: anywhere;
}
.feature-list :deep(.public-action) {
  margin-top: 24px;
  color: white;
  border-bottom-color: #ffffff80;
}
.feature-list :deep(.public-action:hover) {
  color: #a8c1ff;
}
@media (max-width: 820px) {
  .features-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto;
    gap: 24px;
  }
  .feature-visual {
    grid-area: auto;
    min-height: 0;
    aspect-ratio: 1.62;
  }
  .feature-row button {
    padding-block: 16px;
  }
  .feature-list :deep(.public-action) {
    margin-top: 16px;
  }
}
</style>
