<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { RotateCcw, ArrowDown } from 'lucide-vue-next'
import {
  calculate,
  errorFor,
  examples,
  fields,
  format,
  ranges,
  type Calculation,
} from './calculator'
import type { Space, Settings } from './experience'

defineOptions({ name: 'ExperienceCalculator' })
const props = defineProps<{ space: Space; mode: Settings['mode'] }>()
const emit = defineEmits<{ change: [value: Calculation | null] }>()
const example = examples[props.space]
const values = reactive({ ...example })
const result = computed(() => calculate(values))
const errors = computed(() =>
  Object.fromEntries(fields.map((field) => [field[0], errorFor(values[field[0]], field)])),
)
const amountSize = computed(
  () => Math.min(13, 139 / (String(result.value?.savedWon ?? 0).length + 2)) + 'cqi',
)
watch(result, (current) => emit('change', current))
</script>

<template>
  <section id="calculator" aria-label="전기료 절감 계산기">
    <div class="wrap">
      <h2 class="section-title">전기료를 얼마나 아낄 수 있을까요?</h2>
      <p class="lead">{{ example.name }} 예시값을 현장 조건에 맞게 바꿔 보세요.</p>
      <div class="calc-layout">
        <form novalidate autocomplete="off" aria-label="전기료 계산 조건" @submit.prevent>
          <div class="calc-row">
            <h3>조명 운영 조건</h3>
            <button type="button" class="calc-reset" @click="Object.assign(values, example)">
              <RotateCcw :size="16" aria-hidden="true" />예시값 복원
            </button>
          </div>
          <div class="calc-fields">
            <div v-for="[key, label, unit, min, max, step] in fields" :key="key" class="calc-field">
              <label :for="'calc-' + key">{{ label }}</label>
              <div class="calc-box">
                <input
                  :id="'calc-' + key"
                  v-model.number="values[key]"
                  type="number"
                  :name="key"
                  required
                  :min="min"
                  :max="max"
                  :step="step"
                  :inputmode="step === 1 ? 'numeric' : 'decimal'"
                  :aria-invalid="!!errors[key]"
                  :aria-describedby="'calc-' + key + '-unit calc-' + key + '-error'"
                />
                <span :id="'calc-' + key + '-unit'">{{ unit }}</span>
              </div>
              <small :id="'calc-' + key + '-error'" role="alert">{{ errors[key] }}</small>
            </div>
          </div>
          <div v-for="[key, label] in ranges" :key="key" class="calc-range">
            <div class="calc-row">
              <label :for="'calc-' + key">{{ label }}</label>
              <strong :data-value="key" aria-hidden="true">{{ values[key] }}%</strong>
            </div>
            <input
              :id="'calc-' + key"
              v-model.number="values[key]"
              type="range"
              :name="key"
              min="0"
              max="100"
              :style="{ '--fill': values[key] + '%' }"
              :aria-valuetext="values[key] + '%'"
              :aria-describedby="'calc-' + key + '-note'"
            />
            <p v-if="key === 'active'" id="calc-active-note">
              <template v-if="errors.hours"
                >하루 운영 시간 중 최대 출력으로 켜지는 비율입니다.</template
              >
              <template v-else
                >하루 {{ values.hours }}시간 중 약
                {{ format((values.hours * values.active) / 100) }}시간은 최대 출력으로
                켜집니다.</template
              >
            </p>
            <p v-else id="calc-standby-note">
              대기 시 전력은 최대 출력의 {{ values.standby }}%<template v-if="!errors.watts">
                ({{ format((values.watts * values.standby) / 100) }}W)</template
              >입니다. 밝기와 다를 수 있습니다.
            </p>
          </div>
        </form>
        <div class="calc-result">
          <div role="status" aria-atomic="true">
            <div class="calc-row">
              <h3>연간 예상 절감액</h3>
              <strong v-if="result" class="calc-percent" data-value="percent"
                >{{ format(result.percent) }}% 절감</strong
              >
            </div>
            <p
              class="calc-total"
              data-value="savedWon"
              :class="{ 'is-invalid': !result }"
              :style="{ '--amount-size': amountSize }"
            >
              {{ result ? format(result.savedWon) + '원' : '입력값을 확인해 주세요.' }}
            </p>
          </div>
          <div v-for="key in ['before', 'after'] as const" :key="key" class="calc-cost">
            <div class="calc-row">
              <span v-if="key === 'before'">상시 최대 출력</span>
              <span v-else
                ><span data-calc-mode>{{ mode }}</span> 적용</span
              >
              <strong :data-value="key">{{ result ? format(result[key]) + '원' : '—' }}</strong>
            </div>
            <div class="calc-track" aria-hidden="true">
              <div
                :data-bar="key"
                :style="{
                  width: (!result ? 0 : key === 'before' ? 100 : 100 - result.percent) + '%',
                }"
              ></div>
            </div>
          </div>
          <a href="#kinda" class="btn primary"
            >킨다 연동 살펴보기 <ArrowDown :size="18" aria-hidden="true"
          /></a>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped src="./calculator.css"></style>
