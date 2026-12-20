<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { Phone, Mail, ArrowUpRight } from 'lucide-vue-next'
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
          온라인 견적 요청 <ArrowUpRight :size="21" aria-hidden="true" />
        </PublicAction>
      </div>
      <div class="contact-options">
        <PublicAction variant="text" @click="handlePhoneContact">
          <Phone :size="20" aria-hidden="true" /><span>{{ companyPhone }}</span
          ><small>{{ isMobile ? '전화 걸기' : '전화번호 복사' }}</small>
        </PublicAction>
        <PublicAction variant="text" @click="handleEmailContact">
          <Mail :size="20" aria-hidden="true" /><span>{{ companyEmail }}</span
          ><small>{{ isMobile ? 'Gmail 열기' : '이메일 복사' }}</small>
        </PublicAction>
      </div>
    </div>
  </section>
</template>
<style scoped>
.home-contact {
  padding-block: clamp(84px, 10vw, 174px) clamp(65px, 6vw, 90px);
  color: white;
  background:
    linear-gradient(180deg, #080f1c33, #080f1c8f 55%, #080f1c),
    linear-gradient(90deg, transparent, #080f1c7a 40%, #080f1c7a 60%, transparent),
    #080f1c url('/videos/light-space.jpg') center / cover;
}
.contact-layout {
  text-align: center;
}
.contact-layout .public-eyebrow {
  color: #b7d8ff;
}
.contact-layout h2 {
  margin-top: 20px;
  font-size: clamp(34px, 5vw, 84px);
  letter-spacing: -0.06em;
  font-weight: 590;
  line-height: 1.22;
}
.contact-description {
  margin: 18px 0 32px;
  font-size: clamp(16px, 1.35vw, 21px);
  color: #e4ecf9;
  letter-spacing: -0.025em;
  word-break: keep-all;
  text-wrap: balance;
}
.contact-layout :deep([data-contact-quote]) {
  padding: 17px 26px;
  border-radius: 40px;
  gap: 20px;
}
.contact-options {
  display: flex;
  width: fit-content;
  max-width: 100%;
  margin: clamp(48px, 6vw, 98px) auto 0;
  gap: clamp(32px, 5vw, 80px);
}
.contact-options :deep(.public-action) {
  min-width: 0;
  padding-block: 16px;
  gap: 12px;
  color: white;
  border-bottom-color: #ffffff40;
  text-align: left;
  font-size: clamp(16px, 1.4vw, 22px);
  font-weight: 500;
  letter-spacing: -0.01em;
}
.contact-options :deep(.public-action:hover) {
  color: #a8c1ff;
}
.contact-options small {
  color: #cad6ea;
  flex: none;
  font-size: 13px;
  margin-left: 16px;
}
.contact-options svg {
  flex-shrink: 0;
  color: #bad7ff;
}
@media (max-width: 930px) {
  .contact-options {
    flex-direction: column;
    gap: 0;
  }
  .contact-options small {
    margin-left: auto;
  }
}
@media (max-width: 440px) {
  .contact-options :deep(.public-action) {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 4px 14px;
  }
  .contact-options svg {
    grid-row: span 2;
  }
  .contact-options small {
    margin-left: 0;
  }
}
</style>
