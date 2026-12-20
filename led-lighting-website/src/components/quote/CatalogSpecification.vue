<script setup lang="ts">
import { reactive } from 'vue'
import type { Product } from '@/types'
import type { QuoteItem } from '@/types/quote'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import { catalogItem } from '@/composables/quote-draft'
import QuoteQuantity from '@/components/common/quote/QuoteQuantity.vue'

const props = defineProps<{ product: Product; item?: QuoteItem }>()
const { uid } = useQuoteDraft()
const { product, item } = props
const groups = [
  ['options', '희망 옵션'],
  ['certifications', '필요한 인증'],
] as const
const base = catalogItem(product, item?.clientId ?? uid())
// 수정 중에는 원래 항목을 건드리지 않는다. 등록 해제된 사양이 있으면 현재 선택지에서 다시 고르게 한다.
const power = product.power?.map(Number) ?? []
const colors = product.colorTemp?.map(Number) ?? []
const form = reactive({
  power: item?.power && power.includes(item.power) ? item.power : '',
  colorTemp: item?.colorTemp && colors.includes(item.colorTemp) ? item.colorTemp : '',
  options: item?.options.filter((v) => product.options?.includes(v)) ?? [],
  certifications: item?.certifications.filter((v) => product.certifications?.includes(v)) ?? [],
  quantity: item?.quantity ?? 1,
})
const changed =
  item &&
  ((item.power ?? '') !== form.power ||
    (item.colorTemp ?? '') !== form.colorTemp ||
    groups.some(([key]) => form[key].length !== item[key].length))

function selection(): QuoteItem {
  return {
    ...base,
    quantity: form.quantity,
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
  <p>정하지 않은 사양은 상담 후 결정할 수 있습니다.</p>
  <div class="fields">
    <label
      >소비전력<select v-model="form.power">
        <option value="">상담 후 결정</option>
        <option v-for="w in power" :key="w" :value="w">{{ w }}W</option>
      </select></label
    >
    <label
      >색온도<select v-model="form.colorTemp">
        <option value="">상담 후 결정</option>
        <option v-for="c in colors" :key="c" :value="c">{{ c }}K</option>
      </select></label
    >
  </div>
  <template v-for="[key, title] in groups" :key="key">
    <template v-if="product[key]?.length">
      <h3>{{ title }} <small>선택</small></h3>
      <div class="choices" role="group" :aria-label="title">
        <label v-for="value in product[key]" :key="value">
          <input v-model="form[key]" type="checkbox" :value="value" />{{ value }}
        </label>
      </div>
    </template>
  </template>
  <p>선택하신 사양과 인증 조합은 담당자가 공급 가능 여부를 확인합니다.</p>
  <div class="row quantityrow">
    <b>수량 (개)</b><QuoteQuantity v-model="form.quantity" name="요청" />
  </div>
</template>
