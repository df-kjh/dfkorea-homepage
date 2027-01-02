<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, ArrowUpRight, Sun } from 'lucide-vue-next'
import QuoteButton from '@/components/common/quote/QuoteButton.vue'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import KindaPlan from './kinda-plan.vue'
import { experienceItem, spaces, validCalculation, type ExperienceConditions } from './handoff'

const props = defineProps<ExperienceConditions>()
const info = spaces[props.space]
const activeZone = ref(0)
const levels = ref([...info.levels])
const level = computed({
  get: () => levels.value[activeZone.value]!,
  set: (value: number) => (levels.value[activeZone.value] = value),
})
const consult = ref(false)
const project = ref('기존 조명 교체')
const schedule = ref('아직 미정')
const memo = ref('')
const quote = useQuoteDraft()
const draft = quote.draft
const valid = computed(() => validCalculation(props.calc))
const control = ref<HTMLFormElement>()
const amount = new Intl.NumberFormat('ko-KR')

// 직접 입력한 다른 품목이나 견적 패널에서 이미 수정한 품목을 덮어쓰지 않는다.
// 현재 체험에서 저장한 행의 값이 그대로일 때만 변경 사항을 같은 행에 반영한다.
const previous = ref<{ id: string; snapshot: string }>()
const editable = computed(() =>
  draft.items.find(
    (item) =>
      item.clientId === previous.value?.id && JSON.stringify(item) === previous.value.snapshot,
  ),
)
const proposed = computed(() =>
  experienceItem(
    props,
    {
      project: project.value,
      schedule: schedule.value,
      memo: memo.value,
      levels: consult.value ? levels.value : null,
    },
    '',
  ),
)
const identical = computed(() => {
  const item = proposed.value
  if (!item || draft.reference) return
  return draft.items.find(
    (row) =>
      row.kind === 'custom' &&
      row.name === item.name &&
      row.description === item.description &&
      row.quantity === item.quantity &&
      row.power === item.power &&
      !row.dimensions &&
      !row.colorTemp &&
      !row.certifications.length &&
      !row.options.length,
  )
})
const action = computed(() => {
  if (draft.pendingSubmission) return '접수 상태 확인'
  if (identical.value) return '견적 목록 확인'
  if (editable.value && !draft.reference) return '견적 조건 변경하기'
  return '견적 목록에 담기'
})
async function handoff() {
  if (draft.busy) return
  const button = control.value?.querySelector<HTMLButtonElement>('button[type=submit]')
  button?.focus({ preventScroll: true })
  if (draft.pendingSubmission) {
    quote.open()
    return
  }
  const item = proposed.value
  if (!item) return
  if (draft.reference) quote.reset()
  const row = identical.value
  draft.step = 1
  if (!row) {
    const clientId = editable.value?.clientId ?? quote.uid()
    const next = { ...item, clientId }
    const files = draft.photos.filter((p) => p.itemId === clientId)
    if (await quote.saveItem(next, files)) {
      previous.value = { id: clientId, snapshot: JSON.stringify(next) }
    }
  }
  draft.showCart = 'review'
  quote.open()
}
</script>
<template>
  <section id="kinda" aria-label="킨다 연동 체험">
    <div class="wrap kq-layout">
      <div class="kq-intro">
        <h2 class="section-title">구역별 조명 관리도 <br />킨다로 한곳에서</h2>
        <p class="lead">관리할 구역을 선택하고 밝기를 조절해 보세요.</p>
        <a
          class="kq-link"
          href="https://kinda.dfkorealed.com/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="킨다 홈페이지 보기 (새 창)"
          >킨다 홈페이지 보기 <ArrowUpRight :size="17" aria-hidden="true"
        /></a>
      </div>
      <div class="kq-console">
        <div class="kq-head">
          <strong>KINDA</strong><span>{{ info.title }}</span
          ><small>연동 예시</small>
        </div>
        <div class="kq-plan" role="group" aria-label="관리할 구역 선택">
          <button
            v-for="(zone, i) in info.zones"
            :key="zone"
            type="button"
            :data-zone="i"
            :aria-pressed="activeZone === i"
            :style="{ '--light': levels[i]! / 100 }"
            @click="activeZone = i"
          >
            <KindaPlan :space="space" :index="i" />
            <span
              >{{ zone }} <b>{{ levels[i] }}%</b></span
            >
          </button>
        </div>
        <label for="kinda-level" class="kq-level"
          ><Sun :size="20" aria-hidden="true" />{{ info.zones[activeZone] }} 밝기<output
            aria-hidden="true"
            >{{ level }}%</output
          ></label
        >
        <input
          id="kinda-level"
          v-model.number="level"
          type="range"
          class="kq-slider"
          :aria-valuetext="level + '%'"
          :style="{ '--level': level + '%' }"
          min="0"
          max="100"
          step="5"
        />
      </div>
    </div>
  </section>
  <section id="quote" aria-label="견적 요청">
    <div class="wrap kq-layout">
      <div class="kq-intro">
        <h2 class="section-title">우리 현장에 맞는 <br />조명 견적 요청</h2>
        <dl class="kq-details">
          <div>
            <dt>설치 공간</dt>
            <dd>{{ info.title }}</dd>
          </div>
          <div>
            <dt>디밍 방식</dt>
            <dd data-mode>{{ settings.mode }}</dd>
          </div>
          <div>
            <dt>점등 단위</dt>
            <dd data-group-size>{{ settings.group === 1 ? '개별' : settings.group + '개씩' }}</dd>
          </div>
          <div>
            <dt>대기 → 감지 밝기</dt>
            <dd data-light-setting>{{ settings.standby }}% → {{ settings.bright }}%</dd>
          </div>
          <div>
            <dt>조명 조건</dt>
            <dd data-spec>
              {{
                valid && calc ? amount.format(calc.count) + '개 · ' + calc.watts + 'W' : '입력 확인'
              }}
            </dd>
          </div>
          <div>
            <dt>연간 예상 절감액</dt>
            <dd data-saving>{{ valid && calc ? amount.format(calc.savedWon) + '원' : '—' }}</dd>
          </div>
        </dl>
        <label class="kq-opt"
          ><input v-model="consult" type="checkbox" data-consult />킨다 연동 상담 포함</label
        >
      </div>
      <div class="kq-request">
        <form ref="control" @submit.prevent="handoff">
          <div class="kq-fields">
            <label
              >공사 유형<select v-model="project" name="project">
                <option>기존 조명 교체</option>
                <option>신규 설치</option>
                <option>상담 후 결정</option>
              </select></label
            >
            <label
              >희망 시기<select v-model="schedule" name="schedule">
                <option>아직 미정</option>
                <option>1개월 이내</option>
                <option>3개월 이내</option>
                <option>6개월 이내</option>
              </select></label
            >
          </div>
          <label
            >문의 내용 (선택)<textarea
              v-model="memo"
              name="memo"
              maxlength="500"
              rows="4"
              placeholder="예) 기존 배선을 그대로 사용할 수 있나요?"
            ></textarea>
          </label>
          <p v-if="!valid" class="kq-invalid" role="alert">
            <a href="#calculator">절감 계산기의 입력값을 확인해 주세요.</a>
          </p>
          <QuoteButton
            type="submit"
            variant="primary"
            :disabled="draft.busy || (!valid && !draft.pendingSubmission)"
            aria-haspopup="dialog"
            aria-controls="quote-panel"
            >{{ action }} <ArrowRight :size="20" aria-hidden="true"
          /></QuoteButton>
        </form>
      </div>
    </div>
  </section>
</template>
<style scoped src="./kinda-quote.css"></style>
