<template>
  <header class="df-article-heading">
    <p class="df-article-category">{{ category }}</p>
    <h1>{{ title }}</h1>
    <div class="df-article-meta">
      <div>
        <span>{{ author }}</span
        ><time :datetime="createdAt">{{ formattedDate }}</time>
      </div>
      <div class="df-article-actions">
        <button type="button" @click="handleShare" aria-label="공유하기">
          <span class="material-symbols-outlined" aria-hidden="true">share</span></button
        ><button type="button" @click="handleBookmark" aria-label="북마크" title="북마크 안내">
          <span class="material-symbols-outlined" aria-hidden="true">bookmark</span>
        </button>
      </div>
    </div>
  </header>
</template>
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  title: string
  category: string
  author?: string
  createdAt: string
}>()

const emit = defineEmits<{
  share: []
  bookmark: []
}>()

const formattedDate = computed(() => {
  const date = new Date(props.createdAt)
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
})

const handleShare = () => {
  emit('share')
}

const handleBookmark = () => {
  emit('bookmark')
}
</script>

<style scoped>
.df-article-heading {
  max-width: 900px;
  --df-line: #ffffff40;
  --df-muted: #b9c7db;
}
.df-article-category {
  letter-spacing: 0.04em;
  margin-bottom: 12px;
  font-size: var(--df-font-label, 14px);
  color: var(--df-muted);
  overflow-wrap: anywhere;
}
.df-article-heading h1 {
  font-size: clamp(32px, 3.25vw, 54px);
  word-break: keep-all;
  text-wrap: balance;
  line-height: 1.28;
  letter-spacing: -0.06em;
  overflow-wrap: anywhere;
  font-weight: 600;
}
.df-article-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 25px;
  margin-top: 32px;
  padding: 16px 0 0;
  border-top: 1px solid var(--df-line);

  flex-wrap: wrap;
}
.df-article-meta > div:first-child {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  line-height: 1.8;
  font-size: var(--df-font-meta, 13px);
  color: var(--df-muted);
  min-width: 0;
  overflow-wrap: anywhere;
}
.df-article-meta time {
  color: var(--df-muted);
}
.df-article-actions {
  display: flex;
  gap: 8px;
}
.df-article-actions button {
  display: grid;
  place-items: center;
  width: 39px;
  height: 39px;
  border: 1px solid var(--df-line);
  border-radius: 50%;
  background: transparent;
  color: var(--df-muted);
}
.df-article-actions button:hover {
  background: #ffffff20;
  color: white;
}
.df-article-actions button:focus-visible {
  outline: 2px solid var(--df-accent);
  outline-offset: 4px;
}
.df-article-actions span {
  font-size: 18px;
}
@media (max-width: 640px) {
  .df-article-heading h1 {
    font-size: 32px;
  }

  .df-article-meta {
    margin-top: 25px;
    padding-block: 15px;
  }
  .df-article-meta > div:first-child {
    gap: 7px;
    flex-direction: column;
  }
}
</style>
