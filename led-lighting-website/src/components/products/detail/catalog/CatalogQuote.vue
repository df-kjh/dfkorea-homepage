<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ClipboardList, Mail, MessageCircleMore, Phone } from 'lucide-vue-next'
import type { Product } from '@/types'
import { catalogChoices, catalogItem } from '@/composables/quote-draft'
import { detailChoices, detailDescription } from '@/composables/quote-catalog-detail'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import QuoteQuantity from '@/components/common/quote/QuoteQuantity.vue'
import type { Story } from './catalog'

const props = defineProps<{ product: Product; story: Story; mode?: string }>()
const quote = useQuoteDraft()
const quantityControl = ref<HTMLDivElement>()
const quantity = ref(1)
const inquiry = ref(false)
const selected = ref<Record<string, string>>({})
const choices = computed(() => catalogChoices(props.product))
const base = computed(() => catalogItem(props.product, ''))
const emergency = computed(() => {
  const options = choices.value.options
  // 과거 카탈로그에서 사용한 배터리 표기도 접수 시 등록 원문을 그대로 넘긴다.
  return new Map([
    ['발전기', options.find((value) => value === '발전기 비상')],
    ['배터리', options.find((value) => ['밧데리 비상', '배터리 비상'].includes(value))],
  ])
})

type Group = { label: string; values: string[]; active: string; disabled: string[] }
const groups = computed(() => {
  const { key, fields } = props.story
  const { power, colorTemp, options } = choices.value
  const rows: Group[] = []
  const add = (label: string, values: string[], preset?: string, disabled: string[] = []) => {
    const available = values.filter((value) => !disabled.includes(value))
    const active = [selected.value[label], preset, ...available].find(
      (v) => v && available.includes(v),
    )
    if (active) rows.push({ label, values, active, disabled })
    return active
  }
  const watts = add(
    '소비전력',
    power.map((w) => w + 'W'),
    base.value.power + 'W',
  )
  const restricted = (key === 'wall' || key === 'edge') && watts !== '40W'
  // 1280 × 320의 80W는 확인된 5700K만 노출한다. 이 제한은 다른 평판에 적용하지 않는다.
  if (fields['색온도'] || colorTemp.length > 1) {
    const colors = colorTemp
      .map((k) => k + 'K')
      .filter((k) => !fields['색온도'] || fields['색온도'].includes(k))
    add(
      '색온도',
      colors,
      '5700K',
      key === 'edge' && watts === '80W' ? colors.filter((k) => k !== '5700K') : [],
    )
  }
  const modes = (fields['점등 방식'] ?? []).filter(
    (mode) => ['상시', '일반'].includes(mode) || options.includes(mode),
  )
  const mode = add(
    '점등 방식',
    modes,
    key === 'wall' ? '그룹디밍' : undefined,
    restricted ? modes.filter((v) => v !== '상시') : [],
  )
  const extra = detailChoices(props.product, mode && options.includes('센서') ? [mode, '센서'] : [])
  if (extra) {
    const values = fields[extra.label]?.filter((v) => extra.values.includes(v)) ?? extra.values
    if (extra.label === '길이' || values.length > 1) add(extra.label, values)
  }
  if (fields['비상 전원']) {
    const backup = fields['비상 전원'].filter((label) => emergency.value.get(label))
    if (backup.length) add('비상 전원', ['없음', ...backup])
  }
  return rows
})
const spec = computed(() => Object.fromEntries(groups.value.map((g) => [g.label, g.active])))
watch(
  () => props.mode,
  (mode) => {
    const group = groups.value.find((g) => g.label === '점등 방식')
    // 시연은 별도 전력을 자동으로 선택하거나 지원하지 않는 모드를 추가하지 않는다.
    if (mode && group?.values.includes(mode) && !group.disabled.includes(mode))
      selected.value[group.label] = mode
  },
)

const selection = computed(() => {
  const values = spec.value
  const mode = values['점등 방식']
  const backup = emergency.value.get(values['비상 전원'] ?? '')
  const options = choices.value.options.filter(
    (value) =>
      value === mode ||
      value === backup ||
      (value === '센서' && (mode === '개별디밍' || mode === '그룹디밍')),
  )
  return {
    power: values['소비전력'] ? Number(values['소비전력'].slice(0, -1)) : base.value.power,
    colorTemp: values['색온도'] ? Number(values['색온도'].slice(0, -1)) : base.value.colorTemp,
    options,
    quantity: quantity.value,
    description: detailDescription(
      props.product,
      options,
      values['길이'] ?? values['센서'] ?? 'M/W',
    ),
  }
})
function addToQuote(event: MouseEvent) {
  if (quantityControl.value?.querySelector('[role=alert]')) {
    quantityControl.value.querySelector('input')?.focus()
    return
  }
  quote.addProduct(props.product, event, selection.value)
}
const companyEmail = 'kymkjh2002@dfkorealed.com'
const mail = computed(() => {
  // 같은 이름의 평판도 규격별로 구분할 수 있도록 문의에는 등록 제품명을 쓴다.
  const subject = encodeURIComponent(props.product.name + ' 제품 문의')
  const specs = groups.value.map(({ label, active }) => label + ' ' + active)
  if (props.story.key === 'p21' && selection.value.description)
    specs.push(selection.value.description)
  const body = encodeURIComponent(
    [props.product.name, ...specs, '수량 ' + quantity.value + '개', '', '문의 내용'].join('\r\n'),
  )
  return 'mailto:' + companyEmail + '?subject=' + subject + '&body=' + body
})
</script>
<template>
  <section id="quote" aria-labelledby="catalog-quote-title">
    <div class="quote-layout">
      <div class="lead">
        <h2 id="catalog-quote-title">견적 사양 선택</h2>
        <img :src="story.front" alt="" loading="lazy" />
      </div>
      <div>
        <h3>{{ story.name }}</h3>
        <div class="options">
          <div v-for="group in groups" :key="group.label" class="option">
            <strong>{{ group.label }}</strong>
            <div role="group" :aria-label="group.label">
              <button
                type="button"
                v-for="value in group.values"
                :key="value"
                :aria-pressed="group.active === value"
                :disabled="group.disabled.includes(value)"
                @click="selected[group.label] = value"
              >
                {{ value }}
              </button>
            </div>
          </div>
          <div v-if="story.key === 'p21' && selection.description" class="option">
            <strong>센서</strong>내장형 M/W(도플러)
          </div>
        </div>
        <div ref="quantityControl" class="quantity">
          <strong>수량</strong>
          <QuoteQuantity v-model="quantity" :name="story.name" />
          <output v-if="story.key === 'mold'"
            >총
            {{ (quantity * 1.2).toLocaleString('ko-KR', { maximumFractionDigits: 1 }) }} m</output
          >
        </div>
        <div class="actions">
          <button
            type="button"
            aria-controls="catalog-inquiry"
            :aria-expanded="inquiry"
            @click="inquiry = !inquiry"
          >
            <MessageCircleMore aria-hidden="true" :size="19" /> 제품 문의
          </button>
          <button type="button" class="add" data-quote @click="addToQuote">
            <ClipboardList aria-hidden="true" :size="19" /> 견적 목록에 담기
          </button>
        </div>
        <div id="catalog-inquiry" v-show="inquiry">
          <a href="tel:0325282953"><Phone aria-hidden="true" :size="18" /> 032-528-2953</a>
          <a :href="mail"><Mail aria-hidden="true" :size="18" /> {{ companyEmail }}</a>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
#quote {
  --accent: #214fdf;
  padding-block: clamp(84px, 9vw, 148px);
  color: #141b29;
  background: #f3f6fa;
}
.quote-layout {
  width: min(1160px, 90%);
  margin-inline: auto;
  display: grid;
  grid-template-columns: 1fr minmax(0, 1fr);
  gap: 9%;
}
h2,
h3 {
  margin: 0;
  font-weight: 720;
  line-height: 1.18;
  letter-spacing: -0.04em;
}
h2 {
  font-size: clamp(36px, 4.1vw, 60px);
}
h3 {
  font-size: 26px;
  margin-bottom: 26px;
}
.lead img {
  width: 100%;
  height: 170px;
  object-fit: contain;
  mix-blend-mode: multiply;
  margin-top: 25px;
}
.options {
  display: grid;
  gap: 14px;
  margin-bottom: 20px;
}
.option,
.quantity,
.actions,
#catalog-inquiry {
  display: flex;
  align-items: center;
}
strong {
  width: 94px;
  flex: none;
  color: #354153;
  font-size: 16px;
  font-weight: 620;
}
.option [role='group'] {
  display: flex;
  flex-wrap: wrap;
  flex: 1;
  gap: 9px;
  min-width: 0;
}
button,
a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  font: inherit;
  letter-spacing: inherit;
  color: inherit;
}
button {
  flex: 1;
  min-width: max-content;
  background: white;
  padding-inline: 10px;
  font-size: 16px;
  font-weight: 550;
  border: 1px solid #ced5df;
  border-radius: 8px;
  height: 46px;
}
button:focus-visible,
a:focus-visible {
  outline: 3px solid #648aff;
  outline-offset: 2px;
}
button[aria-pressed='true'] {
  border-color: var(--accent);
  box-shadow: inset 0 0 0 0.5px var(--accent);
  color: var(--accent);
  background: #f2f6ff;
  font-weight: 680;
}
button:not(:disabled):hover {
  border-color: var(--accent);
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
.quantity :deep(.qty) {
  width: max-content;
  display: flex;
  align-items: center;
  border: 1px solid #ced5df;
  border-radius: 8px;
}
.quantity :deep(button) {
  background: none;
  border: 0;
  padding: 0;
  width: 40px;
  height: 42px;
}
.quantity :deep(.icon) {
  display: flex;
  justify-content: center;
}
.quantity :deep(svg) {
  width: 16px;
  height: 16px;
}
.quantity :deep(input) {
  display: block;
  width: 55px;
  border: 0;
  padding: 0;
  background: transparent;
  text-align: center;
  font-size: 16px;
  font-weight: 630;
  color: inherit;
}
.quantity :deep(.error) {
  display: block;
  margin-top: 6px;
  color: #af2435;
}
output {
  margin-left: 14px;
  color: #354153;
  font-size: 15px;
}
.actions {
  margin-top: 28px;
  gap: 12px;
}
.actions button {
  height: 56px;
  font-size: 17px;
  font-weight: 660;
  background: transparent;
}
.actions .add {
  flex: 1.95;
  background: var(--accent);
  border-color: var(--accent);
  color: white;
}
.actions .add:hover {
  background: #163db6;
}
#catalog-inquiry {
  flex-wrap: wrap;
  gap: 10px 20px;
  margin-top: 16px;
}
a {
  min-height: 44px;
  font-size: 16px;
  text-decoration: underline;
  text-underline-offset: 4px;
}
@media (max-width: 1050px) {
  .quote-layout {
    gap: 5%;
    grid-template-columns: 43% minmax(0, 1fr);
  }
  strong {
    width: 79px;
  }
}
@media (max-width: 900px) {
  .quote-layout {
    grid-template-columns: 100%;
    gap: 32px;
  }
  .lead img {
    display: none;
  }
}
@media (max-width: 680px) {
  #quote {
    padding-block: 66px;
  }
  h2 {
    font-size: clamp(27px, 7.7vw, 36px);
  }
  strong {
    font-size: 15px;
  }
  button {
    height: 44px;
    padding-inline: 6px;
    font-size: 15px;
  }
  .option [role='group'] {
    gap: 7px;
  }
  .actions {
    gap: 8px;
  }
  .actions button {
    font-size: 16px;
    height: 50px;
  }
}
@media (max-width: 390px) {
  strong {
    width: 72px;
    font-size: 14px;
  }
  button {
    font-size: 14px;
  }
  .actions button {
    font-size: 15px;
  }
  .actions button:first-child svg {
    display: none;
  }
  .quantity {
    flex-wrap: wrap;
  }
  output {
    font-size: 14px;
    margin-left: 8px;
  }
}
</style>
