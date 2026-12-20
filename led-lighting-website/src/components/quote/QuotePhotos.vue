<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import { validatePhoto } from '@/composables/quote-draft'
import type { QuotePhoto } from '@/types/quote'
import QuoteIcon from '@/components/common/quote/QuoteIcon.vue'

const props = defineProps<{ itemId: string }>()
const { draft } = useQuoteDraft()
// 저장 전에는 기존 파일의 서버 식별자와 원본 미리보기를 변경하지 않는다.
// 새로 선택한 파일의 임시 URL만 이 편집기가 소유한다.
const previous = draft.photos.filter((photo) => photo.itemId === props.itemId)
const photos = ref(
  previous.map((photo) => ({
    source: photo as QuotePhoto | File,
    preview: photo.preview,
    name: photo.file.name,
  })),
)
const error = ref('')
const count = computed(
  () => draft.photos.filter((photo) => photo.itemId !== props.itemId).length + photos.value.length,
)

function release(index: number) {
  const photo = photos.value[index]
  if (photo?.source instanceof File) URL.revokeObjectURL(photo.preview)
}
function remove(index: number) {
  release(index)
  photos.value.splice(index, 1)
  error.value = ''
}
function choose(event: Event, replacement?: number) {
  const input = event.target as HTMLInputElement
  error.value = ''
  for (const file of Array.from(input.files || [])) {
    const reason = validatePhoto(file, count.value - (replacement === undefined ? 0 : 1))
    if (reason) {
      error.value = reason
      break
    }
    const photo = { source: file, name: file.name, preview: URL.createObjectURL(file) }
    if (replacement !== undefined) {
      release(replacement)
      photos.value.splice(replacement, 1, photo)
      break
    }
    photos.value.push(photo)
  }
  input.value = ''
}
onBeforeUnmount(() => photos.value.forEach((_, i) => release(i)))
defineExpose({ files: () => photos.value.map((photo) => photo.source) })
</script>
<template>
  <h3>현장·제품 사진 <small>선택</small></h3>
  <label class="upload">
    <QuoteIcon name="ImagePlus" />사진 추가 (전체 {{ count }}/3)
    <input
      type="file"
      multiple
      accept="image/jpeg,image/png,image/webp"
      :disabled="draft.busy"
      @change="choose"
    />
  </label>
  <div class="photos">
    <div v-for="(photo, index) in photos" :key="photo.preview">
      <img :src="photo.preview" :alt="photo.name" />
      <button
        type="button"
        :aria-label="photo.name + ' 삭제'"
        :disabled="draft.busy"
        @click="remove(index)"
      >
        <QuoteIcon name="X" />
      </button>
      <label class="replace"
        >교체<input
          type="file"
          :aria-label="photo.name + ' 교체'"
          accept="image/jpeg,image/png,image/webp"
          :disabled="draft.busy"
          @change="choose($event, index)"
      /></label>
    </div>
  </div>
  <p v-if="error" role="alert" class="error">{{ error }}</p>
  <small>JPG, PNG, WebP · 장당 5MB 이하 · 개인정보는 가려 주세요.</small>
</template>

<style scoped>
.replace {
  position: relative;
  cursor: pointer;
  text-align: center;
  padding: 5px;
  font-size: 14px;
}
.replace:focus-within {
  outline: 2px solid #ad7623;
}
.replace input {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}
</style>
