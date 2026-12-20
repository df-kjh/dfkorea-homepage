<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { adminOperationTimeoutMessage } from '@/utils/admin-operation-timeout'
import { tendersAPI } from '@/api/tenders'
import { Building2, RefreshCw, Mail, Search, ChevronDown } from 'lucide-vue-next'
import TenderCompanyProfileModal from './tenders/TenderCompanyProfileModal.vue'
import { analysisSummary, isAnalysisActive } from '@/utils/tender-analysis-display'
import type { TenderAnalysis } from '@/types'
import TenderCalendar from './tenders/TenderCalendar.vue'
import TenderDetailModal from './tenders/TenderDetailModal.vue'
import TenderFilterPanel from './tenders/TenderFilterPanel.vue'
import TenderList from './tenders/TenderList.vue'
import { TENDER_SOURCE_LABELS } from '@/constants/tender-source'
import TenderSubscriptionModal from './tenders/TenderSubscriptionModal.vue'
import type {
  PaginatedTenderResponse,
  Tender,
  TenderCalendarDay,
  TenderMailOAuthStatus,
  TenderQuery,
  TenderSubscription,
} from '@/types'

type CalendarFilters = Pick<
  TenderQuery,
  'keyword' | 'source' | 'region' | 'procurementType' | 'relevance'
>

const emptyResponse = (): PaginatedTenderResponse => ({
  data: [],
  total: 0,
  page: 1,
  pageSize: 20,
  totalPages: 1,
})
const currentDateLabel = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${value.year}-${value.month}-${value.day}`
}

const selectedDate = ref(currentDateLabel())
const month = ref(selectedDate.value.slice(0, 7))
const calendarDays = ref<TenderCalendarDay[]>([])
const calendarLoading = ref(false)
const calendarError = ref<string | null>(null)
const listLoading = ref(false)
const listError = ref<string | null>(null)
const listResponse = ref<PaginatedTenderResponse>(emptyResponse())
const currentListPage = ref(1)
const collectionLoading = ref(false)
const collectionFeedback = ref<{ role: 'status' | 'alert'; message: string } | null>(null)
const filterVisible = ref(false)
const appliedFilters = reactive<CalendarFilters>({})
const filterCount = computed(() => Object.values(appliedFilters).filter(Boolean).length)
const selectedTender = ref<Tender | null>(null)
const detailOpen = ref(false)
const profileOpen = ref(false)
const profileProgress = ref('')
let profilePoll: ReturnType<typeof setTimeout> | undefined
let profileGeneration = 0,
  profilePollCount = 0
const stopProfilePolling = () => {
  clearTimeout(profilePoll)
  profilePoll = undefined
}
const scheduleProfileRefresh = (generation: number): void => {
  stopProfilePolling()
  if (generation !== profileGeneration || !profileOpen.value) return
  if (profilePollCount >= 30) {
    profileProgress.value += ' 자동 갱신을 일시 중지했습니다. 목록을 다시 확인해 주세요.'
    return
  }
  profilePoll = setTimeout(() => {
    profilePollCount++
    void refreshProfileAnalyses(generation)
  }, 5000)
}
const refreshProfileAnalyses = async (generation: number) => {
  if (generation !== profileGeneration || !profileOpen.value) return
  // A background status refresh must not cancel a user-requested list load and
  // leave its loading flag owned by an obsolete request generation.
  if (listLoading.value) {
    scheduleProfileRefresh(generation)
    return
  }
  const request = ++listRequest
  try {
    const { data } = await tendersAPI.getAll({
      registeredDate: selectedDate.value,
      ...appliedFilters,
      page: currentListPage.value,
      pageSize: 20,
    })
    if (generation !== profileGeneration || !profileOpen.value) return
    if (request !== listRequest) {
      scheduleProfileRefresh(generation)
      return
    }
    listResponse.value = data
    const active = data.data.filter((tender) =>
      isAnalysisActive(tender.analysisSummary?.status),
    ).length
    profileProgress.value = active
      ? `현재 목록 ${active}건 재계산 중입니다. 다른 날짜와 페이지의 진행 상태는 해당 목록에서 확인해 주세요.`
      : '현재 목록의 분석 갱신이 완료되었습니다. 다른 날짜와 페이지의 진행 상태는 해당 목록에서 확인해 주세요.'
    if (active) scheduleProfileRefresh(generation)
  } catch {
    if (generation === profileGeneration)
      profileProgress.value = '분석 진행 상태를 불러오지 못했습니다. 목록에서 다시 확인해 주세요.'
  }
}
const profileSaved = () => {
  stopProfilePolling()
  profilePollCount = 0
  profileProgress.value =
    '기존 분석이 재계산 대상으로 등록되었습니다. 현재 목록을 확인하고 있습니다.'
  void refreshProfileAnalyses(++profileGeneration)
}
const updateAnalysis = (data: TenderAnalysis) => {
  const summary = analysisSummary(data)
  listResponse.value = {
    ...listResponse.value,
    data: listResponse.value.data.map((tender) =>
      tender.id === data.tenderId ? { ...tender, analysisSummary: summary } : tender,
    ),
  }
  if (selectedTender.value?.id === data.tenderId)
    selectedTender.value = { ...selectedTender.value, analysisSummary: summary }
}
watch(profileOpen, (open) => {
  if (open) profileProgress.value = ''
  if (!open) {
    ++profileGeneration
    stopProfilePolling()
  }
})
const subscriptionOpen = ref(false)
const subscriptionLoading = ref(false)
const subscriptionLoaded = ref(false)
const subscriptionError = ref<string | null>(null)
const subscription = ref<TenderSubscription>({
  enabled: false,
  deliveryTime: '09:00',
  recipients: [],
})
const mailOAuthStatus = ref<TenderMailOAuthStatus | null>(null)
const mailOAuthLoading = ref(false)
const mailOAuthError = ref<string | null>(null)
const mailOAuthFeedback = ref<string | null>(null)
let calendarRequest = 0
let listRequest = 0
let subscriptionRequest = 0
let mailOAuthRequest = 0

const summary = computed(() =>
  calendarDays.value.reduce(
    (total, day) => ({
      total: total.total + day.total,
      direct: total.direct + day.direct,
      potential: total.potential + day.potential,
    }),
    { total: 0, direct: 0, potential: 0 },
  ),
)

const fetchCalendar = async () => {
  const request = ++calendarRequest
  calendarLoading.value = true
  calendarError.value = null
  try {
    const { data } = await tendersAPI.getCalendar(month.value, { ...appliedFilters })
    if (request === calendarRequest) calendarDays.value = data
  } catch {
    if (request === calendarRequest) {
      calendarDays.value = []
      calendarError.value = '캘린더를 불러오지 못했습니다. 다시 시도해 주세요.'
    }
  } finally {
    if (request === calendarRequest) calendarLoading.value = false
  }
}

const fetchList = async (page = currentListPage.value) => {
  currentListPage.value = page
  const request = ++listRequest
  listLoading.value = true
  listError.value = null
  listResponse.value = emptyResponse()
  try {
    const { data } = await tendersAPI.getAll({
      registeredDate: selectedDate.value,
      ...appliedFilters,
      page,
      pageSize: 20,
    })
    if (request === listRequest) listResponse.value = data
  } catch {
    if (request === listRequest) {
      listResponse.value = emptyResponse()
      listError.value = '공고 목록을 불러오지 못했습니다. 다시 시도해 주세요.'
    }
  } finally {
    if (request === listRequest) listLoading.value = false
  }
}

const collectTenders = async () => {
  if (collectionLoading.value) return

  collectionLoading.value = true
  collectionFeedback.value = null
  try {
    const { data } = await tendersAPI.collect()
    if (!data.lockAcquired) {
      collectionFeedback.value = { role: 'status', message: '이미 수집이 진행 중입니다.' }
      return
    }

    const partialSources = data.sources.filter(({ status }) => status === 'PARTIAL')
    const partialSourceLabels = partialSources.map(({ source }) => TENDER_SOURCE_LABELS[source])
    const lhCollectionDisabled = data.sources.some(
      ({ source, status, errorCode }) =>
        source === 'LH' && status === 'SKIPPED' && errorCode === 'FEATURE_DISABLED',
    )
    const failedSourcesMessage =
      '일부 출처 수집에 실패했습니다. 성공한 공고는 최신 목록으로 반영했습니다.'
    const lhDisabledMessage =
      'LH 수집은 운영 설정에서 비활성화되어 있습니다. 운영 환경에 LH_TENDER_ENABLED=true를 설정하고 재배포한 뒤 한 번만 수집하세요.'
    collectionFeedback.value =
      data.failedSources.length > 0
        ? {
            role: 'alert',
            message: lhCollectionDisabled
              ? `${failedSourcesMessage} ${lhDisabledMessage}`
              : failedSourcesMessage,
          }
        : lhCollectionDisabled
          ? {
              role: 'alert',
              message: lhDisabledMessage,
            }
          : partialSources.length > 0
            ? {
                role: 'alert',
                message: `${partialSourceLabels.join(', ')} 출처의 일부 공고 수집에 실패했습니다. 다음 수집에서 다시 시도합니다.`,
              }
            : { role: 'status', message: '공고 수집이 완료되었습니다.' }
    await Promise.all([fetchCalendar(), fetchList(currentListPage.value)])
  } catch (error) {
    collectionFeedback.value = {
      role: 'alert',
      message:
        adminOperationTimeoutMessage(error) ||
        '공고 수집을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    }
  } finally {
    collectionLoading.value = false
  }
}

const fetchSubscription = async () => {
  const request = ++subscriptionRequest
  subscriptionLoaded.value = false
  subscriptionLoading.value = true
  subscriptionError.value = null
  try {
    const { data } = await tendersAPI.getSubscription()
    if (request === subscriptionRequest) {
      subscription.value = data
      subscriptionLoaded.value = true
    }
  } catch {
    if (request === subscriptionRequest) {
      subscriptionError.value = '수신 설정을 불러오지 못했습니다. 다시 시도해 주세요.'
    }
  } finally {
    if (request === subscriptionRequest) subscriptionLoading.value = false
  }
}

const fetchMailOAuthStatus = async () => {
  const request = ++mailOAuthRequest
  mailOAuthLoading.value = true
  mailOAuthError.value = null
  try {
    const { data } = await tendersAPI.getMailOAuthStatus()
    if (request === mailOAuthRequest) mailOAuthStatus.value = data
  } catch {
    if (request === mailOAuthRequest) {
      mailOAuthError.value = 'NAVER WORKS 연결 상태를 확인하지 못했습니다. 다시 시도해 주세요.'
    }
  } finally {
    if (request === mailOAuthRequest) mailOAuthLoading.value = false
  }
}

const authorizeMailOAuth = async () => {
  if (mailOAuthLoading.value) return
  mailOAuthLoading.value = true
  mailOAuthError.value = null
  try {
    const { data } = await tendersAPI.authorizeMailOAuth()
    const authorizationUrl = new URL(data.authorizationUrl)
    if (
      authorizationUrl.protocol !== 'https:' ||
      authorizationUrl.hostname !== 'auth.worksmobile.com'
    ) {
      throw new Error('Untrusted NAVER WORKS authorization URL')
    }
    window.location.assign(authorizationUrl.toString())
  } catch {
    mailOAuthError.value = 'NAVER WORKS 메일 연결을 시작하지 못했습니다. 다시 시도해 주세요.'
    mailOAuthLoading.value = false
  }
}

const handleMailOAuthCallback = () => {
  const currentUrl = new URL(window.location.href)
  if (currentUrl.searchParams.get('mailOAuth') !== 'connected') return
  mailOAuthFeedback.value = 'NAVER WORKS 메일 연결이 완료되었습니다.'
  currentUrl.searchParams.delete('mailOAuth')
  window.history.replaceState(window.history.state, '', currentUrl.toString())
  void fetchMailOAuthStatus()
}

const selectDate = (date: string) => {
  selectedDate.value = date
  fetchList(1)
}
const changeMonth = (nextMonth: string) => {
  month.value = nextMonth
  selectedDate.value = `${nextMonth}-01`
  fetchCalendar()
  fetchList(1)
}
const goToday = () => {
  const today = currentDateLabel()
  month.value = today.slice(0, 7)
  selectedDate.value = today
  fetchCalendar()
  fetchList(1)
}
const applyFilters = (filters: CalendarFilters) => {
  Object.assign(appliedFilters, filters)
  fetchCalendar()
  fetchList(1)
}
const resetFilters = () => {
  Object.assign(appliedFilters, {
    keyword: undefined,
    source: undefined,
    region: undefined,
    procurementType: undefined,
    relevance: undefined,
  })
  fetchCalendar()
  fetchList(1)
}
const openDetail = (tender: Tender) => {
  selectedTender.value = tender
  detailOpen.value = true
}
const openSubscription = () => {
  subscriptionOpen.value = true
  void fetchSubscription()
  void fetchMailOAuthStatus()
}
const closeSubscription = () => {
  ++subscriptionRequest
  ++mailOAuthRequest
  subscriptionOpen.value = false
  subscriptionLoaded.value = false
  subscriptionLoading.value = false
  subscriptionError.value = null
  mailOAuthLoading.value = false
  mailOAuthError.value = null
}
const setSubscriptionOpen = (open: boolean) => {
  if (open) openSubscription()
  else closeSubscription()
}
const saveSubscription = async (next: TenderSubscription) => {
  if (!subscriptionLoaded.value) return
  const request = subscriptionRequest
  subscriptionLoading.value = true
  subscriptionError.value = null
  try {
    const { data } = await tendersAPI.updateSubscription(next)
    if (request === subscriptionRequest) {
      subscription.value = data
      closeSubscription()
    }
  } catch {
    if (request === subscriptionRequest) {
      subscriptionError.value = '수신 설정을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'
    }
  } finally {
    if (request === subscriptionRequest) subscriptionLoading.value = false
  }
}

onUnmounted(() => {
  ++profileGeneration
  ++listRequest
  ++calendarRequest
  ++subscriptionRequest
  ++mailOAuthRequest
  stopProfilePolling()
})

onMounted(() => {
  fetchCalendar()
  fetchList()
  handleMailOAuthCallback()
})
</script>

<template>
  <section class="tender-management" aria-label="입찰 공고 관리">
    <header class="toolbar">
      <h1 class="adm-title">입찰 공고</h1>
      <div class="actions">
        <button
          data-test="open-profile"
          type="button"
          class="adm-button"
          @click="profileOpen = true"
        >
          <Building2 :size="17" aria-hidden="true" />회사 자격 설정
          <span class="sr-only">(선택)</span>
        </button>
        <button
          data-test="open-subscription"
          type="button"
          class="adm-button"
          @click="openSubscription"
        >
          <Mail :size="17" aria-hidden="true" />메일 수신 설정
        </button>
        <button
          data-test="collect-tenders"
          type="button"
          class="adm-button is-primary"
          :disabled="collectionLoading"
          aria-label="공고 즉시 수집"
          :aria-busy="collectionLoading"
          @click="collectTenders"
        >
          <RefreshCw
            :size="17"
            :class="{ 'motion-safe:animate-spin': collectionLoading }"
            aria-hidden="true"
          />{{ collectionLoading ? '수집 중' : '즉시 수집' }}
        </button>
      </div>
    </header>

    <div class="adm-panel tools">
      <button
        data-test="open-filter"
        type="button"
        class="expand"
        :aria-expanded="filterVisible"
        aria-controls="tender-filters"
        @click="filterVisible = !filterVisible"
      >
        <Search :size="18" aria-hidden="true" /> 검색 및 필터
        <span v-if="filterCount">{{ filterCount }}개 적용 중</span>
        <ChevronDown
          :size="18"
          class="ml-auto"
          :class="{ 'rotate-180': filterVisible }"
          aria-hidden="true"
        />
      </button>
      <TenderFilterPanel
        id="tender-filters"
        v-show="filterVisible"
        :filters="appliedFilters"
        @apply="applyFilters"
        @reset="resetFilters"
      />
    </div>
    <p v-if="collectionFeedback" class="feedback" :role="collectionFeedback.role">
      {{ collectionFeedback.message }}
    </p>
    <p v-if="mailOAuthFeedback" data-test="mail-oauth-feedback" class="feedback" role="status">
      {{ mailOAuthFeedback }}
    </p>
    <div class="workspace">
      <div class="adm-panel schedule">
        <TenderCalendar
          :month="month"
          :selected-date="selectedDate"
          :days="calendarDays"
          :loading="calendarLoading"
          @change-month="changeMonth"
          @select-date="selectDate"
          @today="goToday"
        />
        <p v-if="calendarError" class="feedback" role="alert">
          {{ calendarError }}
          <button type="button" class="underline" @click="fetchCalendar">다시 시도</button>
        </p>
        <dl v-else class="totals" aria-label="월간 공고 요약">
          <div>
            <dt>월 전체</dt>
            <dd>{{ calendarLoading ? '…' : summary.total + '건' }}</dd>
          </div>
          <div>
            <dt>직접 관련</dt>
            <dd>{{ calendarLoading ? '…' : summary.direct + '건' }}</dd>
          </div>
          <div>
            <dt>잠재 관련</dt>
            <dd>{{ calendarLoading ? '…' : summary.potential + '건' }}</dd>
          </div>
        </dl>
      </div>
      <TenderList
        :response="listResponse"
        :loading="listLoading"
        :error="listError"
        :selected-date="selectedDate"
        @select="openDetail"
        @retry="fetchList(currentListPage)"
        @page-change="fetchList"
      />
    </div>
    <TenderDetailModal
      v-model="detailOpen"
      :tender="selectedTender"
      @analysis-updated="updateAnalysis"
    />
    <TenderCompanyProfileModal v-model="profileOpen" @saved="profileSaved"
      ><template #progress
        ><p v-if="profileProgress" role="status" class="mb-4 text-sm text-gray-600">
          {{ profileProgress }}
        </p></template
      ></TenderCompanyProfileModal
    >
    <TenderSubscriptionModal
      :model-value="subscriptionOpen"
      :subscription="subscription"
      :loading="subscriptionLoading"
      :loaded="subscriptionLoaded"
      :error="subscriptionError"
      :mail-o-auth-status="mailOAuthStatus"
      :mail-o-auth-loading="mailOAuthLoading"
      :mail-o-auth-error="mailOAuthError"
      @update:model-value="setSubscriptionOpen"
      @retry="fetchSubscription"
      @retry-mail-o-auth="fetchMailOAuthStatus"
      @authorize-mail-o-auth="authorizeMailOAuth"
      @save="saveSubscription"
    />
  </section>
</template>

<style scoped>
.tender-management {
  container: tenders / inline-size;
  color: var(--adm-ink);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
}
.toolbar,
.actions,
.expand {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.toolbar {
  justify-content: space-between;
  gap: 16px;
}
.expand {
  width: 100%;
  padding: 14px 18px;
  font-size: 14px;
  font-weight: 600;
}
.expand:hover,
.expand span {
  color: var(--adm-blue);
}
.expand span {
  font-size: 13px;
}
.workspace {
  display: grid;
  gap: 18px;
  align-items: start;
  grid-template-columns: minmax(0, 1fr);
}
.schedule {
  padding: 16px;
  min-width: 0;
}
.totals {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  text-align: center;
  border-top: 1px solid var(--adm-line);
  padding-top: 16px;
  margin: 14px 0 0;
}
.totals div + div {
  border-left: 1px solid var(--adm-line);
}
dt {
  font-size: 13px;
  color: var(--adm-muted);
}
dd {
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.totals div:not(:first-child) dt::before {
  content: '';
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  margin-right: 5px;
  background: var(--adm-blue);
  vertical-align: middle;
}
.totals div:last-child dt::before {
  border-radius: 1px;
  background: #925110;
}
.totals div:nth-child(2) dd {
  color: var(--adm-blue);
}
.totals div:nth-child(3) dd {
  color: #925110;
}
.feedback {
  padding: 12px 16px;
  background: #e7f7ef;
  border-radius: 8px;
  color: #166042;
  font-size: 14px;
}
.feedback[role='alert'] {
  color: #923a16;
  background: #fff1e3;
}
@container tenders (min-width: 850px) {
  .workspace {
    grid-template-columns: minmax(356px, 37%) minmax(0, 1fr);
  }
}
@container tenders (max-width: 510px) {
  .actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    width: 100%;
  }
  .actions button {
    padding-inline: 4px;
    font-size: 13px;
  }
  .actions button:last-child {
    grid-column: 1/-1;
  }
  .schedule {
    padding: 10px;
  }
  .tender-management .toolbar {
    display: grid;
    grid-template-columns: 1fr;
  }
}
</style>
<!-- BaseModal renders in document.body, outside the administrator page. -->
<style src="./tenders/tender-dialog.css"></style>
