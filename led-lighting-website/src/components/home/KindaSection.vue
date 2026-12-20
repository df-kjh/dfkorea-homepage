<script setup lang="ts">
import KindaLogo from '@/components/common/site/KindaLogo.vue'
import PublicAction from '@/components/common/site/PublicAction.vue'
import KindaLightingDemo from './kinda/KindaLightingDemo.vue'
</script>
<template>
  <section class="home-kinda" id="kinda-section" aria-labelledby="kinda-title">
    <div class="public-container">
      <div class="kinda-main">
        <div class="kinda-copy">
          <div class="kinda-brand">
            <KindaLogo /><span class="kinda-category">스마트 조명 제어 시스템</span>
          </div>
          <h2 id="kinda-title">한눈에 확인하고<br />구역별로 조절하세요</h2>
          <p class="kinda-description">
            도면에서 서측 주차구역의 밝기를 바꿔 보세요. 적용한 밝기는 운영 기록에서 확인할 수
            있습니다.
          </p>
          <PublicAction
            class="kinda-service-link"
            id="kinda-service-link"
            href="https://kinda.dfkorealed.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="킨다 서비스 알아보기, 새 창"
            >킨다 서비스 알아보기<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M5 15 15 5M5 5h10v10"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              /></svg
          ></PublicAction>
        </div>
        <KindaLightingDemo />
      </div>
    </div>
  </section>
</template>
<style scoped>
.home-kinda {
  background: linear-gradient(108deg, #f5f8fc 24%, #e3ebf7);
  padding-block: clamp(64px, 8vw, 128px);
}
.kinda-main {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  align-items: center;
  gap: clamp(32px, 6vw, 104px);
}
.kinda-brand {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  color: var(--df-muted);
  font-size: 14px;
}
.kinda-category {
  border-left: 1px solid var(--df-line);
  padding-left: 16px;
}
.kinda-copy h2 {
  margin-top: 28px;
  font-size: clamp(27px, 3.7vw, 63px);
  word-break: keep-all;
  line-height: 1.18;
  font-weight: 580;
  letter-spacing: -0.055em;
}
.kinda-description {
  margin: 24px 0 30px;
  max-width: 23em;
  color: var(--df-muted);
  font-size: clamp(16px, 1.3vw, 19px);
  letter-spacing: -0.025em;
  line-height: 1.75;
  word-break: keep-all;
}
.kinda-copy .kinda-service-link {
  border-radius: 40px;
  gap: 22px;
  padding: 15px 23px;
}
.kinda-service-link svg {
  width: 20px;
  height: 20px;
}
@media (max-width: 900px) {
  .kinda-main {
    grid-template-columns: minmax(0, 1fr);
  }
  .kinda-copy h2 {
    font-size: clamp(26px, 7.8vw, 48px);
  }
  .kinda-description {
    max-width: 32em;
  }
}
</style>
