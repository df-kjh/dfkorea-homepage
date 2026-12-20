<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, CircleAlert, Check } from 'lucide-vue-next'
import './admin-editor.css'

const props = defineProps<{
  title: string
  sections: Record<string, string>
  editing: boolean
  draft: object
  loading: boolean
  saving: boolean
  busy?: boolean
  uploading?: boolean
}>()
defineEmits<{ save: []; cancel: [] }>()
const page = ref<HTMLElement>()
const active = ref(Object.keys(props.sections)[0])
const error = ref('')

const router = useRouter()
let baseline = ''
// 마크다운 입력기가 처음 열리면서 CRLF를 LF로 바꾸더라도 본문을 편집한 것으로 보지 않는다.
function snapshot() {
  return JSON.stringify(props.draft, (_, value) =>
    typeof value === 'string' ? value.replace(/\r\n/g, '\n') : value,
  )
}
function markSaved() {
  baseline = snapshot()
}
watch(
  () => props.loading,
  (loading) => {
    if (!loading) markSaved()
  },
  { immediate: true },
)

// 미리보기·툴바 동작과는 무관하게 실제 폼 값만 비교한다. 인증 미들웨어가
// 로그인 화면으로 이동시키는 경우에는 세션 만료 처리를 방해하지 않는다.
function canLeave() {
  return (
    props.loading ||
    baseline === snapshot() ||
    confirm('저장하지 않은 변경 사항이 있습니다. 이 페이지를 나가시겠습니까?')
  )
}
let removeGuard: (() => void) | undefined
onMounted(() => {
  removeGuard = router.beforeResolve((to) => to.path === '/admin/login' || canLeave())
})
onBeforeUnmount(() => removeGuard?.())
watch(
  () => props.draft,
  () => {
    error.value = ''
  },
  { deep: true },
)
function target(key: string) {
  return page.value?.querySelector<HTMLElement>(`#${key}`)
}
function jump(key: string) {
  const el = target(key)
  el?.scrollIntoView?.({ block: 'start' })
  el?.focus({ preventScroll: true })
}
function invalid(key: string, message: string) {
  error.value = message
  nextTick(() => {
    const el = target(key)
    const focus =
      el?.querySelector<HTMLElement>('[aria-invalid="true"]') ||
      el?.querySelector<HTMLElement>(
        'input:not([type=file]), textarea, [tabindex="0"], [contenteditable=true]',
      ) ||
      el
    focus?.focus({ preventScroll: true })
    focus?.scrollIntoView?.({ block: 'center' })
  })
}
function trackPosition() {
  const keys = Object.keys(props.sections)
  const end =
    window.scrollY > 0 &&
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3
  const key = end
    ? keys.at(-1)
    : [...keys]
        .reverse()
        .find((id) => (target(id)?.getBoundingClientRect().top ?? Infinity) <= 145) || keys[0]
  if (key && key !== active.value) {
    active.value = key
    const link = page.value?.querySelector<HTMLElement>(`[data-jump="${key}"]`)
    const nav = link?.parentElement
    if (nav && link && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = link.offsetLeft - 14
  }
}
onMounted(() => window.addEventListener('scroll', trackPosition, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('scroll', trackPosition))
defineExpose({ invalid, markSaved })
</script>
<template>
  <div ref="page" class="adm-editor">
    <header class="ae-header">
      <div class="ae-bar">
        <button
          type="button"
          class="adm-button ae-back"
          aria-label="목록으로 돌아가기"
          :disabled="saving"
          @click="$emit('cancel')"
        >
          <ArrowLeft :size="18" /><span>목록</span>
        </button>
        <h1 class="adm-title">{{ title }}</h1>
        <button type="button" class="adm-button" :disabled="saving" @click="$emit('cancel')">
          취소
        </button>
        <button
          type="button"
          class="adm-button is-primary"
          data-editor-save
          :disabled="loading || saving || uploading || busy"
          @click="$emit('save')"
        >
          <Check v-if="!saving && !uploading" :size="17" aria-hidden="true" />
          {{ uploading ? '업로드 중' : saving ? '저장 중' : editing ? '수정' : '등록' }}
        </button>
      </div>
      <p v-if="error" role="alert" class="ae-alert"><CircleAlert :size="16" />{{ error }}</p>
    </header>
    <div class="ae-body">
      <nav class="ae-nav" aria-label="편집 항목">
        <button
          v-for="(label, key, index) in sections"
          :key="key"
          type="button"
          :data-jump="key"
          :aria-current="active === key ? 'location' : undefined"
          @click="jump(key)"
        >
          <span>{{ String(index + 1).padStart(2, '0') }}</span
          >{{ label }}
        </button>
      </nav>
      <div v-if="loading" role="status" class="ae-block">정보를 불러오는 중입니다.</div>
      <div v-else class="ae-content" :inert="saving" @input="error = ''" @change="error = ''">
        <slot />
      </div>
    </div>
  </div>
</template>
