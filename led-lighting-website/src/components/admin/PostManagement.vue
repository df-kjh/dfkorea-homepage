<script setup lang="ts">
import AdminCollection from '@/components/common/admin/AdminCollection.vue'
import { postsAPI } from '@/api'
import { getImageUrl } from '@/utils/image'
import { formatDate } from '@/utils/date'
import AiPostGeneratorButton from './AiPostGeneratorButton.vue'

async function load(page: number, query: string) {
  const { data } = await postsAPI.getPaginated(page, 20, query)
  return {
    total: data.total,
    totalPages: data.totalPages,
    rows: data.data.map((post) => ({
      id: post.id,
      title: post.title,
      subtitle: post.excerpt,
      image: post.image ? getImageUrl(post.image) : undefined,
      category: post.category,
      meta: (post.views || 0).toLocaleString('ko-KR'),
      value: formatDate(post.createdAt),
    })),
  }
}
</script>
<template>
  <AdminCollection
    section="posts"
    name="소식"
    placeholder="게시글 검색"
    :columns="['제목', '조회 수', '등록일']"
    :load="load"
    :remove="postsAPI.delete"
  >
    <template #tools="{ refresh }">
      <AiPostGeneratorButton label="산업동향 AI 생성" @success="refresh" />
      <AiPostGeneratorButton type="productNews" label="제품소식 AI 생성" @success="refresh" />
    </template>
  </AdminCollection>
</template>
