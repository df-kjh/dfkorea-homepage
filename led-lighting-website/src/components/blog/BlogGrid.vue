<script setup lang="ts">
import BlogCard from './BlogCard.vue'
import type { Post } from '@/types'
defineProps<{ posts: Post[]; loading?: boolean }>()
const emit = defineEmits<{ postClick: [post: Post] }>()
const handlePostClick = (post: Post) => emit('postClick', post)
</script>
<template>
  <div class="df-news-grid">
    <article v-for="post in posts" :key="post.id">
      <BlogCard :post="post" @click="handlePostClick" />
    </article>
  </div>
</template>
<style scoped>
.df-news-grid article {
  border-bottom: 1px solid var(--df-line);
}
</style>
