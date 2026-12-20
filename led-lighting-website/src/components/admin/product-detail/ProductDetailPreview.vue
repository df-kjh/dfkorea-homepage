<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { Product } from '@/types'
import BaseModal from '@/components/common/BaseModal.vue'
import ProductDetailTemplate from '@/components/products/detail/ProductDetailTemplate.vue'
defineProps<{ modelValue: boolean; product: Product }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
const size = ref<'desktop' | 'mobile'>('desktop')
onMounted(() => {
  if (window.innerWidth < 640) size.value = 'mobile'
})
</script>
<template>
  <BaseModal
    :model-value="modelValue"
    title="제품 상세 미리보기"
    subtitle="저장 전 변경 사항을 확인하세요."
    width="1440px"
    max-width="96vw"
    max-height="94vh"
    :z-index="80"
    content-padding="p-0"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="detail-preview-toolbar" role="group" aria-label="미리보기 화면 너비">
      <button
        v-for="option in ['desktop', 'mobile'] as const"
        :key="option"
        :data-detail-preview-size="option"
        type="button"
        class="detail-button"
        :aria-pressed="size === option"
        @click="size = option"
      >
        {{ option === 'desktop' ? 'PC' : '모바일' }}
      </button>
      <span>미리보기에서는 견적 담기, 링크 이동, 사진 확대가 제한됩니다.</span>
    </div>
    <div class="detail-preview-scroll">
      <div
        data-detail-preview-canvas
        class="detail-preview-canvas"
        :style="{ width: size === 'mobile' ? '375px' : '100%' }"
      >
        <ProductDetailTemplate :product="product" preview />
      </div>
    </div>
  </BaseModal>
</template>
