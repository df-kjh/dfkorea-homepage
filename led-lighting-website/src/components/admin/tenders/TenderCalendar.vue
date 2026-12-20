<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { buildMonthCells } from '@/utils/tender-calendar'
import type { TenderCalendarDay } from '@/types'

interface Props {
  month: string
  selectedDate: string
  days: TenderCalendarDay[]
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), { loading: false })
const emit = defineEmits<{
  'change-month': [month: string]
  'select-date': [date: string]
  today: []
}>()

const weekdays = ['일', '월', '화', '수', '목', '금', '토']

const monthDate = computed(() => {
  const [year, month] = props.month.split('-').map(Number)
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, 1))
})

const monthLabel = computed(
  () => `${monthDate.value.getUTCFullYear()}년 ${monthDate.value.getUTCMonth() + 1}월`,
)
const cells = computed(() => {
  const counts = new Map(props.days.map((day) => [day.date, day]))
  return buildMonthCells(monthDate.value.getUTCFullYear(), monthDate.value.getUTCMonth(), counts)
})
const weeks = computed(() =>
  Array.from({ length: 6 }, (_, index) => cells.value.slice(index * 7, index * 7 + 7)),
)

const formatMonth = (date: Date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`

const moveMonth = (amount: number) => {
  const next = new Date(monthDate.value)
  next.setUTCMonth(next.getUTCMonth() + amount)
  emit('change-month', formatMonth(next))
}

const grid = ref<HTMLElement | null>(null)
const arrowSteps: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
}

// Keep the entire calendar a single Tab stop. Focus movement alone must not fetch
// a new list or discard the date the administrator is currently reviewing.
const moveFocus = (event: KeyboardEvent, index: number) => {
  const step = arrowSteps[event.key]
  if (!step || event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  grid.value?.querySelectorAll<HTMLButtonElement>('[role="gridcell"]')[index + step]?.focus()
}

const selectCell = (date: string, inCurrentMonth: boolean) => {
  if (!inCurrentMonth) {
    emit('change-month', date.slice(0, 7))
  }
  emit('select-date', date)
}
</script>

<template>
  <section class="tender-calendar" aria-label="입찰 공고 월간 캘린더">
    <div class="tender-calendar__header">
      <div class="flex items-center gap-2">
        <button
          data-test="previous-month"
          type="button"
          class="calendar-nav"
          aria-label="이전 달"
          @click="moveMonth(-1)"
        >
          <ChevronLeft :size="18" aria-hidden="true" />
        </button>
        <h3 class="font-bold text-gray-900">{{ monthLabel }}</h3>
        <button
          data-test="next-month"
          type="button"
          class="calendar-nav"
          aria-label="다음 달"
          @click="moveMonth(1)"
        >
          <ChevronRight :size="18" aria-hidden="true" />
        </button>
      </div>
      <button data-test="today" type="button" class="adm-button today" @click="emit('today')">
        오늘
      </button>
    </div>

    <div v-if="loading" class="tender-calendar__loading" aria-live="polite">
      캘린더를 불러오는 중입니다.
    </div>
    <div
      v-else
      ref="grid"
      class="tender-calendar__days"
      role="grid"
      :aria-label="`${monthLabel} 입찰 공고`"
    >
      <div class="tender-calendar__grid tender-calendar__weekdays" role="row">
        <span
          v-for="weekday in weekdays"
          :key="weekday"
          class="text-center text-xs font-semibold text-gray-500"
          role="columnheader"
          >{{ weekday }}</span
        >
      </div>
      <div
        v-for="(week, weekIndex) in weeks"
        :key="weekIndex"
        data-test="calendar-week"
        class="tender-calendar__grid"
        role="row"
      >
        <button
          v-for="(cell, dayIndex) in week"
          :key="cell.date"
          data-test="calendar-cell"
          :data-date="cell.date"
          type="button"
          role="gridcell"
          :tabindex="selectedDate === cell.date ? 0 : -1"
          @keydown="moveFocus($event, weekIndex * 7 + dayIndex)"
          :aria-selected="selectedDate === cell.date"
          :aria-label="`${cell.date}, 전체 ${cell.total}건, 직접 관련 ${cell.direct}건, 잠재 관련 ${cell.potential}건`"
          :class="[
            'tender-calendar__cell',
            { 'is-outside-month': !cell.inCurrentMonth, 'is-selected': selectedDate === cell.date },
          ]"
          @click="selectCell(cell.date, cell.inCurrentMonth)"
        >
          <span class="tender-calendar__date">{{ Number(cell.date.slice(-2)) }}</span>
          <span v-if="cell.total" class="tender-calendar__total">{{ cell.total }}건</span>
          <span class="tender-calendar__counts" aria-hidden="true">
            <span v-if="cell.direct" class="tender-calendar__count tender-calendar__count--direct"
              ><b>{{ cell.direct }}</b></span
            >
            <span
              v-if="cell.potential"
              class="tender-calendar__count tender-calendar__count--potential"
              ><b>{{ cell.potential }}</b></span
            >
          </span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.tender-calendar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.calendar-nav {
  display: grid;
  place-items: center;
  width: 36px;
  height: 40px;
  border-radius: 8px;
}
.calendar-nav:hover,
.tender-calendar__cell:hover {
  background: #eff4ff;
}
.today {
  font-size: 13px;
}
.tender-calendar__grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
}
.tender-calendar__weekdays {
  background: var(--adm-bg);
  border-radius: 6px;
  padding: 7px 0;
  margin-bottom: 4px;
}
.tender-calendar__weekdays span:first-child {
  color: #b23c34;
}
.tender-calendar__weekdays span:last-child {
  color: var(--adm-blue);
}
.tender-calendar__cell {
  min-height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  flex-direction: column;
  padding: 5px 0;
  margin: 1px 0;
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.tender-calendar__cell.is-outside-month {
  color: #8a94a7;
  font-weight: 400;
}
.tender-calendar__cell.is-selected {
  background: var(--adm-blue);
  color: white;
}
.tender-calendar__total {
  font-size: 11px;
  color: var(--adm-muted);
}
.tender-calendar__counts {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 11px;
  line-height: 1.2;
  justify-content: center;
}
.tender-calendar__count--direct {
  color: var(--adm-blue);
}
.tender-calendar__count--potential {
  color: #925110;
}
.is-selected span {
  color: white;
}
.tender-calendar__count:before {
  content: '';
  display: inline-block;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
  vertical-align: middle;
  margin-right: 2px;
}
.tender-calendar__count--potential:before {
  border-radius: 1px;
}
.is-selected .tender-calendar__count--potential:before {
  background: #ffd780;
}
.tender-calendar__loading {
  min-height: 412px;
  display: grid;
  place-items: center;
  color: var(--adm-muted);
  font-size: 14px;
}
</style>
