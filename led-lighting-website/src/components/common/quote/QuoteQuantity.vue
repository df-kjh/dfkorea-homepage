<script setup lang="ts">
import { ref } from 'vue'
import QuoteIcon from './QuoteIcon.vue'
defineProps<{ name: string; disabled?: boolean }>()
const value = defineModel<number>({ required: true })
const invalid = ref(false)
function adjust(delta: number) {
  invalid.value = false
  value.value = Math.min(999999, Math.max(1, value.value + delta))
}
function commit(e: Event) {
  const input = e.target as HTMLInputElement
  // 입력 도중 전체 선택 후 지워도 수량이 0으로 저장되지 않도록 편집을 마칠 때만 반영한다.
  const n = Number(input.value)
  invalid.value = !/^\d+$/.test(input.value.trim()) || n < 1 || n > 999999
  if (!invalid.value) value.value = n
  input.value = String(value.value)
}
</script>
<template>
  <div class="qty-wrap">
    <div class="qty">
      <button
        type="button"
        :aria-label="name + ' 수량 줄이기'"
        :disabled="disabled || value <= 1"
        @click="adjust(-1)"
      >
        <QuoteIcon name="Minus" />
      </button>
      <input
        :aria-label="name + ' 수량'"
        type="text"
        inputmode="numeric"
        :value="value"
        :disabled="disabled"
        @focus="($event.target as HTMLInputElement).select()"
        @change="commit"
        @input="invalid = false"
        @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
      />
      <button
        type="button"
        :aria-label="name + ' 수량 늘리기'"
        :disabled="disabled || value >= 999999"
        @click="adjust(1)"
      >
        <QuoteIcon name="Plus" />
      </button>
    </div>
    <small v-if="invalid" class="error" role="alert"
      >1~999,999 사이의 정수를 입력해 주세요. 이전 수량을 유지했습니다.</small
    >
  </div>
</template>
