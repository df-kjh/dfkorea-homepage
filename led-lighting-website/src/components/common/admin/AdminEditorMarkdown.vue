<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import MarkdownEditor from '@/components/common/MarkdownEditor.vue'

const model = defineModel<string>({ required: true })
defineProps<{ placeholder?: string }>()
const preview = ref(true)
let screen: MediaQueryList | undefined
function syncPreview() {
  preview.value = !screen?.matches
}
// 좁은 화면은 입력 영역을 우선하고 툴바로 미리보기를 열 수 있게 한다.
onMounted(() => {
  screen = window.matchMedia?.('(max-width: 760px)')
  syncPreview()
  screen?.addEventListener('change', syncPreview)
})
onBeforeUnmount(() => screen?.removeEventListener('change', syncPreview))
</script>
<template>
  <MarkdownEditor
    v-model="model"
    :preview="preview"
    :placeholder="placeholder"
    height="clamp(320px, 55dvh, 580px)"
  />
</template>
