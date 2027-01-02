<script setup lang="ts">
import { ref } from 'vue'
interface Client {
  name: string
  logo: string
}
withDefaults(defineProps<{ title?: string; subtitle?: string; clients?: Client[] }>(), {
  title: '함께해 온 파트너',
  subtitle: 'PARTNERS',
  clients: () => [
    { name: '경찰청', logo: '/images/clients/police.svg' },
    { name: '농협', logo: '/images/clients/nh-hanaro.svg' },
    { name: '서울시설관리공단', logo: '/images/clients/seoul-facilities.svg' },
    { name: '셀트리온', logo: '/images/clients/celltrion.svg' },
    { name: '인천공항', logo: '/images/clients/incheon-airport.svg' },
    { name: '인하대', logo: '/images/clients/inha.svg' },
    { name: '한솥', logo: '/images/clients/hansot.svg' },
    { name: 'CGV', logo: '/images/clients/CGV.svg' },
    { name: '삼성바이오로직스', logo: '/images/clients/samsung-biologics.svg' },
    { name: '앰코코리아', logo: '/images/clients/amkor-korea.svg' },
    { name: 'LH 한국토지주택공사', logo: '/images/clients/lh.png' },
    { name: '롯데건설', logo: '/images/clients/lotte-enc.svg' },
    { name: 'KCC건설', logo: '/images/clients/kcc-enc.png' },
    { name: '호반건설', logo: '/images/clients/hoban-enc.svg' },
    { name: '서울특별시교육청', logo: '/images/clients/seoul-education.png' },
  ],
})
const failedLogos = ref(new Set<string>())
</script>
<template>
  <section class="home-partners" aria-labelledby="partners-title">
    <div class="public-container">
      <div class="partners-heading">
        <p class="public-eyebrow">{{ subtitle }}</p>
        <h2 id="partners-title">{{ title }}</h2>
      </div>
      <ul class="partners-grid">
        <li v-for="client in clients" :key="client.name" class="partner">
          <span v-if="failedLogos.has(client.logo)" class="partner-name">{{ client.name }}</span>
          <img
            v-else
            :src="client.logo"
            :alt="`${client.name} 로고`"
            loading="lazy"
            @error="failedLogos.add(client.logo)"
          />
        </li>
      </ul>
    </div>
  </section>
</template>
<style scoped>
.home-partners {
  padding-bottom: clamp(76px, 9vw, 150px);
  color: white;
}
.partners-heading {
  text-align: center;
}
.partners-heading .public-eyebrow {
  display: flex;
  align-items: center;
  gap: clamp(24px, 4vw, 64px);
  color: #98bbff;
  letter-spacing: 0.18em;
  font-size: 12px;
}
.partners-heading .public-eyebrow::before,
.partners-heading .public-eyebrow::after {
  content: '';
  flex: 1;
  background: linear-gradient(90deg, transparent, #91baff5e);
  height: 1px;
}
.partners-heading .public-eyebrow::after {
  transform: rotate(180deg);
}
.partners-heading h2 {
  font-size: clamp(23px, 2.3vw, 38px);
  line-height: 1.35;
  margin-top: 16px;
  font-weight: 520;
  letter-spacing: -0.045em;
}
.partners-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 1360px;
  margin: clamp(36px, 4vw, 72px) auto 0;
  row-gap: clamp(22px, 3.8vw, 64px);
}
.partner {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-items: center;
  width: 20%;
  height: clamp(52px, 5vw, 74px);
}
.partner img {
  width: min(76%, 152px);
  height: clamp(32px, 3.1vw, 48px);
  object-fit: contain;
  filter: brightness(0) invert(1);
  opacity: 0.82;
}
/* Preserve white lettering and interior paths that a solid white filter would erase. */
.partner img:is([src$='/police.svg'], [src$='/inha.svg'], [src$='/kcc-enc.png']) {
  filter: grayscale(1) invert(1) brightness(1.5);
}
.partner img:is([src$='/police.svg'], [src$='/inha.svg']) {
  height: clamp(52px, 5vw, 74px);
}
.partner img[src$='/lh.png'] {
  height: clamp(48px, 4.5vw, 65px);
}
.partner img:is([src$='/CGV.svg'], [src$='/hansot.svg']) {
  height: clamp(27px, 2.55vw, 40px);
}
.partner-name {
  font-size: 14px;
  text-align: center;
}
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .partner {
      animation: appear linear both;
      animation-timeline: view();
      animation-range: entry 0% cover 20%;
    }
    .partner:nth-child(even) {
      animation-range: entry 30% cover 25%;
    }
    @keyframes appear {
      from {
        transform: translateY(16px);
        opacity: 0.7;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }
  }
}
@media (max-width: 960px) {
  .partner {
    width: calc(100% / 3);
  }
  .partner img {
    width: 82%;
  }
}
</style>
