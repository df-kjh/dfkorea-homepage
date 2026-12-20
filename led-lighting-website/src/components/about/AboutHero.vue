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
      :image="heroImage || '/images/about/led-board.webp'"
      :title="heading"
      :description="
        subtitle || '학교와 주차장, 산업 현장의 설치 환경에 맞춰 LED 조명을 설계하고 생산합니다.'
      "
      ><template #actions
        ><PublicAction to="/products" variant="light"
          >LED 조명 제품 보기 <span aria-hidden="true">↗</span></PublicAction
        ></template
      ></PublicPageHeader
    >
    <div class="public-container">
      <div class="about-description">
        <div>
          <p class="public-eyebrow">Company profile</p>
          <p class="about-description__name">(주)디에프코리아</p>
          <p class="about-description__since">2013년 설립 · 인천</p>
        </div>
        <p class="about-description__text">{{ description }}</p>
      </div>
      <div class="about-photos">
        <figure>
          <img
            src="/images/about/panels-lit.webp"
            width="960"
            height="960"
            alt="크기와 빛의 색이 다른 엣지평판 조명 일곱 개"
            loading="lazy"
          />
          <figcaption>엣지평판 조명 점등 모습</figcaption>
        </figure>
        <figure>
          <img
            src="/images/product-detail/photos/guidance-lit.webp"
            width="1280"
            height="622"
            alt="지하 3층에서 주차 구역과 출구 방향을 안내하는 차량유도등"
            loading="lazy"
          />
          <figcaption>지하주차장 차량유도등</figcaption>
        </figure>
      </div>
    </div>
  </section>
</template>
<style scoped>
.about-hero {
  background: var(--df-paper);
}
.about-hero :deep(.public-page-header) {
  min-height: clamp(490px, 44vw, 710px);
  --masthead-width: 82%;
  --masthead-position: 76% 53%;
}
.about-hero :deep(.public-page-header::before) {
  background:
    linear-gradient(90deg, #080f1c 0%, #080f1cba 32%, transparent 76%),
    linear-gradient(#080f1c70, transparent 50%, #080f1c55);
}
.about-hero :deep(.public-page-header h1) {
  font-size: clamp(48px, 5.65vw, 90px);
}
.about-hero :deep(.public-page-header__aside > p) {
  max-width: 390px;
  font-size: clamp(17px, 1.4vw, 21px);
}
.about-description {
  display: grid;
  gap: 5vw;
  padding: 69px 0 48px;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.5fr);
}
.about-photos {
  display: grid;
  grid-template-columns: 1fr 1.8fr;
  gap: clamp(16px, 2vw, 32px);
  padding-bottom: 68px;
}
.about-photos figure {
  margin: 0;
  min-width: 0;
}
.about-photos img {
  width: 100%;
  height: auto;
  aspect-ratio: 1.12;
  object-fit: cover;
  object-position: center bottom;
  display: block;
}
.about-photos figure:last-child img {
  aspect-ratio: 2.016;
}
.about-photos figcaption {
  margin-top: 12px;
  font-size: var(--df-font-meta, 13px);
  color: var(--df-muted);
}
.about-description__name {
  margin: 22px 0 0;
  font-size: clamp(23px, 2.2vw, 34px);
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
  font-size: clamp(17px, 1.45vw, 23px);
  font-weight: var(--df-weight-body, 400);
  color: var(--df-text);
  overflow-wrap: anywhere;
}
@media (max-width: 700px) {
  .about-hero :deep(.public-page-header) {
    min-height: 540px;
    align-content: end;
  }
  .about-hero :deep(.public-page-header__image) {
    width: 100%;
    mask-image: none;
  }
  .about-hero :deep(.public-page-header::before) {
    background: linear-gradient(180deg, #080f1c9c, transparent 27%, #080f1cd4 64%, #080f1c);
  }
  .about-hero :deep(.public-page-header h1) {
    font-size: clamp(39px, 10vw, 54px);
  }
  .about-description {
    grid-template-columns: 1fr;
    gap: 30px;
    padding: 39px 0 30px;
  }
  .about-photos {
    grid-template-columns: 1fr;
    gap: 24px;
    padding-bottom: 40px;
  }
  .about-photos img {
    aspect-ratio: 1.55;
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
