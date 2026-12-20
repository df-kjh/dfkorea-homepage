<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { productsAPI } from '@/api'
import type { Product } from '@/types'
import type { ProductFilterOptions } from '@/types/quote'
import { emptyFilters, type QuoteFilters } from '@/composables/quote-draft'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import QuoteProductCard from '@/components/common/quote/QuoteProductCard.vue'
import QuoteDialog from '@/components/common/quote/QuoteDialog.vue'
import QuoteIcon from '@/components/common/quote/QuoteIcon.vue'

const emit = defineEmits<{ custom: []; pick: [product: Product, filters: QuoteFilters] }>()
const { draft } = useQuoteDraft()
const inCart = computed(() => new Set(draft.items.map((item) => item.productId)))
const search = ref('')
const options = ref<ProductFilterOptions>({ categories: [], ...emptyFilters() })
const products = ref<Product[]>([]),
  total = ref(0),
  page = ref(1)
const loading = ref(false),
  loadingMore = ref(false),
  appendError = ref(''),
  error = ref(''),
  optionsError = ref(false)
const filterOpen = ref(false)
const fields = [
  ['power', '소비전력', 'W'],
  ['colorTemp', '색온도', 'K'],
  ['options', '옵션', ''],
  ['certifications', '인증', ''],
] as const
const clearFilters = () => ({
  power: '',
  colorTemp: '',
  options: '',
  certifications: '',
  category: '',
})
const filters = ref(clearFilters())
const temporary = ref(clearFilters())
const popular = ['몰드바', '벽부등', '주차장조명', '실내등', '가로등']
const indoor = new Set(['원형센서', '원형직부', '다운라이트', '엣지평판', '실내등', 'COB조명'])
const tabs = computed(() => [
  '',
  ...popular.filter((name) =>
    name === '실내등'
      ? options.value.categories.some((category) => indoor.has(category))
      : options.value.categories.includes(name),
  ),
])
const chips = computed(() =>
  [
    ...fields.map(([key, , unit]) => (filters.value[key] ? filters.value[key] + unit : '')),
    tabs.value.includes(filters.value.category) ? '' : filters.value.category,
  ].filter(Boolean),
)
const priority = [
  '몰드바',
  '벽부등',
  '원형센서',
  '주차장조명',
  '다운라이트',
  '엣지평판',
  '가로등',
  '원형직부',
]
function rank(p: Product) {
  // 같은 모델명이 다른 카테고리에서도 쓰인다. 순서만 조정하고 행의 실제 SKU와 사양은 합치지 않는다.
  if (p.category === '주차장조명' && !p.name.includes('디밍')) return 7
  if (p.category === '엣지평판' && !p.name.includes('1280*640')) return 10
  const i = priority.indexOf(p.category)
  return i < 0 ? 9 : i
}
const results = computed(() =>
  products.value.filter((p) => filters.value.category !== '실내등' || indoor.has(p.category)),
)
function openFilters() {
  temporary.value = { ...filters.value }
  filterOpen.value = true
}
function apply() {
  filters.value = { ...temporary.value }
  filterOpen.value = false
}
function reset() {
  search.value = ''
  filters.value = clearFilters()
}

function query() {
  const f = filters.value
  const values = emptyFilters()
  if (f.power) values.power = [Number(f.power)]
  if (f.colorTemp) values.colorTemp = [Number(f.colorTemp)]
  if (f.options) values.options = [f.options]
  if (f.certifications) values.certifications = [f.certifications]
  // 단위가 붙은 독립적인 소비전력만 필터로 해석한다. DF-MOL-40처럼 모델에 속하는 숫자는 그대로 보낸다.
  const text = search.value
    .trim()
    .replace(/(?:^|\s)(\d{1,6}(?:\.\d+)?)\s*w(?=\s|$)/i, (match: string, power: string) => {
      if (!Number(power) || (f.power && Number(f.power) !== Number(power))) return match
      values.power = [Number(power)]
      return ' '
    })
    .trim()
  // 검색에 표시용 명칭을 사용해도 운영 카탈로그의 표준 제품명으로 찾는다.
  return {
    text: text.replaceAll('주차장등', '주차장조명').replace(/원형\s*(센서|직부)등/, '원형$1'),
    category: f.category === '실내등' ? '' : f.category,
    values,
  }
}
let generation = 0,
  debounce: ReturnType<typeof setTimeout> | undefined,
  disposed = false
async function fetchProducts(append = false) {
  if (append && (loading.value || loadingMore.value)) return
  const request = ++generation
  loading.value = !append
  loadingMore.value = append
  error.value = ''
  appendError.value = ''
  try {
    const { text, category, values } = query()
    const { data } = await productsAPI.getPaginated(
      append ? page.value + 1 : 1,
      36,
      text,
      category,
      values,
    )
    if (request !== generation || disposed) return
    // 첫 화면 우선순위를 적용하되 더 보기로 받은 페이지를 중간에 끼워 넣지 않는다.
    products.value = append
      ? [...products.value, ...data.data]
      : [...data.data].sort((a, b) => rank(a) - rank(b))
    total.value = data.total
    page.value = data.page
  } catch {
    if (request === generation && !disposed) {
      const message = '제품을 불러오지 못했습니다. 다시 시도해 주세요.'
      if (append) appendError.value = message
      else error.value = message
    }
  } finally {
    if (request === generation && !disposed) {
      loading.value = false
      loadingMore.value = false
    }
  }
}
async function loadOptions() {
  try {
    const { data } = await productsAPI.getFilterOptions()
    if (!disposed) {
      options.value = data
      optionsError.value = false
    }
  } catch {
    if (!disposed) optionsError.value = true
  }
}
watch(
  [search, filters],
  () => {
    ++generation
    loading.value = true
    loadingMore.value = false
    appendError.value = ''
    clearTimeout(debounce)
    debounce = setTimeout(() => fetchProducts(), 300)
  },
  { deep: true },
)
onMounted(() => {
  void fetchProducts()
  void loadOptions()
})
onBeforeUnmount(() => {
  disposed = true
  ++generation
  clearTimeout(debounce)
})
defineExpose({ isFiltering: () => filterOpen.value })
</script>

<template>
  <div class="searchrow">
    <label class="search"
      ><QuoteIcon name="Search" /><input
        v-model="search"
        type="search"
        maxlength="200"
        placeholder="제품명, 모델명, 40W 등 검색"
        aria-label="제품 검색"
    /></label>
    <button type="button" class="filter" :class="{ active: chips.length }" @click="openFilters">
      <QuoteIcon name="SlidersHorizontal" />필터 {{ chips.length || '' }}
    </button>
  </div>
  <div class="tabs" role="group" aria-label="제품 분류">
    <button
      v-for="category in tabs"
      :key="category"
      type="button"
      :aria-pressed="filters.category === category"
      @click="filters.category = category"
    >
      {{ category === '주차장조명' ? '주차장등' : category || '전체' }}
    </button>
  </div>
  <div v-if="chips.length" class="row filterline">
    <span>{{ chips.join(' · ') }}</span>
    <button type="button" class="link" @click="filters = clearFilters()">필터 초기화</button>
  </div>
  <p v-if="optionsError" class="row" role="alert">
    검색 조건을 불러오지 못했습니다.<button type="button" class="link" @click="loadOptions">
      다시 불러오기
    </button>
  </p>
  <div v-if="loading" role="status" class="zero">제품을 불러오는 중…</div>
  <div v-else-if="error" class="zero" role="alert">
    <p>{{ error }}</p>
    <button type="button" class="secondary" @click="fetchProducts()">다시 시도</button>
  </div>
  <template v-else>
    <div class="grid">
      <QuoteProductCard
        v-for="product in results"
        :key="product.id"
        :product="product"
        :selected="inCart.has(product.id)"
        @pick="emit('pick', $event, query().values)"
      />
    </div>
    <div v-if="products.length < total || appendError" class="more" :aria-busy="loadingMore">
      <p v-if="appendError" class="error" role="alert">{{ appendError }}</p>
      <button class="secondary" type="button" :disabled="loadingMore" @click="fetchProducts(true)">
        {{ loadingMore ? '제품을 더 불러오는 중…' : appendError ? '다시 시도' : '제품 더 보기' }}
      </button>
    </div>
    <div v-else-if="!results.length" class="zero">
      <QuoteIcon name="Search" />
      <h3>일치하는 제품이 없습니다</h3>
      <button type="button" class="link" @click="reset">전체 제품 보기</button>
      <button class="secondary" type="button" @click="emit('custom')">직접 요청하기</button>
    </div>
  </template>
  <QuoteDialog v-if="filterOpen" title="상세 필터" @close="filterOpen = false">
    <div class="fields">
      <label v-for="[key, title, unit] in fields" :key="key"
        >{{ title }}
        <select v-model="temporary[key]">
          <option value="">전체</option>
          <option v-for="value in options[key]" :key="value" :value="String(value)">
            {{ value }}{{ unit }}
          </option>
        </select>
      </label>
      <label
        >전체 제품 분류
        <select v-model="temporary.category">
          <option value="">전체</option>
          <option v-if="tabs.includes('실내등') && !options.categories.includes('실내등')">
            실내등
          </option>
          <option v-for="category in options.categories" :key="category">{{ category }}</option>
        </select>
      </label>
    </div>
    <template #footer>
      <div class="row">
        <button type="button" class="secondary" @click="temporary = clearFilters()">초기화</button>
        <button type="button" class="primary" @click="apply">필터 적용</button>
      </div>
    </template>
  </QuoteDialog>
</template>
<style scoped>
.more {
  margin-top: 24px;
  display: grid;
  gap: 8px;
}
</style>
