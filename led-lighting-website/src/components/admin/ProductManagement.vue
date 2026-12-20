<script setup lang="ts">
import AdminCollection from '@/components/common/admin/AdminCollection.vue'
import { productsAPI } from '@/api'
import { getFirstImageUrl } from '@/utils/image'
import { formatWithUnit } from '@/constants/units'

async function load(page: number, query: string) {
  const { data } = await productsAPI.getPaginated(page, 20, query)
  return {
    total: data.total,
    totalPages: data.totalPages,
    rows: data.data.map((p) => ({
      id: p.id,
      title: p.name,
      subtitle: p.modelName,
      image: p.images?.length ? getFirstImageUrl(p.images) : undefined,
      category: p.category,
      meta: p.power?.length ? formatWithUnit(p.power, 'power') : '—',
      value: p.lifespan ? p.lifespan.toLocaleString('ko-KR') + '시간' : '—',
      flag: [p.isFeatured ? '대표' : '', p.isNew ? '신제품' : ''].filter(Boolean).join(' · '),
    })),
  }
}
</script>
<template>
  <AdminCollection
    section="products"
    name="제품"
    placeholder="제품명 또는 모델명 검색"
    :columns="['제품명', '전력', '수명']"
    :load="load"
    :remove="productsAPI.delete"
  />
</template>
