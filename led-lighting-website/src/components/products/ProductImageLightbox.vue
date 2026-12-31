<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ZoomIn, ZoomOut } from 'lucide-vue-next'
import type { ProductGalleryImage } from '@/types/product-gallery'
import ProductDetailPhoto from './ProductDetailPhoto.vue'

interface Props {
  image: ProductGalleryImage | null
  title: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  close: []
}>()

const isBodyScrollLocked = ref(false)
const previousBodyOverflow = ref('')
const viewport = ref<HTMLElement>()
const zoomed = ref(false)
const canZoom = computed(() => {
  const url = props.image?.url
  // 크린룸 배선 사진은 전용 picture의 잘림 범위를 지켜야 구형 마개가 노출되지 않는다.
  return url?.startsWith('/images/catalog/') && url !== '/images/catalog/50.webp'
})

watch(
  () => props.image?.url,
  () => {
    zoomed.value = false
  },
)

async function toggleZoom(event?: MouseEvent) {
  const area = viewport.value
  const photo = area?.querySelector('img')
  if (!canZoom.value || !area || !photo) return
  const rect = photo.getBoundingClientRect()
  // 사진을 누르면 그 지점을, 도구 버튼을 누르면 사진 가운데를 기준으로 확대한다.
  const x = event && rect.width ? (event.clientX - rect.left) / rect.width : 0.5
  const y = event && rect.height ? (event.clientY - rect.top) / rect.height : 0.5
  zoomed.value = !zoomed.value
  await nextTick()
  if (zoomed.value) {
    area.scrollLeft = photo.offsetWidth * x - area.clientWidth / 2
    area.scrollTop = photo.offsetHeight * y - area.clientHeight / 2
    area.focus({ preventScroll: true })
  }
}

const close = () => {
  emit('close')
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.image) {
    close()
  }
}

watch(
  () => props.image,
  (image) => {
    if (!import.meta.client) return

    if (image && !isBodyScrollLocked.value) {
      previousBodyOverflow.value = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      isBodyScrollLocked.value = true
      return
    }

    if (!image && isBodyScrollLocked.value) {
      document.body.style.overflow = previousBodyOverflow.value
      isBodyScrollLocked.value = false
    }
  },
  { immediate: true },
)

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  if (isBodyScrollLocked.value) {
    document.body.style.overflow = previousBodyOverflow.value
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="image"
      class="fixed inset-0 z-[9999] bg-[#101a2a]/95 flex flex-col"
      role="dialog"
      aria-modal="true"
      :aria-label="`${title} 이미지 크게 보기`"
      @click.self="close"
    >
      <div class="flex items-center justify-between gap-4 px-4 py-3 md:px-6 text-white">
        <p class="flex-1 min-w-0 text-sm md:text-base font-medium truncate">
          {{ image.alt }}
        </p>
        <button
          v-if="canZoom"
          type="button"
          class="shrink-0 inline-flex items-center gap-2 h-11 px-4 rounded-full bg-[#ffffff]/15 hover:bg-[#ffffff]/25 text-sm font-medium"
          :aria-pressed="zoomed"
          @click="toggleZoom()"
        >
          <component :is="zoomed ? ZoomOut : ZoomIn" :size="18" aria-hidden="true" />
          {{ zoomed ? '화면에 맞춤' : '확대' }}
        </button>
        <button
          type="button"
          class="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#ffffff]/15 hover:bg-[#ffffff]/25 transition-colors"
          aria-label="이미지 상세보기 닫기"
          @click="close"
        >
          <span class="material-symbols-outlined text-2xl">close</span>
        </button>
      </div>

      <div
        ref="viewport"
        class="flex-1 min-h-0 flex overflow-auto overscroll-contain mx-4 mb-6 md:mx-8"
        :class="{ zoomed }"
        :tabindex="zoomed ? 0 : undefined"
        @click.self="close"
      >
        <ProductDetailPhoto
          :src="image.url"
          :alt="image.alt"
          class="flex-none m-auto max-w-full max-h-full object-contain"
          :class="{ 'cursor-zoom-in': canZoom && !zoomed }"
          :draggable="canZoom ? false : undefined"
          @click="toggleZoom"
        />
      </div>

      <p v-if="image.description" class="px-4 pb-5 text-center text-sm md:text-base text-[#e4eaff]">
        {{ image.description }}
      </p>
    </div>
  </Teleport>
</template>

<style scoped>
/* 모바일에서는 두 배만 키워도 도면의 작은 글자가 남으므로 최소 가로 폭을 확보한다.
   이미지의 자동 여백은 스크롤할 때 사라져 왼쪽 위 모서리까지 이동할 수 있다. */
.zoomed > img {
  width: max(200%, 1080px);
  height: auto;
  max-width: none;
  max-height: none;
  cursor: zoom-out;
  align-self: flex-start;
}
</style>
