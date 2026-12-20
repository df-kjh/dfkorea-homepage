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
          <h2 id="kinda-title">구역별 밝기를<br />한 화면에서</h2>
          <p class="kinda-description">
            주차장 도면에서 조명 상태를 확인하세요. 구역별로 밝기를 조절하고 제어 이력도 살펴볼 수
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
  background: var(--df-surface);
  padding-block: clamp(64px, 8vw, 128px);
}
.kinda-main {
  display: grid;
  grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.22fr);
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
  font-size: clamp(36px, 4.25vw, 72px);
  line-height: 1.18;
  font-weight: 600;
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
.kinda-service-link svg {
  width: 20px;
  height: 20px;
}
@media (max-width: 900px) {
  .kinda-main {
    grid-template-columns: minmax(0, 1fr);
  }
  .kinda-description {
    max-width: 32em;
  }
}
</style>
