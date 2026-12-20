<script setup lang="ts">
import { computed } from 'vue'
import PublicPageHeader from '@/components/common/site/PublicPageHeader.vue'
import PublicAction from '@/components/common/site/PublicAction.vue'
const props = withDefaults(
  defineProps<{
    label?: string
    title?: string
    subtitle?: string
    heroImage?: string
    description?: string
  }>(),
  {
    label: 'ABOUT DF KOREA',
    title: '디에프코리아',
    subtitle: '',
    heroImage: '',
    description:
      '디에프코리아는 2013년 인천에서 시작한 LED 조명 제조사입니다. 제품 개발부터 생산, 품질 관리까지 직접 맡습니다.\n주차장용 펜던트와 배선일체형 몰드바 등 현장의 설치 조건을 고려한 조명을 개발해 왔습니다.',
  },
)
// Older callers may supply a line-break tag; render it as text rather than HTML.
const heading = computed(() => props.title.replace(/<br\s*\/?>/gi, '\n'))
</script>
<template>
  <section class="about-hero">
    <PublicPageHeader
      :label="label"
      :title="heading"
      :description="
        subtitle || '학교와 주차장, 산업 현장의 설치 환경에 맞춰 LED 조명을 설계하고 생산합니다.'
      "
      ><template #actions
        ><PublicAction to="/products" variant="text"
          >LED 조명 제품 보기 <span aria-hidden="true">↗</span></PublicAction
        ></template
      ></PublicPageHeader
    >
    <div class="public-container">
      <div class="about-supplied-image">
        <img
          :src="heroImage || '/images/home/home-feature-2.webp'"
          :alt="heroImage ? '디에프코리아 소개 자료' : '주차장 천장에 선형 조명을 설치한 예시'"
        />
      </div>
      <div class="about-description">
        <div>
          <p class="public-eyebrow">Company profile</p>
          <p class="about-description__name">(주)디에프코리아</p>
          <p class="about-description__since">2013년 설립 · 인천</p>
        </div>
        <p class="about-description__text">{{ description }}</p>
      </div>
    </div>
  </section>
</template>
<style scoped>
.about-hero {
  background: var(--df-paper);
}
.about-supplied-image {
  overflow: hidden;
}
.about-supplied-image img {
  width: 100%;
  max-height: 500px;
  object-fit: cover;
}
.about-description {
  display: grid;
  gap: 80px;
  padding: 69px 0 76px;
  border-bottom: 1px solid var(--df-line);
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
}
.about-description__name {
  margin: 22px 0 0;
  font-size: 22px;
  line-height: 1.5;
  letter-spacing: -0.04em;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.about-description__since {
  margin: 12px 0 0;
  line-height: 1.6;
  font-size: var(--df-font-meta, 13px);
  color: var(--df-muted);
}
.about-description__text {
  margin: 0;
  line-height: 1.85;
  word-break: keep-all;
  letter-spacing: -0.025em;
  white-space: pre-line;
  font-size: var(--df-font-body, 16px);
  font-weight: var(--df-weight-body, 400);
  color: var(--df-muted);
  overflow-wrap: anywhere;
}
@media (max-width: 700px) {
  .about-supplied-image img {
    min-height: 220px;
  }
  .about-description {
    grid-template-columns: 1fr;
    gap: 30px;
    padding: 39px 0 43px;
  }
  .about-description__name {
    font-size: 19px;
    margin-top: 17px;
  }
  .about-description__text {
    line-height: 1.95;
  }
}
</style>
