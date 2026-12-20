<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { QuoteItem } from '@/types/quote'
import { normalizeSpecValues } from '@/composables/quote-draft'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import QuoteQuantity from '@/components/common/quote/QuoteQuantity.vue'
import QuotePhotos from './QuotePhotos.vue'

const props = defineProps<{ item?: QuoteItem }>()
const { uid } = useQuoteDraft()
const itemId = props.item?.clientId ?? uid()
const photos = ref<InstanceType<typeof QuotePhotos> | null>(null)
const form = reactive({
  name: props.item?.name ?? '',
  quantity: props.item?.quantity ?? 1,
  power: props.item?.power ?? '',
  colorTemp: props.item?.colorTemp ?? '',
  dimensions: props.item?.dimensions ?? '',
  certifications: props.item?.certifications.join(', ') ?? '',
  description: props.item?.description ?? '',
})
function selection(): QuoteItem {
  return {
    clientId: itemId,
    kind: 'custom',
    name: form.name.trim(),
    quantity: form.quantity,
    power: form.power === '' ? undefined : Number(form.power),
    colorTemp: form.colorTemp === '' ? undefined : Number(form.colorTemp),
    dimensions: form.dimensions.trim() || undefined,
    certifications: normalizeSpecValues(form.certifications),
    options: [],
    description: form.description.trim(),
    attachmentIds: [],
  }
}
defineExpose({ selection, files: () => photos.value?.files() ?? [] })
</script>

<template>
  <p>정확한 모델명을 몰라도 됩니다. 설치할 곳과 원하는 조명을 알려주세요.</p>
  <label
    >제품 종류 또는 용도<input
      v-model="form.name"
      required
      maxlength="100"
      placeholder="예) 아파트 지하주차장 조명"
  /></label>
  <label
    >필요한 조건<textarea
      v-model="form.description"
      required
      maxlength="2000"
      rows="3"
      placeholder="예) 차량이 지나갈 때만 밝아지는 센서등으로 교체하고 싶습니다."
    ></textarea>
  </label>
  <details>
    <summary>전력·색온도·규격·인증 입력 <small>선택</small></summary>
    <div class="fields">
      <label
        >소비전력(W)<input v-model="form.power" type="number" step="any" min="0.1" max="1000000"
      /></label>
      <label>색온도(K)<input v-model="form.colorTemp" type="number" min="1" max="1000000" /></label>
      <label>규격<input v-model="form.dimensions" maxlength="200" /></label>
      <label
        >필요한 인증<input v-model="form.certifications" placeholder="KS, 고효율" maxlength="200"
      /></label>
    </div>
  </details>
  <QuotePhotos ref="photos" :item-id="itemId" />
  <div class="row quantityrow">
    <b>수량 (개)</b><QuoteQuantity v-model="form.quantity" name="요청" />
  </div>
</template>
