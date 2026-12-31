<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { detailChoices, detailDescription, detailValue } from '@/composables/quote-catalog-detail'
import type { Product } from '@/types'
import { isEdge1018 } from '@/components/products/edge-1018'
import type { QuoteItem } from '@/types/quote'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import { catalogChoices, catalogItem, type QuoteFilters } from '@/composables/quote-draft'
import QuoteQuantity from '@/components/common/quote/QuoteQuantity.vue'

const props = defineProps<{ product: Product; item?: QuoteItem; filters?: QuoteFilters }>()
const { uid } = useQuoteDraft()
const { product, item } = props
const groups = [
  ['options', '희망 옵션'],
  ['certifications', '필요한 인증'],
] as const
const base = catalogItem(product, item?.clientId ?? uid(), props.filters)
const choices = catalogChoices(product)
// 수정 시 사용자가 직접 선택한 '상담 후 결정'을 유지한다. 단종된 사양도 임의로 대체하지 않는다.
const initial = item ?? base
const form = reactive({
  power: initial.power && choices.power.includes(initial.power) ? initial.power : '',
  colorTemp:
    initial.colorTemp && choices.colorTemp.includes(initial.colorTemp) ? initial.colorTemp : '',
  options: initial.options.filter((v) => choices.options.includes(v)),
  certifications: initial.certifications.filter((v) => choices.certifications.includes(v)),
  quantity: item?.quantity ?? 1,
  detail:
    item && detailChoices(product, initial.options)
      ? (detailValue(item.description) ?? '')
      : undefined,
})
const extra = computed(() => detailChoices(product, form.options))
// 센서 옵션을 처음 켤 때만 기본값을 정하고, '상담 후 결정'을 선택한 빈 값은 유지한다.
watch(
  extra,
  (group) => {
    form.detail ??= group?.values[0]
  },
  { immediate: true },
)
const changed =
  item &&
  ((item.power ?? '') !== form.power ||
    (item.colorTemp ?? '') !== form.colorTemp ||
    groups.some(([key]) => form[key].length !== item[key].length))

function selection(): QuoteItem {
  return {
    ...base,
    quantity: form.quantity,
    description: detailDescription(product, form.options, form.detail),
    power: form.power ? Number(form.power) : undefined,
    colorTemp: form.colorTemp ? Number(form.colorTemp) : undefined,
    options: [...form.options],
    certifications: [...form.certifications],
  }
}
defineExpose({ selection })
</script>

<template>
  <div class="preview">
    <img v-if="base.image" :src="base.image" alt="" />
    <div>
      <h2>{{ product.name }}</h2>
      <small>{{ product.modelName }}</small>
    </div>
  </div>
  <p v-if="changed" role="alert" class="error">
    제품 정보가 변경되어 일부 사양을 해제했습니다. 현재 사양을 확인해 주세요.
  </p>
  <div v-if="choices.power.length || choices.colorTemp.length" class="fields">
    <label v-if="choices.power.length"
      >소비전력<select v-model="form.power">
        <option v-for="w in choices.power" :key="w" :value="w">{{ w }}W</option>
        <option value="">상담 후 결정</option>
      </select></label
    >
    <label v-if="choices.colorTemp.length"
      >색온도<select v-model="form.colorTemp">
        <option v-for="c in choices.colorTemp" :key="c" :value="c">{{ c }}K</option>
        <option value="">상담 후 결정</option>
      </select></label
    >
  </div>
  <template v-for="[key, title] in groups" :key="key">
    <template v-if="choices[key].length">
      <h3>{{ title }} <small>선택</small></h3>
      <div class="choices" role="group" :aria-label="title">
        <label v-for="value in choices[key]" :key="value">
          <input v-model="form[key]" type="checkbox" :value="value" />{{
            key === 'options' && value === '센서' && isEdge1018(product)
              ? 'M/W(도플러) 센서'
              : value
          }}
        </label>
      </div>
    </template>
  </template>
  <div v-if="extra?.values.length" class="fields">
    <label
      >{{ extra.label
      }}<select v-model="form.detail">
        <option v-for="value in extra.values" :key="value" :value="value">{{ value }}</option>
        <option value="">상담 후 결정</option>
      </select></label
    >
  </div>
  <div class="row quantityrow">
    <b>수량 (개)</b><QuoteQuantity v-model="form.quantity" name="요청" />
  </div>
</template>
