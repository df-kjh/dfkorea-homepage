<template>
  <figure class="df-article-hero">
    <img v-if="image" :src="image" :alt="title" />
    <div v-else class="df-article-hero__empty"><span>DF KOREA</span><span>NEWSROOM</span></div>
  </figure>
</template>
<script setup lang="ts">
defineProps<{
  image?: string
  title: string
}>()
</script>

<style scoped>
.df-article-hero {
  grid-column: 2;
  grid-row: 1 / 3;
  aspect-ratio: 1.42;
  width: 100%;
  margin: 0;
  overflow: hidden;
  background: var(--df-surface);
}
.df-article-hero img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.df-article-hero__empty {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 35px;
  color: var(--df-muted);
  letter-spacing: 0.18em;
  font-size: var(--df-font-meta, 13px);
}
@media (max-width: 800px) {
  .df-article-hero {
    grid-area: auto;
    aspect-ratio: 1.5;
  }
  .df-article-hero__empty {
    gap: 16px;
  }
}
</style>
