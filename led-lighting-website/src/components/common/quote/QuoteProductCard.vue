<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Product } from '@/types'
import { quoteProductPhoto } from '@/components/products/card-photos'
import QuoteIcon from './QuoteIcon.vue'

const props = defineProps<{ product: Product; selected: boolean }>()
defineEmits<{ pick: [product: Product] }>()
const photo = computed(() => quoteProductPhoto(props.product))
const brokenImage = ref<string>()
</script>

<template>
  <button
    type="button"
    class="product"
    :aria-label="
      [product.name, product.modelName, selected ? '담김' : '', '사양 선택']
        .filter(Boolean)
        .join(' ')
    "
    @click="$emit('pick', product)"
  >
    <span class="visual">
      <img
        v-if="photo && photo !== brokenImage"
        :src="photo"
        alt=""
        loading="lazy"
        @error="brokenImage = photo"
      />
      <span v-else class="missing-image">제품 사진 준비 중</span>
      <span v-if="selected" class="tag"><QuoteIcon name="Check" />담김</span>
    </span>
    <span class="caption">
      <span
        ><strong>{{ product.name }}</strong
        ><small>{{ product.modelName }}</small></span
      >
      <span class="add"><QuoteIcon name="Plus" /></span>
    </span>
  </button>
</template>

<style scoped>
.missing-image {
  display: grid;
  place-items: center;
  height: 100%;
  color: var(--muted);
  font-size: 14px;
}
.caption > span:first-child {
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
