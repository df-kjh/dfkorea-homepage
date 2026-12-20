<script setup lang="ts">
import { CalendarDays, Inbox } from 'lucide-vue-next'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import ThePagination from '@/components/common/ThePagination.vue'
import TenderSuitabilityBadge from './TenderSuitabilityBadge.vue'
import TenderRelevanceBadge from './TenderRelevanceBadge.vue'
import { TENDER_SOURCE_LABELS } from '@/constants/tender-source'
import type { PaginatedTenderResponse, Tender } from '@/types'
import { formatKstDateTime, formatTenderAmount } from '@/utils/tender-format'

interface Props {
  response: PaginatedTenderResponse
  loading: boolean
  error: string | null
  selectedDate: string
}
defineProps<Props>()
const emit = defineEmits<{ select: [tender: Tender]; retry: []; 'page-change': [page: number] }>()

const procurementLabel: Record<Tender['procurementType'], string> = {
  GOODS: '물품',
  CONSTRUCTION: '공사',
  SERVICE: '용역',
  OTHER: '기타',
}
const dateLabel = (value: string | null) => (value ? formatKstDateTime(value) : '-')
</script>

<template>
  <section
    class="adm-panel tender-list"
    :aria-label="`${selectedDate} 등록 공고`"
    :aria-busy="loading"
  >
    <header aria-live="polite" aria-atomic="true">
      <CalendarDays :size="19" aria-hidden="true" />
      <h2>{{ selectedDate }} 등록 공고</h2>
      <span v-if="!loading && !error">총 {{ response.total }}건</span>
    </header>
    <LoadingSpinner v-if="loading" message="공고 목록을 불러오는 중입니다" />
    <div v-else-if="error" data-test="tender-list-error" class="feedback" role="alert">
      <p>{{ error }}</p>
      <button type="button" class="adm-button" @click="emit('retry')">다시 시도</button>
    </div>
    <div v-else-if="!response.data.length" data-test="tender-list-empty" class="feedback">
      <Inbox :size="38" :stroke-width="1.5" aria-hidden="true" />
      <strong>선택한 날짜에 등록된 관련 공고가 없습니다.</strong>
      <p>다른 날짜를 선택하거나 검색 조건을 변경해 주세요.</p>
    </div>
    <template v-else>
      <table>
        <thead>
          <tr>
            <th scope="col">공고명 · 발주기관</th>
            <th scope="col">입찰 마감 · 금액</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="tender in response.data" :key="tender.id">
            <td>
              <div class="tags">
                <TenderRelevanceBadge :relevance="tender.relevance" />
                <TenderSuitabilityBadge
                  v-if="tender.analysisSummary"
                  :status="tender.analysisSummary.status"
                  :suitability="tender.analysisSummary.suitability"
                />
                <span
                  >{{ TENDER_SOURCE_LABELS[tender.source] }} ·
                  {{ procurementLabel[tender.procurementType] }}</span
                >
              </div>
              <button
                :data-test="`tender-details-${tender.id}`"
                type="button"
                class="title"
                @click="emit('select', tender)"
                @keydown.enter.prevent="emit('select', tender)"
              >
                {{ tender.title }}<span class="sr-only"> 상세 보기</span>
              </button>
              <p>{{ tender.orderingOrganization }} · {{ tender.region || '지역 미상' }}</p>
              <p v-if="tender.relevanceReasons.length" class="reason">
                {{ tender.relevanceReasons.map((reason) => reason.keyword).join(', ') }}
              </p>
            </td>
            <td>
              <strong>{{ dateLabel(tender.bidEndedAt) }}</strong>
              <p>{{ formatTenderAmount(tender.estimatedAmount) }}</p>
              <p class="reason">등록 {{ dateLabel(tender.registeredAt) }}</p>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="compact">
        <button
          v-for="tender in response.data"
          :key="tender.id"
          type="button"
          class="tender-list__mobile-card"
          @click="emit('select', tender)"
        >
          <span class="tags"
            ><TenderRelevanceBadge :relevance="tender.relevance" /><TenderSuitabilityBadge
              v-if="tender.analysisSummary"
              :status="tender.analysisSummary.status"
              :suitability="tender.analysisSummary.suitability"
            />{{ TENDER_SOURCE_LABELS[tender.source] }} ·
            {{ procurementLabel[tender.procurementType] }}</span
          >
          <strong class="title">{{ tender.title }}</strong>
          <span>{{ tender.orderingOrganization }} · {{ tender.region || '지역 미상' }}</span>
          <span>입찰 마감 {{ dateLabel(tender.bidEndedAt) }}</span>
          <span>{{ formatTenderAmount(tender.estimatedAmount) }}</span>
        </button>
      </div>
      <ThePagination
        :current-page="response.page"
        :total-pages="response.totalPages"
        class="mb-5"
        @page-change="emit('page-change', $event)"
      />
    </template>
  </section>
</template>

<style scoped>
.tender-list {
  container: results / inline-size;
  min-width: 0;
  color: var(--adm-muted);
  font-size: 14px;
  overflow-wrap: anywhere;
}
header,
.tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
header {
  padding: 20px;
  border-bottom: 1px solid var(--adm-line);
  color: var(--adm-ink);
}
header span {
  margin-left: auto;
  color: var(--adm-blue);
  font-weight: 600;
}
h2 {
  font-size: 17px;
  font-weight: 700;
}
.feedback {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 10px;
  padding: 72px 20px;
  text-align: center;
  word-break: keep-all;
}
.feedback svg {
  margin-bottom: 6px;
  color: #8e9cb1;
}
strong,
.title {
  color: var(--adm-ink);
}
table {
  width: 100%;
  table-layout: fixed;
}
th,
td {
  padding: 16px 20px;
  text-align: left;
  vertical-align: top;
}
th {
  padding-block: 10px;
  font-size: 13px;
  background: var(--adm-bg);
}
th:last-child,
td:last-child {
  text-align: right;
  width: 37%;
  padding-left: 0;
  font-variant-numeric: tabular-nums;
}
tbody tr + tr,
.tender-list__mobile-card + .tender-list__mobile-card {
  border-top: 1px solid var(--adm-line);
}
.tags,
.reason {
  font-size: 12px;
}
.title {
  display: block;
  text-align: left;
  font-weight: 700;
  font-size: 16px;
  margin-block: 6px;
  line-height: 1.45;
  word-break: keep-all;
}
.title:hover,
.title:focus-visible {
  color: var(--adm-blue);
  text-decoration: underline;
}
.reason {
  margin-top: 5px;
}
tbody tr:hover,
.tender-list__mobile-card:hover {
  background: #f7f9ff;
}
.compact {
  display: none;
}
.tender-list__mobile-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 3px;
  width: 100%;
  padding: 16px;
  text-align: left;
  overflow-wrap: anywhere;
}
@container results (max-width:535px) {
  table {
    display: none;
  }
  .compact {
    display: block;
  }
  header {
    padding: 16px;
  }
  h2 {
    font-size: 15px;
  }
}
</style>
