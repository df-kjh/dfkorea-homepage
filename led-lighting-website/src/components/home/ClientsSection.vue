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
  ],
})
const failedLogos = ref(new Set<string>())
</script>
<template>
  <section class="home-partners" aria-labelledby="partners-title">
    <div class="public-container">
      <div class="partners-grid">
        <div class="partners-heading">
          <p class="public-eyebrow">{{ subtitle }}</p>
          <h2 id="partners-title">{{ title }}</h2>
        </div>
        <div v-for="client in clients" :key="client.name" class="partner">
          <span v-if="failedLogos.has(client.logo)" class="partner-name">{{ client.name }}</span>
          <img
            v-else
            :src="client.logo"
            :alt="`${client.name} 로고`"
            loading="lazy"
            @error="failedLogos.add(client.logo)"
          />
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.home-partners {
  padding-bottom: clamp(64px, 7vw, 124px);
  background: var(--df-paper);
}
.partners-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  border-block: 1px solid var(--df-line);
  gap: 1px;
  background: var(--df-line);
}
.partners-heading,
.partner {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  min-height: clamp(92px, 8vw, 135px);
  background: var(--df-paper);
}
.partners-heading {
  background: var(--df-surface);
  line-height: 1.45;
  text-align: center;
}
.partners-heading .public-eyebrow {
  font-size: 11px;
  color: var(--df-accent);
  font-weight: 600;
}
.partners-heading h2 {
  margin-top: 4px;
  font-size: clamp(14px, 1.2vw, 18px);
  font-weight: 600;
  letter-spacing: -0.04em;
}
.partner img {
  width: min(68%, 138px);
  height: clamp(28px, 3vw, 48px);
  object-fit: contain;
}
.partner-name {
  font-size: 14px;
  text-align: center;
  overflow-wrap: anywhere;
}
@media (max-width: 950px) {
  .partners-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
@media (max-width: 680px) {
  .partners-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .partners-heading,
  .partner {
    min-height: 76px;
  }
  .partners-heading h2 {
    font-size: 12px;
  }
  .partner img {
    width: 78%;
  }
}
</style>
