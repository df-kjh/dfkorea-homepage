<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import PublicAction from '@/components/common/site/PublicAction.vue'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import { useToast } from '@/composables/useToast'

interface Props {
  title?: string
  description?: string
  companyEmail?: string
  companyPhone?: string
}
const props = withDefaults(defineProps<Props>(), {
  title: '조명 상담 및 견적',
  description: '설치 장소와 수량을 알려주시면 알맞은 제품을 안내합니다.',
  companyEmail: 'kymkjh2002@dfkorealed.com',
  companyPhone: '032-528-2953',
})
const quote = useQuoteDraft()
const toast = useToast()
let disposed = false
const isMobile = ref(false)
// Use the same initial labels in server HTML and during hydration.
onMounted(() => {
  isMobile.value = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent,
  )
})
async function copyContact(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value)
    if (disposed) return
    toast.success(`${label}가 클립보드에 복사되었습니다`)
  } catch (error) {
    if (disposed) return
    console.error(`Failed to copy ${label}:`, error)
    toast.error(`${label} 복사에 실패했습니다`)
  }
}
function handleEmailContact() {
  if (isMobile.value)
    window.location.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(props.companyEmail)}`
  else void copyContact(props.companyEmail, '이메일 주소')
}
function handlePhoneContact() {
  if (isMobile.value) window.location.href = `tel:${props.companyPhone.replace(/-/g, '')}`
  else void copyContact(props.companyPhone, '전화번호')
}
onBeforeUnmount(() => {
  disposed = true
})
</script>

<template>
  <section class="home-contact" aria-labelledby="contact-title">
    <div class="public-container contact-layout">
      <div>
        <p class="public-eyebrow">CONTACT</p>
        <h2 id="contact-title">{{ title }}</h2>
        <p class="contact-description">{{ description }}</p>
        <PublicAction data-contact-quote variant="light" @click="quote.open">
          온라인 견적 <span aria-hidden="true">↗</span>
        </PublicAction>
      </div>
      <div class="contact-options">
        <PublicAction variant="text" @click="handlePhoneContact">
          <span>{{ companyPhone }}</span
          ><small>{{ isMobile ? '전화 걸기' : '전화번호 복사' }}</small>
        </PublicAction>
        <PublicAction variant="text" @click="handleEmailContact">
          <span>{{ companyEmail }}</span
          ><small>{{ isMobile ? 'Gmail 열기' : '이메일 복사' }}</small>
        </PublicAction>
      </div>
    </div>
  </section>
</template>
<style scoped>
.home-contact {
  padding-block: clamp(64px, 8vw, 128px);
  color: white;
  background: var(--df-ink);
}
.contact-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: clamp(36px, 6vw, 104px);
  align-items: center;
}
.contact-layout .public-eyebrow {
  color: #a8c1ff;
}
.contact-layout h2 {
  margin-top: 16px;
  font-size: clamp(32px, 3.4vw, 60px);
  letter-spacing: -0.055em;
  font-weight: 600;
  line-height: 1.24;
}
.contact-description {
  margin: 20px 0 30px;
  font-size: clamp(16px, 1.3vw, 19px);
  color: #c1ccdc;
  word-break: keep-all;
  white-space: pre-line;
}
.contact-options {
  border-top: 1px solid #ffffff45;
}
.contact-options :deep(.public-action) {
  width: 100%;
  padding-block: 22px;
  gap: 12px;
  color: white;
  border-bottom-color: #ffffff45;
  text-align: left;
  font-size: clamp(16px, 1.6vw, 26px);
  font-weight: 500;
}
.contact-options :deep(.public-action:hover) {
  color: #a8c1ff;
}
.contact-options small {
  color: #c1ccdc;
  flex: none;
  font-size: 14px;
}
@media (max-width: 850px) {
  .contact-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 370px) {
  .contact-options :deep(.public-action) {
    flex-wrap: wrap;
    gap: 6px;
  }
}
</style>
