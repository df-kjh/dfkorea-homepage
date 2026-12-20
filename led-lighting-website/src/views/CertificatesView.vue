<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { certificatesAPI } from '@/api'
import type { Certificate } from '@/types'
import { normalizeCertificateCategory } from '@/utils/certificate-category'
import PublicPageHeader from '@/components/common/site/PublicPageHeader.vue'
import PublicAction from '@/components/common/site/PublicAction.vue'

const certificates = ref<Certificate[]>([])
const loading = ref(true)
const error = ref(false)
const groupedCertificates = computed(() => {
  const groups: Record<string, Certificate[]> = {}
  certificates.value.forEach((certificate) => {
    const category = normalizeCertificateCategory(certificate.category)
    ;(groups[category] ||= []).push(certificate)
  })
  return groups
})
async function fetchCertificates() {
  loading.value = true
  error.value = false
  try {
    certificates.value = (await certificatesAPI.getAll()).data
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
}
onMounted(fetchCertificates)
</script>
<template>
  <div class="certificates-page">
    <PublicPageHeader
      label="Certificates"
      image="/images/home/led-array.jpg"
      title="인증 자료"
      description="인증 종류별로 원본 PDF를 확인하고 내려받으세요."
    />
    <section class="public-container certificate-collection" aria-label="인증 구분별 자료">
      <div v-if="loading" class="public-status" role="status">
        <p>인증 자료를 불러오는 중입니다.</p>
      </div>
      <div v-else-if="error" class="public-status" role="alert">
        <p>인증 자료를 불러오지 못했습니다.<br />잠시 후 다시 확인해 주세요.</p>
        <PublicAction type="button" data-certificate-retry @click="fetchCertificates"
          >다시 불러오기 <span aria-hidden="true">↗</span></PublicAction
        >
      </div>
      <div v-else-if="!certificates.length" class="public-status">
        <p>등록된 인증서가 없습니다.</p>
      </div>
      <div v-else>
        <div class="certificate-collection__rail">
          <p>{{ certificates.length }}개의 등록 문서</p>
        </div>
        <div class="certificate-category-grid">
          <NuxtLink
            v-for="(certs, category, index) in groupedCertificates"
            :key="category"
            :to="`/certificates/${encodeURIComponent(category)}`"
            class="certificate-category"
            data-certificate-category
            ><div class="certificate-category__top">
              <span>{{ String(index + 1).padStart(2, '0') }}</span
              ><span aria-hidden="true">↗</span>
            </div>
            <svg class="certificate-category__document" viewBox="0 0 48 58" aria-hidden="true">
              <path
                d="M8 2h24l10 10v44H8zM32 2v12h10M16 25h18M16 33h18M16 41h12"
                fill="none"
                stroke="currentColor"
                stroke-width="1"
              />
            </svg>
            <h2>{{ category }}</h2>
            <p>{{ certs.length }}개의 인증서 <span>자료 보기</span></p></NuxtLink
          >
        </div>
        <p class="certificate-collection__note">
          인증의 세부 내용과 적용 범위는 각 등록 문서에서 확인해 주세요.
        </p>
      </div>
    </section>
  </div>
</template>
<style scoped>
.certificates-page {
  background: var(--df-paper);
  min-height: 70vh;
}
.certificate-collection {
  padding-bottom: 88px;
}
.certificate-collection__rail {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  align-items: center;
  padding: 36px 0 20px;
  flex-wrap: wrap;
}
.certificate-collection__rail > p {
  margin: 0;
  line-height: 1.6;
  font-size: var(--df-font-label, 14px);
  color: var(--df-muted);
}
.certificate-category-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}
.certificate-category {
  display: block;
  min-width: 0;
  padding: clamp(19px, 1.9vw, 32px);
  color: var(--df-ink);
  background: var(--df-surface);
  border: 1px solid var(--df-line);
  text-decoration: none;
  transition:
    transform 0.2s,
    background-color 0.2s,
    border-color 0.2s;
}
.certificate-category:hover {
  transform: translateY(-2px);
  background: #eef3ff;
  border-color: var(--df-accent);
  opacity: 1;
}
.certificate-category__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: inherit;
  letter-spacing: 0.1em;
  font-size: var(--df-font-meta, 13px);
  color: var(--df-muted);
}
.certificate-category__top > span:last-child {
  font-size: 20px;
  line-height: 1;
}
.certificate-category__document {
  display: block;
  width: 41px;
  height: 50px;
  margin: 38px 0 24px;
  color: var(--df-accent);
}
.certificate-category h2 {
  margin: 0;
  font-size: clamp(23px, 2vw, 32px);
  line-height: 1.45;
  letter-spacing: -0.045em;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.certificate-category > p {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  padding-top: 15px;
  border-top: 1px solid var(--df-line);
  margin: 18px 0 0;
  line-height: 1.7;
  font-size: var(--df-font-label, 14px);
  color: var(--df-muted);
  flex-wrap: wrap;
}
.certificate-category > p > span {
  font-size: var(--df-font-control, 16px);
  font-weight: var(--df-weight-control, 600);
}
.certificate-collection__note {
  margin: 24px 0 0;
  line-height: 1.8;
  font-size: var(--df-font-meta, 13px);
  color: var(--df-muted);
}
@media (max-width: 1000px) {
  .certificate-category-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 600px) {
  .certificate-collection {
    padding-bottom: 55px;
  }
  .certificate-category-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .certificate-category {
    display: grid;
    grid-template-columns: 36px 1fr auto;
    align-items: center;
    gap: 6px 14px;
    padding: 19px;
  }
  .certificate-category__document {
    width: 33px;
    height: 42px;
    margin: 0;
    grid-row: 1 / 3;
  }
  .certificate-category__top {
    grid-area: 1 / 3 / 3 / 4;
  }
  .certificate-category__top span:first-child,
  .certificate-category > p > span {
    display: none;
  }
  .certificate-category > p {
    padding: 0;
    margin: 0;
    border: none;
  }
  .certificate-category h2 {
    font-size: 20px;
  }
}
</style>
