<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import QuoteIcon from '@/components/common/quote/QuoteIcon.vue'
import { companyFieldError } from '@/composables/quote-draft'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import type { QuoteCompany } from '@/types/quote'
import PrivacyDisclosure from './PrivacyDisclosure.vue'

type CompanyKey = keyof QuoteCompany
const emit = defineEmits<{ go: [step: 1] }>()
const { draft, ensureSession, isVerified } = useQuoteDraft()
const locked = computed(() => draft.busy || !!draft.pendingSubmission)
const retrying = ref(false)
const attempted = ref(false)
const touched = reactive(new Set<CompanyKey>())

const groups = [
  {
    title: '회신받을 담당자',
    fields: [
      ['contactName', '담당자명', '이름', 'text', 'name', 50],
      ['email', '이메일', 'name@company.co.kr', 'email', 'email', 254],
      ['phone', '전화번호', '연락 가능한 번호', 'tel', 'tel', 25],
    ],
  },
  {
    title: '사업자 정보',
    fields: [
      ['companyName', '회사명 (상호)', '등록증에 적힌 상호', 'text', 'organization', 100],
      ['businessNumber', '사업자등록번호', '숫자 10자리', 'text', 'off', 12],
      ['representativeName', '대표자명', '대표자 이름', 'text', 'off', 100],
      ['openingDate', '개업일자', '연도 4자리, 월 2자리, 일 2자리', 'text', 'off', 10],
    ],
  },
] as const

const keys: CompanyKey[] = groups.flatMap(({ fields }) => fields.map(([key]) => key))
const errors = computed(() => {
  const messages: Partial<Record<CompanyKey, string>> = {}
  for (const key of keys) {
    if (attempted.value || touched.has(key)) messages[key] = companyFieldError(draft.company, key)
  }
  return messages
})
const consentError = computed(() => {
  if (!attempted.value) return ''
  if (!draft.session) return '개인정보 안내를 다시 불러온 후 동의해 주세요.'
  return draft.consent ? '' : '견적을 요청하려면 개인정보 수집·이용에 동의해 주세요.'
})

function formatNumeric(key: CompanyKey, event: Event) {
  if (key !== 'businessNumber' && key !== 'openingDate') return
  const el = event.target as HTMLInputElement
  const digits = el.value.replace(/\D/g, '').slice(0, key === 'businessNumber' ? 10 : 8)
  const start = key === 'businessNumber' ? 3 : 4
  const formatted = [
    digits.slice(0, start),
    digits.slice(start, start + 2),
    digits.slice(start + 2),
  ]
    .filter(Boolean)
    .join('-')
  // 수동으로 구분 기호를 넣거나 중간 숫자를 수정해도 커서가 끝으로 튀지 않도록 한다.
  if (el.value !== formatted) {
    const cursor = el.selectionStart ?? el.value.length
    const before = el.value.slice(0, cursor).replace(/\D/g, '').length
    const after = before + Number(before > start) + Number(before > start + 2)
    el.value = formatted
    el.setSelectionRange(after, after)
  }
  draft.company[key] = formatted
}

function validate() {
  attempted.value = true
  const firstError = keys.find((key) => errors.value[key])
  if (!firstError && !consentError.value) return true
  const id = firstError || (draft.session ? 'consent' : 'retry')
  void nextTick(() => {
    const target = document.getElementById('quote-' + id)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'center' })
  })
  return false
}
defineExpose({ validate })

async function retrySession() {
  if (retrying.value) return
  retrying.value = true
  try {
    await ensureSession()
    draft.error = ''
  } catch {
    draft.error = '연결을 확인한 후 다시 시도해 주세요.'
  } finally {
    retrying.value = false
  }
}
</script>

<template>
  <section class="stage">
    <h1 tabindex="-1">견적을 어디로 보내드릴까요?</h1>
    <p class="intro">요청 전 사업자등록증을 준비해 주세요. 선택 항목은 비워도 됩니다.</p>
    <section v-for="(group, index) in groups" :key="group.title" class="formsection">
      <h2>{{ group.title }}</h2>
      <p v-if="index">사업자등록증과 동일하게 입력해 주세요. 국세청 등록정보와 대조합니다.</p>
      <div class="fields" :class="{ contact: !index }">
        <label v-for="[key, title, hint, type, autocomplete, max] in group.fields" :key="key">
          {{ title }} <span v-if="key === 'phone'">선택</span>
          <input
            :id="'quote-' + key"
            v-model="draft.company[key]"
            :type="type"
            :autocomplete="autocomplete"
            :maxlength="max"
            :placeholder="hint"
            :required="key !== 'phone'"
            :disabled="locked"
            :inputmode="key === 'businessNumber' || key === 'openingDate' ? 'numeric' : undefined"
            :aria-invalid="!!errors[key]"
            :aria-describedby="errors[key] ? 'quote-' + key + '-error' : undefined"
            @input="formatNumeric(key, $event)"
            @blur="touched.add(key)"
          />
          <small v-if="errors[key]" :id="'quote-' + key + '-error'" class="error">{{
            errors[key]
          }}</small>
        </label>
      </div>
    </section>
    <div class="agreement row">
      <label
        ><input
          id="quote-consent"
          type="checkbox"
          v-model="draft.consent"
          required
          :aria-invalid="!!consentError"
          :aria-describedby="consentError ? 'quote-consent-error' : undefined"
          :disabled="locked || !draft.session"
        />개인정보 수집·이용에 동의합니다. (필수)</label
      >
      <PrivacyDisclosure />
    </div>
    <small v-if="consentError" class="error" id="quote-consent-error">{{ consentError }}</small>
    <button
      v-if="!draft.session"
      id="quote-retry"
      type="button"
      class="link"
      :disabled="locked || retrying"
      @click="retrySession"
    >
      {{ retrying ? '개인정보 안내를 불러오는 중…' : '개인정보 안내 다시 불러오기' }}
    </button>
    <p v-if="isVerified()" class="muted" role="status">
      사업자 정보 확인이 완료되었습니다. 확인 시점부터 30분간 유효합니다.
    </p>
    <button class="back" type="button" :disabled="locked" @click="emit('go', 1)">
      <QuoteIcon name="ArrowLeft" />제품 선택으로
    </button>
  </section>
</template>
