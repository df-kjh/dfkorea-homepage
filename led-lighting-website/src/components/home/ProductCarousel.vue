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
    <div class="public-container products-layout">
      <div class="products-heading">
        <div>
          <p v-if="subtitle" class="public-eyebrow">{{ subtitle }}</p>
          <h2 id="home-products-title">{{ title }}</h2>
        </div>
        <PublicAction to="/products" variant="text"
          >전체 제품 보기 <span aria-hidden="true">↗</span></PublicAction
        >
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
      <div ref="scrollContainer" class="products-track" @scroll.passive="checkScroll">
        <article v-for="product in products" :key="product.id" class="product-slide">
          <ProductCard :product="product" @click="emit('productClick', $event)" />
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.home-products {
  padding-block: clamp(72px, 9vw, 150px);
  background: var(--df-paper);
}
.products-layout {
  display: grid;
  grid-template-columns: 24% minmax(0, 1fr);
  align-items: start;
}
.products-heading h2 {
  font-size: clamp(32px, 3.75vw, 64px);
  letter-spacing: -0.06em;
  line-height: 1.22;
  margin: 16px 0 24px;
  font-weight: 580;
}
.products-track {
  display: flex;
  gap: clamp(16px, 1.8vw, 32px);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 8px;
  scrollbar-width: none;
  padding: 8px;
  margin: -8px calc(-1 * var(--df-gutter)) -8px -8px;
  padding-right: var(--df-gutter);
}
.product-slide {
  min-width: 0;
  flex: 0 0 41%;
  scroll-snap-align: start;
}
.products-navigation {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: clamp(32px, 4vw, 72px);
}
.products-navigation:not(:has(button:enabled)) {
  display: none;
}
.products-navigation :deep(.products-arrow) {
  width: 48px;
  height: 48px;
  padding: 0;
  border-radius: 50%;
  justify-content: center;
}
.products-navigation :deep(.products-arrow span) {
  font-size: 22px;
}
@media (max-width: 980px) {
  .products-layout {
    display: block;
  }
  .products-heading {
    display: flex;
    align-items: end;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 16px;
    margin-bottom: 34px;
  }
  .products-heading h2 {
    margin-bottom: 0;
  }
  .products-navigation {
    margin-top: 0;
  }
  .product-slide {
    flex-basis: 46%;
  }
}
@media (max-width: 620px) {
  .products-layout {
    position: relative;
    padding-bottom: 76px;
  }
  .products-navigation {
    position: absolute;
    bottom: 0;
    left: var(--df-gutter);
  }
  .product-slide {
    flex-basis: 84%;
  }
  .products-heading :deep(.public-action) {
    gap: 10px;
    font-size: 14px;
  }
}
</style>
