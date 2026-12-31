<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronRight, ZoomIn } from 'lucide-vue-next'
import type { Product, ProductDetailImage } from '@/types'
import { productCertificationLabels } from '@/components/products/presentation'
import ProductDetailPhoto from '@/components/products/ProductDetailPhoto.vue'
import DetailVariants from '../DetailVariants.vue'
import CatalogDimming from './CatalogDimming.vue'
import CatalogHeroPhoto from './CatalogHeroPhoto.vue'
import CatalogJourney from './CatalogJourney.vue'
import CatalogQuote from './CatalogQuote.vue'
import type { Story } from './catalog'

const props = defineProps<{
  product: Product
  story: Story
  registeredImages: ProductDetailImage[]
}>()
defineEmits<{ zoom: [url: string] }>()

const name = computed(() => (props.story.key === 'edge' ? '엣지평판 1280×320' : props.story.name))
const mode = ref<string>()
const nav = computed(() => [
  { id: 'space', label: '설치 공간' },
  { id: 'design', label: '제품 구조' },
  ...(props.story.dimming ? [{ id: 'dimming', label: '디밍' }] : []),
  { id: 'specs', label: '상세 사양' },
])
const optionsTitle = computed(() => {
  if (props.story.key === 'wall') return '센서 설정'
  if (props.story.key === 'edge') return '전력별 구성'
  return '제품 구성'
})
const specs = computed(() => {
  const rows = [...props.story.specs]
  const certificates = productCertificationLabels(props.product)
  // The wall example describes the M/W model, while the API record groups multiple types.
  // Panel model codes can span different sizes, so those tables use dimensions instead.
  const model = props.story.key === 'wall' ? props.story.variant : props.product.modelName
  if (
    model &&
    !props.story.scope.includes(model) &&
    !props.story.feature.some(([src]) => src === 'sizes')
  ) {
    rows.unshift(['모델명', model])
  }
  if (certificates.length) rows.push(['인증', certificates.join(' · ')])
  return rows
})
// Keep legacy image links working, but don't republish the superseded stair sign or
// distorted cleanroom overview in the customer-facing gallery.
const showOriginals = computed(
  () => props.registeredImages.length > 0 && !['p09', 'p12'].includes(props.story.key),
)

const plates = computed(() => {
  // For T-bar panels, compare the actual dimensions and not the nominal grid size.
  const sizes =
    props.story.sizes ??
    ([
      [1280, 180],
      [1280, 320],
      [1280, 640],
    ] as const)
  const actual = props.story.specs
    .find(([key]) => key === '크기')?.[1]
    .replaceAll(',', '')
    .split(' × ')
    .map((value) => parseFloat(value))
  const longest = Math.max(...sizes.map(([w]) => w))
  const tallest = Math.max(...sizes.map(([, h]) => h))
  return sizes.map(([w, h]) => ({
    label: w + ' × ' + h + ' mm',
    current: actual?.[0] === w && actual?.[1] === h,
    style: {
      aspectRatio: w + '/' + h,
      width: (w / longest) * 100 + '%',
      maxWidth: (w / tallest) * 155 + 'px',
    },
  }))
})

const root = ref<HTMLElement>()
const rail = ref<HTMLElement>()
const hero = ref<HTMLElement>()
const active = ref('')
let frame = 0
let observer: ResizeObserver | undefined
function paint() {
  frame = 0
  if (!root.value || !hero.value || !rail.value) return
  const header = rail.value.getBoundingClientRect().bottom
  const viewport = window.innerHeight
  const mark = header + (viewport - header) * 0.38
  const bounds = root.value.getBoundingClientRect()
  const first = hero.value.getBoundingClientRect()
  const travel = Math.min(1, Math.max(0, (header - first.top) / Math.max(first.height, 1)))
  const progress = Math.max(0, Math.min(1, -bounds.top / Math.max(1, bounds.height - viewport)))
  active.value =
    nav.value.find((link) => {
      const rect = document.getElementById(link.id)?.getBoundingClientRect()
      return rect && rect.top <= mark && rect.bottom > mark
    })?.id || ''
  rail.value.style.setProperty('--read', String(progress))
  hero.value.style.setProperty('--travel', String(travel))
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(paint)
}
onMounted(() => {
  paint()
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    observer = new ResizeObserver(schedule)
    observer.observe(root.value)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', schedule)
  window.removeEventListener('resize', schedule)
  observer?.disconnect()
  if (frame) cancelAnimationFrame(frame)
})
</script>

<template>
  <article ref="root" class="catalog-detail" :data-key="story.key">
    <nav ref="rail" class="rail" aria-label="제품 안내">
      <div class="frame rail-inner">
        <a class="rail-name" href="#hero">{{ name }}</a>
        <a
          v-for="item in nav"
          :key="item.id"
          class="rail-link"
          :href="'#' + item.id"
          :aria-current="active === item.id ? 'location' : undefined"
          >{{ item.label }}</a
        >
        <a href="#quote" class="rail-quote">견적 담기</a>
      </div>
    </nav>
    <section id="hero" ref="hero">
      <div class="hero-title">
        <h1>{{ name }}</h1>
        <p>{{ story.tagline }}</p>
      </div>
      <div id="stage">
        <button
          type="button"
          class="heroShot"
          aria-label="제품 사진 확대"
          @click="$emit('zoom', story.front)"
        >
          <CatalogHeroPhoto :story="story" />
        </button>
      </div>
    </section>
    <CatalogJourney :story="story" />
    <section id="design" class="frame section">
      <h2>{{ story.focus }}</h2>
      <div id="featureRows">
        <article v-for="[src, heading, body] in story.feature" :key="heading">
          <div v-if="src === 'sizes'" class="plates" aria-label="같은 축척의 평판 크기 비교">
            <div
              v-for="plate in plates"
              :key="plate.label"
              :aria-current="plate.current || undefined"
            >
              <i :style="plate.style"></i><span>{{ plate.label }}</span>
            </div>
          </div>
          <button
            v-else
            type="button"
            class="macro"
            :aria-label="heading + ' 사진 확대'"
            @click="$emit('zoom', src)"
          >
            <ProductDetailPhoto :src :alt="heading" loading="lazy" />
            <span><ZoomIn :size="20" aria-hidden="true" /></span>
          </button>
          <div class="text">
            <h3>{{ heading }}</h3>
            <p>{{ body }}</p>
          </div>
        </article>
      </div>
    </section>
    <CatalogDimming v-if="story.dimming" :story="story" @mode="mode = $event" />
    <section id="specs" class="frame section">
      <div class="text">
        <h2>상세 사양</h2>
        <p>{{ story.scope }}</p>
        <DetailVariants :product="product" :preview="false" />
      </div>
      <dl class="detail-spec-table">
        <div v-for="[term, value] in specs" :key="term">
          <dt>{{ term }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
      <template v-if="story.variants.length">
        <h3>{{ optionsTitle }}</h3>
        <dl class="detail-spec-table">
          <div v-for="[term, value, detail] in story.variants" :key="term">
            <dt>{{ term }}</dt>
            <dd>
              {{ value }}<span>{{ detail }}</span>
            </dd>
          </div>
        </dl>
      </template>
      <details v-if="showOriginals" class="resources">
        <summary>제품 원본 사진</summary>
        <div class="registered" aria-label="원본 제품 이미지 확대">
          <button
            v-for="(image, index) in registeredImages"
            :key="index"
            type="button"
            data-image
            :aria-label="image.alt + ' 크게 보기'"
            @click="$emit('zoom', image.url)"
          >
            <img :src="image.url" :alt="image.alt" loading="lazy" />
          </button>
        </div>
      </details>
    </section>
    <CatalogQuote :product="product" :story="story" :mode="mode" />
    <section class="frame section">
      <div class="related-heading">
        <h2>다른 제품 둘러보기</h2>
        <NuxtLink to="/products">제품 목록 <ChevronRight :size="17" aria-hidden="true" /></NuxtLink>
      </div>
      <div class="related">
        <NuxtLink v-for="item in story.related" :key="item.id" :to="'/products/' + item.id">
          <img :src="item.front" alt="" loading="lazy" /><span
            >{{ item.name }}<small>{{ item.tagline }}</small></span
          >
          <ChevronRight :size="20" aria-hidden="true" />
        </NuxtLink>
      </div>
    </section>
  </article>
</template>

<style scoped src="./catalog-detail.css"></style>
