<script setup lang="ts">
import { computed } from 'vue'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import QuoteIcon from '@/components/common/quote/QuoteIcon.vue'
import QuoteQuantity from '@/components/common/quote/QuoteQuantity.vue'
defineProps<{ readonly?: boolean }>()
const emit = defineEmits<{ edit: [index: number]; remove: [id: string] }>()
const { draft } = useQuoteDraft()
const rows = computed(() =>
  draft.items.map((item) => {
    const photos = draft.photos.filter((p) => p.itemId === item.clientId)
    const specs = [
      item.power && item.power + 'W',
      item.colorTemp && item.colorTemp + 'K',
      ...item.options,
      ...item.certifications,
      item.dimensions,
    ].filter(Boolean)
    return {
      item,
      photos,
      caption: specs.join(' · ') || '사양 상담 후 결정',
      image: item.image || photos[0]?.preview,
    }
  }),
)
</script>
<template>
  <div class="items">
    <article v-for="({ item, photos, caption, image }, index) in rows" :key="item.clientId">
      <div class="itemtop">
        <div class="thumb">
          <img v-if="image" :src="image" alt="" /><QuoteIcon v-else name="PenLine" />
        </div>
        <div class="grow">
          <strong>{{ item.name }}</strong
          ><small v-if="readonly">{{ item.modelName || '직접 입력' }}</small>
          <small>{{ caption }}</small>
        </div>
        <button
          v-if="!readonly"
          class="remove"
          :disabled="draft.busy"
          @click="emit('remove', item.clientId)"
          :aria-label="item.name + ' 삭제'"
        >
          <QuoteIcon name="X" />
        </button>
        <b v-else class="amount">{{ item.quantity.toLocaleString() }}개</b>
      </div>
      <p v-if="item.description" class="desc">{{ item.description }}</p>
      <div class="photos" v-if="photos.length">
        <div v-for="p in photos" :key="p.clientId">
          <a :href="p.preview" target="_blank" rel="noopener"
            ><img :src="p.preview" :alt="p.file.name" /></a
          ><small v-if="p.error" class="error">{{ p.error }}</small>
        </div>
      </div>
      <div class="row controls" v-if="!readonly">
        <button
          class="edit"
          :disabled="draft.busy"
          @click="emit('edit', index)"
          :aria-label="item.name + ' 사양 수정'"
        >
          <QuoteIcon name="Pencil" />사양 수정</button
        ><QuoteQuantity
          v-model="item.quantity"
          :name="item.name || '제품'"
          :disabled="draft.busy"
        />
      </div>
    </article>
  </div>
</template>
