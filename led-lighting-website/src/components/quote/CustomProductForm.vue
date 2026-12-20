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
      placeholder="예) 차량 통행 시 밝아지는 센서등"
    ></textarea>
  </label>
  <fieldset class="custom-specs">
    <legend>전력·색온도·규격·인증 입력 <small>선택</small></legend>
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
  </fieldset>
  <QuotePhotos ref="photos" :item-id="itemId" />
  <div class="row quantityrow">
    <b>수량 (개)</b><QuoteQuantity v-model="form.quantity" name="요청" />
  </div>
</template>
