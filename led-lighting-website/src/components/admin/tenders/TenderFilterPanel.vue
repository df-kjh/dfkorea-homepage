<script setup lang="ts">
import { reactive, watch } from 'vue'
import { TENDER_SOURCE_OPTIONS } from '@/constants/tender-source'
import type { TenderQuery } from '@/types'

type CalendarFilters = Pick<
  TenderQuery,
  'keyword' | 'source' | 'region' | 'procurementType' | 'relevance'
>
interface Props {
  filters: CalendarFilters
}
const props = defineProps<Props>()
const emit = defineEmits<{ apply: [filters: CalendarFilters]; reset: [] }>()

const form = reactive<CalendarFilters>({ ...props.filters })
watch(
  () => props.filters,
  (filters) => Object.assign(form, filters),
  { deep: true },
)

const apply = () => emit('apply', { ...form })
const reset = () => {
  Object.assign(form, {
    keyword: undefined,
    source: undefined,
    region: undefined,
    procurementType: undefined,
    relevance: undefined,
  })
  emit('reset')
}
</script>

<template>
  <section class="tender-filter" aria-label="입찰 공고 필터">
    <div class="tender-filter__fields">
      <label
        ><span>검색어</span
        ><input
          data-test="filter-keyword"
          v-model.trim="form.keyword"
          type="search"
          placeholder="공고명 또는 발주기관"
          @keyup.enter="apply"
      /></label>
      <label
        ><span>출처</span
        ><select v-model="form.source">
          <option :value="undefined">전체</option>
          <option v-for="option in TENDER_SOURCE_OPTIONS" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select></label
      >
      <label
        ><span>지역</span
        ><input v-model.trim="form.region" @keyup.enter="apply" type="text" placeholder="예: 서울"
      /></label>
      <label
        ><span>공고 유형</span
        ><select v-model="form.procurementType">
          <option :value="undefined">전체</option>
          <option value="GOODS">물품</option>
          <option value="CONSTRUCTION">공사</option>
          <option value="SERVICE">용역</option>
          <option value="OTHER">기타</option>
        </select></label
      >
      <label
        ><span>관련도</span
        ><select v-model="form.relevance">
          <option :value="undefined">전체</option>
          <option value="DIRECT">직접 관련</option>
          <option value="POTENTIAL">잠재 관련</option>
        </select></label
      >
    </div>
    <div class="flex justify-end gap-2 mt-4">
      <button data-test="reset-filter" type="button" class="adm-button" @click="reset">
        초기화</button
      ><button data-test="apply-filter" type="button" class="adm-button is-primary" @click="apply">
        적용
      </button>
    </div>
  </section>
</template>

<style scoped>
.tender-filter {
  padding: 16px 18px;
  border-top: 1px solid var(--adm-line);
}
.tender-filter__fields {
  display: grid;
  grid-template-columns: 1.6fr 1.2fr 1fr 1fr 1fr;
  gap: 12px;
}
label {
  display: grid;
  min-width: 0;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--adm-muted);
}
input,
select {
  width: 100%;
  min-width: 0;
  border: 1px solid #ccd4e0;
  border-radius: 8px;
  height: 42px;
  padding-inline: 10px;
  background: white;
  font-size: 14px;
  font-weight: 400;
  color: var(--adm-ink);
}
input:focus,
select:focus {
  outline: 2px solid var(--adm-blue);
  outline-offset: 1px;
}
@container tenders (max-width:810px) {
  .tender-filter__fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  label:first-child {
    grid-column: 1/-1;
  }
}
</style>
