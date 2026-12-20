<script setup lang="ts">
interface Stat {
  value: string
  label: string
  icon?: string
  description?: string
}
withDefaults(defineProps<{ stats?: Stat[] }>(), {
  stats: () => [
    { value: '10+', label: '회사 설립', icon: 'business' },
    { value: '30+', label: '다양한 제품군', icon: 'category' },
    { value: '50+', label: '인증', icon: 'verified' },
    { value: '300+', label: '설치 현장', icon: 'construction' },
  ],
})
// The user requested the original homepage figures and labels verbatim.
// Keep them visible in SSR instead of restoring the previous zero-first count animation.
</script>
<template>
  <section class="home-facts" aria-label="디에프코리아 소개">
    <div class="public-container">
      <dl class="facts-grid">
        <div v-for="stat in stats" :key="stat.label" class="fact">
          <dt>{{ stat.label }}</dt>
          <dd>{{ stat.value.replace(/\+$/, '') }}<span v-if="stat.value.endsWith('+')">+</span></dd>
          <dd v-if="stat.description" class="fact-note">{{ stat.description }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
<style scoped>
.home-facts {
  background: var(--df-paper);
  padding-block: clamp(48px, 6vw, 100px);
}
.facts-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  row-gap: 34px;
  margin: 0;
  color: var(--df-ink);
}
.fact {
  display: flex;
  flex-direction: column;
  align-items: center;
  border-left: 1px solid var(--df-line);
  letter-spacing: -0.025em;
  text-align: center;
}
.fact:first-child {
  border: 0;
}
.fact dt {
  margin-top: 12px;
  color: var(--df-muted);
  font-size: clamp(14px, 1.25vw, 18px);
  font-weight: 500;
}
.fact dd:first-of-type {
  order: -1;
  font-size: clamp(44px, 5.45vw, 88px);
  font-weight: 550;
  line-height: 1;
  letter-spacing: -0.06em;
}
.fact dd span {
  color: var(--df-accent);
  font-size: 0.65em;
  vertical-align: top;
  margin-left: 0.1em;
}
.fact-note {
  font-size: 14px;
  overflow-wrap: anywhere;
}
@media (max-width: 640px) {
  .facts-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .fact:nth-child(odd) {
    border: 0;
  }
}
</style>
