<script setup lang="ts">
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import QuoteIcon from '@/components/common/quote/QuoteIcon.vue'
import QuotePanel from './QuotePanel.vue'
import './quote.css'
withDefaults(defineProps<{ backToTopVisible?: boolean }>(), { backToTopVisible: false })
const { draft, open } = useQuoteDraft()
</script>
<template>
  <Teleport to="body">
    <div id="quote-widget" :class="{ 'q-widget--with-back-top': backToTopVisible }">
      <button
        id="quote-launcher"
        v-show="!draft.open"
        class="q-launcher"
        :aria-expanded="draft.open"
        aria-controls="quote-panel"
        aria-haspopup="dialog"
        @click="open($event)"
      >
        <QuoteIcon name="ClipboardList" /><span class="q-launcher-label">{{
          draft.reference ? '접수 확인' : '견적 요청'
        }}</span>
        <span v-if="draft.items.length && !draft.reference" class="q-count">{{
          draft.items.length
        }}</span>
      </button>
      <QuotePanel />
    </div>
  </Teleport>
</template>
