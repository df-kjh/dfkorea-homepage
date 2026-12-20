<script setup lang="ts">
import { computed, ref } from 'vue'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import QuoteIcon from '@/components/common/quote/QuoteIcon.vue'
import QuoteItemList from './QuoteItemList.vue'

const { draft, reset } = useQuoteDraft()
const total = computed(() => draft.items.reduce((sum, item) => sum + item.quantity, 0))
const copied = ref(false)
const copyFailed = ref(false)

async function copyReference() {
  try {
    await navigator.clipboard.writeText(draft.reference)
    copied.value = true
    copyFailed.value = false
  } catch {
    copied.value = false
    copyFailed.value = true
  }
}
</script>

<template>
  <section class="success">
    <div class="badge"><QuoteIcon name="Check" /></div>
    <h1 tabindex="-1">견적 요청이 접수되었습니다</h1>
    <p>
      담당자가 요청 내용을 검토한 후<br /><b>{{ draft.company.email.trim() }}</b> 주소로 견적을
      안내드립니다.
    </p>
    <div class="summary">
      <div class="row ref">
        <span
          ><small>접수번호</small><b>{{ draft.reference }}</b></span
        >
        <button type="button" aria-live="polite" @click="copyReference">
          <QuoteIcon name="Copy" />{{ copied ? '복사 완료' : '번호 복사' }}
        </button>
      </div>
      <p v-if="copyFailed" class="error" role="alert">접수번호를 선택해 직접 복사해 주세요.</p>
      <QuoteItemList readonly />
      <div class="row total">
        <span>{{ draft.items.length }}품목</span><strong>총 {{ total.toLocaleString() }}개</strong>
      </div>
    </div>
    <p class="muted">문의하실 때 접수번호를 함께 알려주세요.</p>
    <button type="button" class="primary" @click="reset">새 견적 작성</button>
  </section>
</template>
<style scoped>
.ref button {
  flex-shrink: 0;
}
.ref b {
  user-select: all;
}
</style>
