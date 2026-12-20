<script setup lang="ts">
import PublicPageHeader from '@/components/common/site/PublicPageHeader.vue'
interface Props {
  title?: string
  subtitle?: string
}

withDefaults(defineProps<Props>(), {
  title: '회사 소식',
  subtitle: '',
})
</script>

<template>
  <PublicPageHeader
    label="Newsroom"
    image="/videos/light-space.jpg"
    :title="title"
    :description="subtitle"
  />
</template>
<style scoped></style>
