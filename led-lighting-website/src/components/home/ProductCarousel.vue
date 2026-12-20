<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import ProductCard from '@/components/products/ProductCard.vue'
import PublicAction from '@/components/common/site/PublicAction.vue'
import type { Product } from '@/types'

interface Props {
  products: Product[]
  title?: string
  subtitle?: string
}
const props = withDefaults(defineProps<Props>(), {
  title: '주요 제품',
  subtitle: 'SELECTED PRODUCTS',
})
const emit = defineEmits<{ productClick: [product: Product] }>()
const scrollContainer = ref<HTMLElement | null>(null)
const canScrollLeft = ref(false)
const canScrollRight = ref(false)
let observer: ResizeObserver | null = null
let disposed = false

function checkScroll() {
  if (!scrollContainer.value || disposed) return
  const { scrollLeft, scrollWidth, clientWidth } = scrollContainer.value
  canScrollLeft.value = scrollLeft > 2
  canScrollRight.value = scrollLeft < scrollWidth - clientWidth - 2
}
function scroll(direction: 'left' | 'right') {
  if (!scrollContainer.value) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const track = scrollContainer.value
  const first = track.firstElementChild
  if (!first) return
  const step =
    first.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0)
  track.scrollBy({
    left: (direction === 'left' ? -1 : 1) * step,
    behavior: reduced ? 'auto' : 'smooth',
  })
}
onMounted(() => {
  checkScroll()
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(checkScroll)
    if (scrollContainer.value) observer.observe(scrollContainer.value)
  }
})
watch(
  () => props.products,
  async () => {
    await nextTick()
    checkScroll()
  },
)
onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <section class="home-products" aria-labelledby="home-products-title">
    <div class="public-container">
      <div class="products-heading">
        <div>
          <p v-if="subtitle" class="public-eyebrow">{{ subtitle }}</p>
          <h2 id="home-products-title">{{ title }}</h2>
        </div>
        <PublicAction to="/products" variant="text"
          >전체 제품 보기 <span aria-hidden="true">↗</span></PublicAction
        >
      </div>
      <div ref="scrollContainer" class="products-track" @scroll.passive="checkScroll">
        <article v-for="product in products" :key="product.id" class="product-slide">
          <ProductCard :product="product" @click="emit('productClick', $event)" />
        </article>
      </div>

      <div class="products-navigation">
        <PublicAction
          variant="outline"
          class="products-arrow"
          aria-label="이전 제품 보기"
          :disabled="!canScrollLeft"
          @click="scroll('left')"
          ><span aria-hidden="true">←</span></PublicAction
        >
        <PublicAction
          variant="outline"
          class="products-arrow"
          aria-label="다음 제품 보기"
          :disabled="!canScrollRight"
          @click="scroll('right')"
          ><span aria-hidden="true">→</span></PublicAction
        >
      </div>
    </div>
  </section>
</template>

<style scoped>
.home-products {
  padding-block: clamp(64px, 8vw, 128px);
  background: var(--df-paper);
}
.products-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: clamp(26px, 3.2vw, 52px);
  flex-wrap: wrap;
}
.products-heading h2 {
  font-size: clamp(32px, 3.4vw, 60px);
  letter-spacing: -0.055em;
  line-height: 1.24;
  margin-top: 16px;
  font-weight: 600;
}
.products-track {
  display: flex;
  gap: 24px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 8px;
  scrollbar-width: none;
  padding: 8px;
  margin: -8px;
}
.product-slide {
  min-width: 0;
  flex: 0 0 calc((100% - 48px) / 3);
  scroll-snap-align: start;
}
.products-navigation {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 36px;
}
.products-navigation:not(:has(button:enabled)) {
  display: none;
}
.products-navigation:before {
  content: '';
  flex: 1;
  background: var(--df-line);
  height: 1px;
  margin-right: 16px;
}
.products-navigation :deep(.products-arrow) {
  border-color: var(--df-line);
  width: 48px;
  height: 48px;
  padding: 0;
  justify-content: center;
}
@media (max-width: 900px) {
  .product-slide {
    flex-basis: calc((100% - 24px) / 2);
  }
}
@media (max-width: 600px) {
  .product-slide {
    flex-basis: 90%;
  }
  .products-track {
    gap: 16px;
  }
  .products-heading :deep(.public-action) {
    gap: 12px;
    font-size: 14px;
  }
}
</style>
