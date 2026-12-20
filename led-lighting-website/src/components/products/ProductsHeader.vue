<script setup lang="ts">
import { ref, watch } from 'vue'
import SearchBar from '@/components/common/SearchBar.vue'
import ProductFilterPopover from './ProductFilterPopover.vue'
import type { ProductFilters, ProductFilterOptions } from '@/types/quote'

interface Props {
  category?: string
  totalItems?: number
  loading?: boolean
  fetchError?: boolean
  searchQuery?: string
  filters: ProductFilters
  filterOptions: ProductFilterOptions
}

const props = withDefaults(defineProps<Props>(), {
  category: '전체',
  totalItems: 0,
  searchQuery: '',
})

const emit = defineEmits<{
  reset: []
  search: [query: string]
  applyFilters: [filters: ProductFilters]
}>()

const localSearchQuery = ref(props.searchQuery)

watch(
  () => props.searchQuery,
  (newVal) => {
    localSearchQuery.value = newVal
  },
)

const handleSearch = (query: string) => {
  emit('search', query)
}
</script>

<template>
  <div v-bind="$attrs" class="df-products-header">
    <div class="df-collection-total">
      <p aria-live="polite" aria-atomic="true">
        {{ category }}
        <span v-if="loading">검색 중…</span>
        <span v-else-if="fetchError">검색 실패</span>
        <template v-else
          ><strong>{{ totalItems }}</strong
          >개</template
        >
      </p>
      <button
        v-if="
          category !== '전체' ||
          searchQuery ||
          Object.values(filters).some((values) => values.length)
        "
        type="button"
        @click="emit('reset')"
      >
        검색 조건 초기화
      </button>
    </div>
    <div class="products-search">
      <SearchBar
        v-model="localSearchQuery"
        class="products-search__input"
        max-width="max-w-none"
        placeholder="제품명 또는 모델명 검색"
        :debounce-ms="300"
        @search="handleSearch"
      /><ProductFilterPopover
        :model-value="filters"
        :options="filterOptions"
        @apply="emit('applyFilters', $event)"
      />
    </div>
  </div>
</template>
<style scoped>
.df-products-header,
.df-collection-total,
.products-search {
  display: flex;
  align-items: center;
  gap: 12px;
}
.df-products-header {
  justify-content: space-between;
  padding-block: 22px;
}
.products-search {
  width: min(50%, 510px);
  flex-shrink: 0;
}
.products-search__input {
  flex: 1;
  min-width: 0;
  border-radius: var(--df-radius);
  border-color: var(--df-line);
  height: 48px;
  background: var(--df-surface);
}
.products-search :deep(.product-filter-trigger) {
  height: 48px;
  border-radius: var(--df-radius);
}
.df-collection-total {
  flex-wrap: wrap;
  font-size: var(--df-font-control);
  font-weight: 600;
  letter-spacing: -0.025em;
}
.df-collection-total strong {
  margin-left: 4px;
  color: var(--df-accent);
  font-variant-numeric: tabular-nums;
}
.df-collection-total button {
  font-size: 14px;
  text-decoration: underline;
  text-underline-offset: 4px;
  color: var(--df-muted);
}
.products-search :deep(input) {
  height: 100%;
  padding-right: 8px;
  background: transparent;
  border-color: var(--df-line);
  color: var(--df-text);
  border-radius: 0;
  font-size: var(--df-font-body, 16px);
  font-weight: var(--df-weight-body, 400);
}
.products-search :deep(input:focus) {
  border-color: var(--df-accent);
  box-shadow: 0 0 0 1px var(--df-accent);
}
@media (max-width: 640px) {
  .df-products-header {
    flex-direction: column-reverse;
    align-items: stretch;
    padding: 16px 0;
  }
  .products-search__input :deep(input) {
    font-size: 16px;
    padding-left: 38px;
  }
  .products-search__input :deep(input::placeholder) {
    font-size: 14px;
  }
  .products-search {
    width: 100%;
    gap: 8px;
  }
}
</style>
