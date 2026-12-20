<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import publicClient from '@/api/public-client'
import type { Product } from '@/types'
import type { QuoteItem } from '@/types/quote'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import { specificationKey, type QuoteFilters } from '@/composables/quote-draft'
import QuoteIcon from '@/components/common/quote/QuoteIcon.vue'
import QuoteDialog from '@/components/common/quote/QuoteDialog.vue'
import ProductPicker from './ProductPicker.vue'
import CatalogSpecification from './CatalogSpecification.vue'
import CustomProductForm from './CustomProductForm.vue'

const emit = defineEmits<{ saved: [message: string] }>()
const { draft, saveItem } = useQuoteDraft()
const picker = ref<InstanceType<typeof ProductPicker> | null>(null)
const spec = ref<InstanceType<typeof CatalogSpecification> | null>(null)
const customForm = ref<InstanceType<typeof CustomProductForm> | null>(null)
const mode = ref<QuoteItem['kind'] | null>(null)
const original = ref<QuoteItem>()
const product = ref<Product>()
const filters = ref<QuoteFilters>()
const error = ref('')
const loading = ref(false)
const saving = ref(false)
let request: AbortController | undefined

function close() {
  if (saving.value) return
  request?.abort()
  loading.value = false
  mode.value = null
  error.value = ''
  original.value = undefined
  product.value = undefined
  filters.value = undefined
}
function pick(value: Product, selected: QuoteFilters) {
  filters.value = selected
  product.value = value
  mode.value = 'catalog'
}
function custom() {
  mode.value = 'custom'
}
async function loadOriginal() {
  const id = original.value?.productId
  if (!id) return
  error.value = ''
  loading.value = true
  // 상세 페이지에서 담았거나 현재 검색 결과에 없는 행도 원본 SKU로 편집한다.
  request = new AbortController()
  const { signal } = request
  try {
    const { data } = await publicClient.get<Product>('/products/' + encodeURIComponent(id), {
      signal,
    })
    if (!signal.aborted) product.value = data
  } catch {
    if (!signal.aborted) error.value = '현재 제품 사양을 불러오지 못했습니다. 다시 시도해 주세요.'
  } finally {
    if (!signal.aborted) loading.value = false
  }
}
function edit(index: number) {
  const item = draft.items[index]
  if (!item || draft.busy || mode.value) return
  original.value = item
  mode.value = item.kind
  if (item.kind === 'catalog') void loadOriginal()
}
async function save() {
  if (draft.busy || saving.value || draft.pendingSubmission) return
  const invalid = document.querySelector<HTMLInputElement>(
    '#quote-panel dialog[open] .qty-wrap:has(.error) input',
  )
  if (invalid) {
    invalid.focus()
    return
  }
  const item = spec.value?.selection() ?? customForm.value?.selection()
  if (!item) return
  if (item.kind === 'custom' && (!item.name || !item.description)) {
    error.value = '제품 종류와 필요한 조건을 모두 입력해 주세요.'
    return
  }
  saving.value = true
  try {
    if (!(await saveItem(item, customForm.value?.files() ?? []))) {
      error.value = draft.error || '입력하신 제품 정보를 확인해 주세요.'
      return
    }
  } finally {
    saving.value = false
  }
  const same =
    item.kind === 'catalog'
      ? draft.items.find(
          (row) => row.kind === 'catalog' && specificationKey(row) === specificationKey(item),
        )
      : undefined
  const message =
    same && same.quantity > item.quantity
      ? '같은 사양 합계 ' + same.quantity.toLocaleString() + '개'
      : item.quantity.toLocaleString() + '개 ' + (original.value ? '수정했습니다' : '담았습니다')
  close()
  emit('saved', item.name + ' · ' + message)
}
onBeforeUnmount(() => request?.abort())
defineExpose({ edit, custom, isEditing: () => !!mode.value || !!picker.value?.isFiltering() })
</script>

<template>
  <section class="stage">
    <h1 tabindex="-1">어떤 조명이 필요하세요?</h1>
    <button type="button" class="quick" @click="custom">
      <QuoteIcon name="Camera" />사진·설명으로 직접 요청<QuoteIcon name="ChevronRight" />
    </button>
    <ProductPicker ref="picker" @custom="custom" @pick="pick" />
    <QuoteDialog
      v-if="mode"
      :title="mode === 'catalog' ? '제품 사양 선택' : '사진·설명으로 직접 요청'"
      @close="close"
    >
      <p v-if="loading" role="status">제품 사양을 확인하고 있습니다.</p>
      <CatalogSpecification
        v-else-if="product"
        ref="spec"
        :item="original"
        :product="product"
        :filters="filters"
      />
      <CustomProductForm v-else-if="mode === 'custom'" ref="customForm" :item="original" />
      <template #footer>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="row">
          <button
            v-if="mode === 'catalog' && !product"
            type="button"
            class="primary"
            :disabled="loading"
            @click="loadOriginal"
          >
            {{ loading ? '확인 중…' : '다시 시도' }}
          </button>
          <button
            v-else
            type="button"
            class="primary"
            :disabled="draft.busy || saving"
            @click="save"
          >
            {{ saving ? '저장 중…' : original ? '수정 완료' : '견적 목록에 담기'
            }}<QuoteIcon name="Check" />
          </button>
        </div>
      </template>
    </QuoteDialog>
  </section>
</template>
