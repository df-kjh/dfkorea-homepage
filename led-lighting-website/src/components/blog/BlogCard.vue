<script setup lang="ts">
import type { Post } from '@/types'
import { getImageUrl } from '@/utils/image'
const props = defineProps<{ post: Post }>()
const emit = defineEmits<{ click: [post: Post] }>()
function handleClick(event: MouseEvent) {
  // Ordinary clicks keep the list's view-count/navigation event. Modified clicks
  // must keep the real href's native new-tab/window behavior without side effects.
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  event.preventDefault()
  emit('click', props.post)
}
const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })
</script>
<template>
  <NuxtLink v-slot="{ href }" custom :to="`/blog/${post.id}`"
    ><a :href="href ?? `/blog/${post.id}`" class="df-news-card" @click="handleClick"
      ><div class="df-news-image">
        <img
          v-if="post.image"
          :src="getImageUrl(post.image)"
          :alt="post.title"
          loading="lazy"
        /><span v-else class="df-news-placeholder" aria-hidden="true">DF KOREA<br />NEWSROOM</span>
      </div>
      <div class="df-news-copy">
        <div class="df-news-meta">
          <span>{{ post.category }}</span
          ><time :datetime="post.createdAt">{{ formatDate(post.createdAt) }}</time>
        </div>
        <h3>{{ post.title }}</h3>
        <p class="df-news-excerpt">{{ post.excerpt }}</p>
      </div>
      <span class="df-news-arrow" aria-hidden="true">↗</span></a
    ></NuxtLink
  >
</template>
<style scoped>
.df-news-card {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 26%) minmax(0, 1fr) auto;
  gap: clamp(22px, 4vw, 74px);
  padding-block: clamp(24px, 2.4vw, 40px);
  text-decoration: none;
  color: var(--df-ink);
}
.df-news-image {
  aspect-ratio: 1.65;
  background: var(--df-surface);
  position: relative;
  overflow: hidden;
  display: grid;
  place-items: center;
}
.df-news-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s;
}
.df-news-card:hover img {
  transform: scale(1.035);
}
.df-news-placeholder {
  font-size: 14px;
  letter-spacing: 0.12em;
  line-height: 2;
  color: var(--df-muted);
}
.df-news-arrow {
  border: 1px solid var(--df-line);
  transition:
    color 0.2s,
    background 0.2s;
  border-radius: 50%;
  background: #ffffffeb;
  color: var(--df-text);
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  font-size: 20px;
}
.df-news-card:hover .df-news-arrow {
  background: var(--df-ink);
  color: white;
}
.df-news-meta > span {
  color: var(--df-accent);
  font-weight: 600;
}
.df-news-meta {
  display: flex;
  gap: 16px;
  font-size: var(--df-font-meta, 13px);
  color: var(--df-muted);
  flex-wrap: wrap;
  line-height: 1.8;
  overflow-wrap: anywhere;
}
.df-news-meta time {
  color: var(--df-muted);
}
.df-news-card h3 {
  font-size: clamp(23px, 2.05vw, 32px);
  word-break: keep-all;
  letter-spacing: -0.045em;
  line-height: 1.45;
  margin-top: 10px;
  overflow-wrap: anywhere;
  font-weight: 600;
}
.df-news-excerpt {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  line-height: 1.9;
  margin-top: 12px;
  font-size: var(--df-font-body, 16px);
  font-weight: var(--df-weight-body, 400);
  color: var(--df-muted);
  overflow-wrap: anywhere;
}
.df-news-card:focus-visible {
  outline: 2px solid var(--df-accent);
  outline-offset: 6px;
}
@media (max-width: 720px) {
  .df-news-card {
    display: block;
  }
  .df-news-arrow {
    display: none;
  }
  .df-news-card h3 {
    font-size: 23px;
  }
  .df-news-meta {
    margin-top: 19px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .df-news-image img {
    transition: none;
  }
}
</style>
