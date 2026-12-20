<template>
  <AdminEditorLayout
    ref="editor"
    :title="isEditMode ? '인증서 수정' : '인증서 등록'"
    :sections="{ general: '기본 정보', files: '인증 자료' }"
    :editing="isEditMode"
    :saving="submitting"
    :loading="loading"
    :uploading="imageUpload.uploading.value"
    :draft="formData"
    @save="handleSubmit"
    @cancel="returnToList"
    ><section class="ae-block" tabindex="-1" id="general">
      <h2>기본 정보</h2>
      <div class="ae-grid">
        <label class="ae-field" id="name"
          ><span>인증서 이름<b class="ae-required">필수</b></span
          ><input
            class="ae-input"
            v-model="formData.name"
            placeholder="예: KS 인증"
            required /></label
        ><label class="ae-field" id="issuingOrganization"
          ><span>발급 기관<b class="ae-required">필수</b></span
          ><input
            class="ae-input"
            v-model="formData.issuingOrganization"
            placeholder="예: 한국표준협회"
            required
        /></label>
      </div>
      <div class="ae-grid">
        <div class="ae-field">
          <span>구분</span
          ><BaseSelectBox
            v-model="selectedCategory"
            :options="categoryOptions"
            @update:model-value="handleCategoryChange"
          />
        </div>
        <label v-if="isCustomCategory" class="ae-field"
          >새 구분<input class="ae-input" v-model="customCategory" placeholder="구분을 입력하세요"
        /></label>
      </div>
    </section>
    <section class="ae-block" tabindex="-1" id="files">
      <h2>인증 자료</h2>
      <div class="ae-grid">
        <div class="ae-field">
          인증 마크<span class="ae-help">투명 배경의 PNG를 권장합니다.</span
          ><ImageUploader v-model="formData.markImage" />
        </div>
        <div class="ae-field">
          인증서 PDF<span class="ae-help">인증 카드를 클릭하면 이 파일이 열립니다.</span
          ><PDFUploader v-model="formData.certificatePdf" />
        </div>
      </div></section
  ></AdminEditorLayout>
</template>
<script setup lang="ts">
import AdminEditorLayout from '@/components/common/admin/AdminEditorLayout.vue'
import { editorReturn } from '@/components/common/admin/editor-return'

import { ref, computed, onMounted, provide, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useToast } from '@/composables/useToast'
import { useImageUpload } from '@/composables/useImageUpload'
import { certificatesAPI } from '@/api'
import type { Certificate, CreateCertificateDto } from '@/types'
import ImageUploader from '@/components/common/ImageUploader.vue'
import BaseSelectBox from '@/components/common/BaseSelectBox.vue'
import PDFUploader from '@/components/common/PDFUploader.vue'
import { getServerValidationMessage } from '@/utils/http-error'

const editor = ref<InstanceType<typeof AdminEditorLayout>>()
const returnToList = () => router.push(editorReturn(route.query, 'certificates'))

const router = useRouter()
const route = useRoute()
const toast = useToast()
const imageUpload = useImageUpload('certificates')

// ImageUploader에서 사용할 수 있도록 provide
provide('imageUpload', imageUpload)

const certificateId = route.params.id as string
const isEditMode = computed(() => !!certificateId && certificateId !== 'new')

const formData = ref<CreateCertificateDto>({
  name: '',
  issuingOrganization: '',
  category: '',
  markImage: '',
  certificatePdf: '',
})

const submitting = ref(false)
const loading = ref(isEditMode.value)
const existingCategories = ref<string[]>([])
const selectedCategory = ref<string>('')
const customCategory = ref<string>('')
const isCustomCategory = computed(() => selectedCategory.value === '__custom__')

const isFormValid = computed(() => {
  return formData.value.name.trim() && formData.value.issuingOrganization.trim()
})

// 카테고리 옵션
const categoryOptions = computed(() => {
  const options: { label: string; value: string }[] = [
    { label: '선택 안 함', value: '' },
    ...existingCategories.value.map((cat) => ({ label: cat, value: cat })),
    { label: '직접 입력', value: '__custom__' },
  ]
  return options
})

const handleCategoryChange = () => {
  if (selectedCategory.value === '__custom__') {
    formData.value.category = customCategory.value
  } else {
    formData.value.category = selectedCategory.value
    customCategory.value = ''
  }
}

// customCategory가 변경될 때마다 formData 업데이트
watch(customCategory, (newValue) => {
  if (isCustomCategory.value) {
    formData.value.category = newValue
  }
})

const loadExistingCategories = async (): Promise<void> => {
  try {
    const { data } = await certificatesAPI.getAll()
    const categories = data
      .map((cert: Certificate) => cert.category)
      .filter((cat): cat is string => !!cat) // null/undefined/빈 문자열 제거
    existingCategories.value = [...new Set(categories)] // 중복 제거
  } catch (error) {
    console.error('Failed to fetch existing categories:', error)
  }
}

const loadCertificate = async (): Promise<void> => {
  if (!isEditMode.value) return

  try {
    const { data } = await certificatesAPI.getOne(certificateId)
    formData.value = {
      name: data.name,
      issuingOrganization: data.issuingOrganization,
      category: data.category || '',
      markImage: data.markImage || '',
      certificatePdf: data.certificatePdf || '',
    }
    // 기존 카테고리가 있으면 선택
    if (data.category) {
      if (existingCategories.value.includes(data.category)) {
        selectedCategory.value = data.category
      } else {
        selectedCategory.value = '__custom__'
        customCategory.value = data.category
      }
    }
  } catch {
    toast.error('인증서 정보를 불러오는데 실패했습니다')
    returnToList()
  }
}

const handleSubmit = async (): Promise<void> => {
  if (loading.value || submitting.value || imageUpload.uploading.value) return
  if (!isFormValid.value) {
    if (!formData.value.name.trim()) editor.value?.invalid('name', '인증서 이름을 입력해주세요')
    else editor.value?.invalid('issuingOrganization', '발급 기관을 입력해주세요')
    return
  }

  submitting.value = true

  try {
    // 빈 문자열을 undefined로 변환
    const payload = {
      name: formData.value.name.trim(),
      issuingOrganization: formData.value.issuingOrganization.trim(),
      category: formData.value.category?.trim() || undefined,
      markImage: formData.value.markImage?.trim() || undefined,
      certificatePdf: formData.value.certificatePdf?.trim() || undefined,
    }

    if (isEditMode.value) {
      await certificatesAPI.update(certificateId, payload)
      toast.success('인증서가 수정되었습니다')
    } else {
      await certificatesAPI.create(payload as CreateCertificateDto)
      toast.success('인증서가 등록되었습니다')
    }

    editor.value?.markSaved()
    await returnToList()
  } catch (error: unknown) {
    const errorMessage =
      getServerValidationMessage(error) ?? '인증서를 저장하지 못했습니다. 다시 시도해 주세요.'
    toast.error(errorMessage)
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  await loadExistingCategories()
  await loadCertificate()
  loading.value = false
})
</script>
