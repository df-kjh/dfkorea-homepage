<script setup lang="ts">
import { computed } from 'vue'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import QuoteItemList from './QuoteItemList.vue'
import PrivacyDisclosure from './PrivacyDisclosure.vue'

const emit = defineEmits<{ go: [step: 1 | 2] }>()
const { draft } = useQuoteDraft()
const locked = computed(() => draft.busy || !!draft.pendingSubmission)
</script>

<template>
  <section class="stage">
    <h1 tabindex="-1">
      {{ draft.pendingSubmission ? '접수 결과를 확인하고 있어요' : '요청 내용을 확인해 주세요' }}
    </h1>
    <p class="intro">
      {{
        draft.pendingSubmission
          ? '같은 요청의 접수 여부만 다시 확인합니다. 새로 작성할 필요가 없습니다.'
          : '담당자가 사양과 수량을 검토한 후 이메일로 견적을 안내드립니다.'
      }}
    </p>
    <section class="formsection">
      <div class="row">
        <h2>
          요청 제품 <em>{{ draft.items.length }}품목</em>
        </h2>
        <button v-if="!locked" type="button" class="link" @click="emit('go', 1)">제품 수정</button>
      </div>
      <QuoteItemList readonly />
    </section>
    <section class="formsection">
      <div class="row">
        <h2>사업자 및 담당자</h2>
        <button v-if="!locked" type="button" class="link" @click="emit('go', 2)">정보 수정</button>
      </div>
      <p class="details">
        {{ draft.company.companyName }} · {{ draft.company.businessNumber }} · 대표
        {{ draft.company.representativeName }} · 개업 {{ draft.company.openingDate }}<br />
        {{ draft.company.contactName }} · {{ draft.company.email
        }}<template v-if="draft.company.phone"> · {{ draft.company.phone }}</template>
      </p>
    </section>
    <section class="formsection">
      <h2>납품 및 요청사항 <small>선택</small></h2>
      <div class="fields extra">
        <label
          >희망 납기일<input v-model="draft.requestedDeliveryDate" type="date" :disabled="locked"
        /></label>
        <label
          >요청사항<textarea
            v-model="draft.notes"
            rows="2"
            :disabled="locked"
            maxlength="2000"
            placeholder="납품 장소, 배송 조건 등을 적어주세요."
          />
        </label>
      </div>
    </section>
    <div class="agreement row">
      <small>{{
        draft.consent ? '개인정보 수집·이용 동의 완료' : '정보 입력 단계에서 동의해 주세요.'
      }}</small>
      <PrivacyDisclosure />
    </div>
  </section>
</template>
