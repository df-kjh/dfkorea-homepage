<script setup lang="ts">
import { computed } from 'vue'
import ProductBadge from '@/components/common/ProductBadge.vue'
import type { Product } from '@/types'
import { getFirstImageUrl } from '@/utils/image'
import { MOLDBAR_ANGLE_PHOTO, MOLDBAR_PRESET_ID } from './moldbar'
import { productCardSummary, productCertificationLabels } from './presentation'
const props = defineProps<{ product: Product }>()
const emit = defineEmits<{ click: [product: Product] }>()
const showMoldbarPhoto = computed(() => {
  const { id, detailContent } = props.product
  // 버전만 저장된 초기 상태는 기본 상세로 취급하고, 관리자 편집 시 등록 사진을 유지한다.
  return (
    id === MOLDBAR_PRESET_ID && Object.keys(detailContent ?? {}).every((key) => key === 'version')
  )
})
function handleClick(event: MouseEvent) {
  // Parent-owned selection preserves quote/home/list navigation on an ordinary
  // click. Modified activation belongs to the real anchor (new tab/window).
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
  emit('click', props.product)
}
</script>
<template>
  <NuxtLink v-slot="{ href }" custom :to="`/products/${product.id}`">
    <a :href="href ?? `/products/${product.id}`" class="df-product-card" @click="handleClick">
      <div class="df-product-card__image">
        <img
          :class="{ 'df-product-card__moldbar': showMoldbarPhoto }"
          :src="showMoldbarPhoto ? MOLDBAR_ANGLE_PHOTO : getFirstImageUrl(product.images)"
          :alt="product.name"
          loading="lazy"
        />
        <div class="df-product-card__badges">
          <ProductBadge v-if="product.isNew" type="new" /><ProductBadge
            v-if="product.isFeatured"
            class="df-product-card__featured"
            type="main"
          />
        </div>
        <span class="df-product-card__arrow" aria-hidden="true">↗</span>
      </div>
      <div class="df-product-card__copy">
        <p class="df-product-card__category">{{ product.category }}</p>
        <h3>{{ product.variantGroup?.name || product.name }}</h3>
        <p v-if="product.variantGroup" class="df-product-card__variants">
          {{ product.variantGroup.variants.map((variant) => variant.label).join(' / ') }}
        </p>
        <p v-if="product.variantGroup" class="df-product-card__selection">
          표시 사양 · {{ product.name }}
        </p>
        <p class="df-product-card__model">{{ product.modelName }}</p>
        <p class="df-product-card__spec">{{ productCardSummary(product) }}</p>
        <p v-if="productCertificationLabels(product).length" class="df-product-card__certs">
          인증 표기 · {{ productCertificationLabels(product).join(' / ') }}
        </p>
      </div>
    </a>
  </NuxtLink>
</template>
<style scoped>
.df-product-card {
  display: block;
  color: var(--df-ink);
  min-width: 0;
}
.df-product-card__image {
  position: relative;
  aspect-ratio: 1.43;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--df-surface);
  overflow: hidden;
}
.df-product-card__image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  padding: 0;
  mix-blend-mode: multiply;
  transition: transform 0.35s;
}
.df-product-card__image .df-product-card__moldbar {
  object-fit: contain;
  object-position: center;
  box-sizing: border-box;
  padding: 3%;
}
.df-product-card:hover img {
  transform: scale(1.03);
}
.df-product-card__badges {
  position: absolute;
  top: 14px;
  left: 14px;
  display: flex;
  gap: 6px;
}
.df-product-card__arrow {
  position: absolute;
  bottom: 16px;
  right: 16px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  background: #ffffffd9;
  border-radius: 50%;
  font-size: 19px;
}
.df-product-card:hover .df-product-card__arrow {
  background: var(--df-accent);
  color: white;
  border-color: transparent;
}
.df-product-card__badges > :deep(div) {
  background: var(--df-ink);
  border-radius: 2px;
}
:global(.public-site.is-home .df-product-card__featured) {
  display: none;
}
.df-product-card__copy {
  padding-top: 16px;
}
.df-product-card__category {
  font-size: var(--df-font-label, 14px);
  color: var(--df-accent);
  overflow-wrap: anywhere;
  margin-bottom: 5px;
}
.df-product-card h3 {
  font-size: 23px;
  font-weight: 600;
  letter-spacing: -0.045em;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.df-product-card__model {
  font-size: var(--df-font-meta, 13px);
  color: var(--df-muted);
  margin-top: 12px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
.df-product-card__variants {
  margin-top: 10px;
  font-size: var(--df-font-body, 16px);
  font-weight: 600;
  color: var(--df-muted);
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.df-product-card__selection {
  margin-top: 10px;
  font-size: var(--df-font-meta, 13px);
  color: var(--df-muted);
  line-height: 1.65;
  overflow-wrap: anywhere;
}
.df-product-card__spec {
  font-size: var(--df-font-body, 16px);
  font-weight: var(--df-weight-body, 400);
  color: var(--df-muted);
  overflow-wrap: anywhere;
  margin-top: 8px;
  line-height: 1.8;
}
.df-product-card__certs {
  font-size: var(--df-font-meta, 13px);
  color: var(--df-muted);
  overflow-wrap: anywhere;
  margin-top: 8px;
  line-height: 1.7;
}
.df-product-card:focus-visible {
  outline: 2px solid var(--df-accent);
  outline-offset: 6px;
}
@media (max-width: 640px) {
  .df-product-card h3 {
    font-size: 22px;
  }
  .df-product-card__image {
    aspect-ratio: 1.35;
  }
}
@media (prefers-reduced-motion: reduce) {
  .df-product-card__image img {
    transition: none;
  }
}
</style>
