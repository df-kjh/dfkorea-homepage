<script setup lang="ts">
import AdminCollection from '@/components/common/admin/AdminCollection.vue'
import { certificatesAPI } from '@/api'
import { getImageUrl } from '@/utils/image'
import { formatDate } from '@/utils/date'

async function load(_page: number, query: string, group: string) {
  const { data } = await certificatesAPI.getAll()
  const categories = Array.from(new Set(data.map((c) => c.category || '기타'))).sort()
  const rows = data
    .filter(
      (c) =>
        (!group || (c.category || '기타') === group) &&
        [c.name, c.issuingOrganization].some((text) =>
          text?.toLowerCase().includes(query.toLowerCase()),
        ),
    )
    .map((c) => ({
      id: c.id,
      title: c.name,
      subtitle: c.issuingOrganization,
      image: c.markImage ? getImageUrl(c.markImage) : undefined,
      category: c.category || '기타',
      meta: c.certificatePdf ? '등록됨' : '미등록',
      value: formatDate(c.createdAt),
    }))
  return { categories, total: rows.length, totalPages: 1, rows }
}
</script>
<template>
  <AdminCollection
    section="certificates"
    name="인증서"
    placeholder="인증서명 또는 발급기관 검색"
    :columns="['인증서명', 'PDF', '등록일']"
    :load="load"
    :remove="certificatesAPI.delete"
  />
</template>
