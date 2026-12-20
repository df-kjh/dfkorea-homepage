<script setup lang="ts">
import { menuItems, kindaUrl, blogUrl } from './publicLinks'
</script>
<template>
  <footer class="public-footer">
    <div class="public-container">
      <div class="public-footer__middle">
        <NuxtLink to="/" class="public-footer__brand" aria-label="디에프코리아 홈">
          <img src="/branding/df-korea-logo-white.png" width="110" height="72" alt="DF KOREA" />
        </NuxtLink>
        <nav aria-label="하단 메뉴">
          <NuxtLink v-for="link in menuItems" :key="link.path" :to="link.path">{{
            link.label
          }}</NuxtLink
          ><NuxtLink to="/about#history">회사 연혁</NuxtLink
          ><a :href="blogUrl" target="_blank" rel="noopener noreferrer"
            >NAVER BLOG <span aria-hidden="true">↗</span></a
          >
          <a :href="kindaUrl" target="_blank" rel="noopener noreferrer"
            >킨다 <span aria-hidden="true">↗</span></a
          >
        </nav>
      </div>
      <div class="public-footer__base">
        <div>
          <strong>(주)디에프코리아</strong><span>인천광역시 부평구 평천로 199번길 53 A동 2층</span
          ><span>FAX 032-551-2954</span>
        </div>
        <p>© {{ new Date().getFullYear() }} DF KOREA</p>
      </div>
    </div>
  </footer>
</template>
<style scoped>
.public-footer {
  border-top: 1px solid #ffffff20;
  padding-block: clamp(34px, 4vw, 66px) calc(160px + env(safe-area-inset-bottom, 0px));
  background: var(--df-ink);
  color: white;
}
.public-footer__middle,
.public-footer__base,
.public-footer nav,
.public-footer__base > div {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px 24px;
}
.public-footer__middle,
.public-footer__base {
  justify-content: space-between;
}
.public-footer__brand {
  margin-left: -10px;
}
.public-footer nav a {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  color: inherit;
  text-decoration: none;
  font-size: var(--df-font-control);
  font-weight: 500;
}
.public-footer nav a:hover {
  text-decoration: underline;
  text-underline-offset: 6px;
}
.public-footer__base {
  margin-top: 34px;
  padding-top: 24px;
  border-top: 1px solid #ffffff30;
  color: #a4b2c7;
  font-size: var(--df-font-label);
}
.public-footer__base p {
  margin: 0;
}
.public-footer__base strong {
  color: white;
  font-weight: 550;
}
@media (max-width: 700px) {
  .public-footer__middle,
  .public-footer__base,
  .public-footer__base > div {
    flex-direction: column;
    align-items: start;
  }
  .public-footer nav {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0 22px;
    width: 100%;
  }
  .public-footer__base {
    margin-top: 24px;
  }
  .public-footer__base > div {
    gap: 4px;
  }
}
</style>
