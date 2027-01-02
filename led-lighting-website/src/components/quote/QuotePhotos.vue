<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import { validatePhoto } from '@/composables/quote-draft'
import type { QuotePhoto } from '@/types/quote'
import QuoteIcon from '@/components/common/quote/QuoteIcon.vue'

const props = defineProps<{ itemId: string }>()
const { draft } = useQuoteDraft()
const mobile = ref(false)
let photoMedia: MediaQueryList | undefined
function syncPicker() {
  mobile.value = photoMedia?.matches ?? false
}
onMounted(() => {
  photoMedia = window.matchMedia('(max-width: 900px), (pointer: coarse)')
  syncPicker()
  photoMedia.addEventListener('change', syncPicker)
})

// 일부 모바일 파일 선택기는 개별 MIME 목록을 지정하면 사진 보관함을 숨긴다.
// 기기 선택기에서만 범위를 넓히고 실제 저장은 validatePhoto의 검증을 거친다.
const accepted = computed(() => (mobile.value ? 'image/*' : 'image/jpeg,image/png,image/webp'))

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
onBeforeUnmount(() => {
  photoMedia?.removeEventListener('change', syncPicker)
  photos.value.forEach((_, i) => release(i))
})
defineExpose({ files: () => photos.value.map((photo) => photo.source) })
</script>
<template>
  <h3>
    현장·제품 사진 <small>선택</small>
    <small v-if="mobile" class="photo-count" aria-live="polite">전체 {{ count }}/3</small>
  </h3>
  <div class="photo-actions">
    <label class="upload">
      <QuoteIcon name="ImagePlus" />{{ mobile ? '갤러리' : `사진 추가 (전체 ${count}/3)` }}
      <input type="file" multiple :accept="accepted" :disabled="draft.busy" @change="choose" />
    </label>
    <label v-if="mobile" class="upload">
      <QuoteIcon name="Camera" />사진 촬영
      <input
        type="file"
        accept="image/*"
        capture="environment"
        :disabled="draft.busy"
        @change="choose"
      />
    </label>
  </div>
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
          :accept="accepted"
          :disabled="draft.busy"
          @change="choose($event, index)"
      /></label>
    </div>
  </div>
  <p v-if="error" role="alert" class="error">{{ error }}</p>
  <small>JPG, PNG, WebP · 장당 5MB 이하 · 개인정보는 가려 주세요.</small>
</template>

<style scoped>
.photo-count {
  float: right;
}
.photo-actions {
  margin-top: 14px;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 10px;
}
#quote-widget .photo-actions .upload {
  min-height: 48px;
  padding-inline: 6px;
}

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
