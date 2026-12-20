<template>
  <AdminEditorLayout
    ref="editor"
    :title="isEditMode ? '제품 수정' : '제품 등록'"
    :sections="{
      general: '기본 정보',
      images: '제품 사진',
      specs: '제품 사양',
      description: '기타 사항',
      detail: '제품 상세',
      display: '홈페이지 노출',
    }"
    :editing="isEditMode"
    :saving="saving"
    :loading="loading"
    :uploading="imageUpload.uploading.value"
    :draft="formData"
    :busy="aiGenerating"
    @save="handlePublish"
    @cancel="returnToList"
    ><section class="ae-block" tabindex="-1" id="general">
      <h2>기본 정보</h2>
      <label class="ae-field" id="name"
        ><span>제품명<b class="ae-required">필수</b></span
        ><input
          class="ae-input"
          v-model="formData.name"
          placeholder="예: Pro-Series High Bay LED"
          required
      /></label>
      <div class="ae-grid">
        <div id="category" class="ae-field" tabindex="-1">
          <span>카테고리<b class="ae-required">필수</b></span
          ><BaseSelectBox
            v-model="formData.category"
            :options="productCategoryOptions"
            placeholder="카테고리 선택"
          />
        </div>
        <label class="ae-field" id="modelName"
          ><span>모델명<b class="ae-required">필수</b></span
          ><input
            class="ae-input"
            v-model="formData.modelName"
            placeholder="예: LED-PRO-150W"
            required
        /></label>
      </div>
    </section>
    <section class="ae-block" tabindex="-1" id="images">
      <h2>제품 사진</h2>
      <div class="ae-images">
        <div v-for="(item, index) in formData.images" :key="index" class="ae-field">
          <span
            >{{ index ? '추가 사진 ' + index : '대표 사진'
            }}<b v-if="!index" class="ae-required">필수</b></span
          >
          <ImageUploader v-model="item.image" :alt="item.description || formData.name" />
          <input
            class="ae-input"
            v-model="item.description"
            placeholder="사진 설명 (선택)"
            :aria-label="`제품 사진 ${index + 1} 설명`"
          />
        </div>
      </div>
    </section>
    <section class="ae-block" tabindex="-1" id="specs">
      <h2>제품 사양</h2>
      <div class="ae-grid">
        <label class="ae-field" id="dimensions"
          ><span>크기 ({{ PRODUCT_UNITS.dimensions }})<b class="ae-required">필수</b></span
          ><input
            class="ae-input"
            v-model="formData.dimensions"
            placeholder="예: 1200 x 45 x 60"
            required /></label
        ><label class="ae-field" id="lifespan"
          ><span>수명 ({{ PRODUCT_UNITS.lifespan }})<b class="ae-required">필수</b></span
          ><input
            class="ae-input"
            v-model="formData.lifespan"
            placeholder="예: 50000"
            required
            type="number"
            step="1"
            min="1"
        /></label>
      </div>
      <div class="ae-grid">
        <div v-for="spec in variants" :key="spec.key" :id="spec.key" class="ae-field">
          <div class="ae-heading">
            <span
              >{{ spec.title }} ({{ PRODUCT_UNITS[spec.key] }})<b class="ae-required">필수</b></span
            >
            <button class="adm-button" type="button" @click="formData[spec.key].push(0)">
              <Plus :size="15" />{{ spec.title }} 추가
            </button>
          </div>
          <div class="ae-row" v-for="(_, index) in formData[spec.key]" :key="index">
            <input
              v-model="formData[spec.key][index]"
              type="number"
              class="ae-input"
              :aria-label="`${spec.title} ${index + 1}`"
              :step="spec.step"
              :min="spec.step"
              :placeholder="spec.placeholder"
            />
            <button
              v-if="formData[spec.key].length > 1"
              class="adm-button"
              type="button"
              :aria-label="`${spec.title} ${index + 1} 삭제`"
              @click="formData[spec.key].splice(index, 1)"
            >
              <Minus :size="16" />
            </button>
          </div>
        </div>
      </div>
      <div class="ae-grid">
        <label class="ae-field" id="ledChipManufacturer"
          ><span>LED 칩 제조사<b class="ae-required">필수</b></span
          ><input
            class="ae-input"
            v-model="formData.ledChipManufacturer"
            placeholder="예: Samsung, LG"
            required /></label
        ><label class="ae-field" id="powerFactor"
          ><span>역률 (이상)</span
          ><input class="ae-input" v-model="formData.powerFactor" placeholder="예: 0.95" /></label
        ><label class="ae-field" id="luminanceEfficiency"
          ><span>광효율 ({{ PRODUCT_UNITS.luminanceEfficiency }})</span
          ><input
            class="ae-input"
            v-model="formData.luminanceEfficiency"
            placeholder="150"
            type="number"
            step="0.01" /></label
        ><label class="ae-field" id="colorRendering"
          ><span>연색성</span
          ><input class="ae-input" v-model="formData.colorRendering" placeholder="예: Ra 80"
        /></label>
      </div>
      <div id="certifications" class="ae-field">
        <span>인증<b class="ae-required">필수</b></span>
        <div class="ae-choices">
          <label v-for="cert in ['KS', '고효율', '친환경', 'V-CHECK']" :key="cert"
            ><input v-model="formData.certifications" type="checkbox" :value="cert" />{{
              cert
            }}</label
          >
        </div>
      </div>
      <div class="ae-field">
        옵션
        <div class="ae-choices">
          <label
            v-for="option in ['개별디밍', '그룹디밍', '센서', '발전기 비상', '밧데리 비상']"
            :key="option"
            ><input v-model="formData.options" type="checkbox" :value="option" />{{ option }}</label
          >
        </div>
      </div>
    </section>
    <section id="description" class="ae-block" tabindex="-1">
      <div class="ae-heading">
        <h2>기타 사항<b class="ae-required">필수</b></h2>
        <button
          type="button"
          class="adm-button"
          :disabled="!canGenerateDescription || aiGenerating"
          @click="generateAIDescription"
        >
          <Sparkles :size="16" />{{ aiGenerating ? '생성 중' : 'AI로 설명 작성' }}
        </button>
      </div>
      <p class="ae-help" v-if="!canGenerateDescription">
        기본 정보, 대표 사진, 필수 사양을 입력하면 AI로 설명을 작성할 수 있습니다.
      </p>
      <AdminEditorMarkdown
        v-model="formData.description"
        placeholder="설치 방법이나 특이 사항 등 추가 정보를 입력하세요."
      />
    </section>
    <ProductDetailEditor
      id="detail"
      tabindex="-1"
      v-model="formData.detailContent"
      :product="previewProduct"
      :disabled="loading || saving"
    />
    <section class="ae-block" tabindex="-1" id="display">
      <h2>홈페이지 노출</h2>
      <div class="ae-field">
        <div class="ae-choices">
          <label><input type="checkbox" v-model="formData.isNew" />신제품</label
          ><label
            ><input
              type="checkbox"
              v-model="formData.isFeatured"
              :disabled="isFeaturedDisabled"
            />메인 제품</label
          >
        </div>
        <p class="ae-help">{{ featuredHint }}</p>
      </div>
    </section></AdminEditorLayout
  >
</template>
<script setup lang="ts">
import AdminEditorLayout from '@/components/common/admin/AdminEditorLayout.vue'
import { editorReturn } from '@/components/common/admin/editor-return'
import { Minus, Plus, Sparkles } from 'lucide-vue-next'

import { ref, reactive, computed, onMounted, onBeforeUnmount, provide } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { adminOperationTimeoutMessage } from '@/utils/admin-operation-timeout'
import { productsAPI } from '@/api'
import type { Product, ProductDetailContent } from '@/types'
import { useToast } from '@/composables/useToast'
import { useImageUpload } from '@/composables/useImageUpload'
import ImageUploader from '@/components/common/ImageUploader.vue'
import BaseSelectBox from '@/components/common/BaseSelectBox.vue'
import AdminEditorMarkdown from '@/components/common/admin/AdminEditorMarkdown.vue'
import ProductDetailEditor from '@/components/admin/product-detail/ProductDetailEditor.vue'
import {
  cloneDetailContent,
  detailImageUrls,
  prepareDetailContent,
  validateDetailContent,
} from '@/components/admin/product-detail/editor-content'
import { PRODUCT_UNITS } from '@/constants/units'
import { productCategories } from '@/utils/category'

const editor = ref<InstanceType<typeof AdminEditorLayout>>()
const returnToList = () => router.push(editorReturn(route.query, 'products'))

const variants = [
  { key: 'power', title: '전력', step: 0.01, placeholder: '150' },
  { key: 'colorTemp', title: '색 온도', step: 1, placeholder: '예: 3000' },
] as const

const router = useRouter()
const route = useRoute()
const toast = useToast()
const imageUpload = useImageUpload('products')

// ImageUploader에서 사용할 수 있도록 provide
provide('imageUpload', imageUpload)

const isEditMode = computed(() => !!route.params.id)
const saving = ref(false)
const loading = ref(isEditMode.value)
const aiGenerating = ref(false)
const generatedImages = ref<string[]>([])

// 전체 제품 목록 (메인 제품 개수 확인용)
const allProducts = ref<Product[]>([])

// 제품 카테고리 옵션
const productCategoryOptions = productCategories.slice(1).map((cat) => ({
  label: cat.label,
  value: cat.value,
}))

const formData = reactive({
  id: '',
  name: '',
  category: '',
  images: [
    { image: '', description: '' },
    { image: '', description: '' },
    { image: '', description: '' },
  ] as { image: string; description: string }[],
  modelName: '',
  dimensions: '',
  power: [0] as number[],
  lifespan: 0,
  colorTemp: [0] as number[],
  ledChipManufacturer: '',
  certifications: [] as string[],
  powerFactor: '',
  luminanceEfficiency: 0,
  colorRendering: '',
  options: [] as string[],
  description: '',
  detailContent: null as ProductDetailContent | null,
  isNew: false,
  isFeatured: false,
})

const previewProduct = computed<Product>(() => ({
  ...formData,
  createdAt: '',
  updatedAt: '',
}))

// 메인 제품 개수 확인
const featuredCount = computed(() => {
  return allProducts.value.filter((p) => p.isFeatured).length
})

// 메인 제품 스위치 비활성화 여부
const isFeaturedDisabled = computed(() => {
  // 수정 모드에서 현재 제품이 이미 메인 제품인 경우 활성화
  if (isEditMode.value && formData.isFeatured) {
    return false
  }
  // 메인 제품이 4개 이상이면 비활성화
  return featuredCount.value >= 4
})

// 메인 제품 힌트 메시지
const featuredHint = computed(() => {
  if (isEditMode.value && formData.isFeatured) {
    return `현재 메인 제품: ${featuredCount.value}개`
  }
  if (featuredCount.value >= 4) {
    return '메인 제품은 최대 4개까지만 설정할 수 있습니다'
  }
  return `현재 메인 제품: ${featuredCount.value}/4개`
})

const fetchAllProducts = async (): Promise<void> => {
  try {
    const { data } = await productsAPI.getAll()
    allProducts.value = data
  } catch (error) {
    console.error('Failed to fetch products:', error)
  }
}

const fetchProduct = async (id: string): Promise<void> => {
  loading.value = true
  try {
    const { data } = await productsAPI.getOne(id)
    // Nested arrays/objects from the API must not be mutated by editing or padding the form.
    Object.assign(formData, JSON.parse(JSON.stringify(data)), {
      detailContent: cloneDetailContent(data.detailContent),
      options: [...(data.options || [])],
    })
    // images 배열이 3개 미만이면 빈 항목으로 채움
    while (formData.images.length < 3) {
      formData.images.push({ image: '', description: '' })
    }
  } catch (error) {
    console.error('Failed to fetch product:', error)
    toast.error('제품 정보를 불러오는데 실패했습니다')
    returnToList()
  } finally {
    loading.value = false
  }
}

const invalid = (key: string, message: string) => {
  editor.value?.invalid(key, message)
  return false
}

const validateForm = (): boolean => {
  if (!formData.name.trim()) {
    return invalid('name', '제품명을 입력해주세요')
  }
  if (!formData.category) {
    return invalid('category', '카테고리를 선택해주세요')
  }
  if (!formData.images[0]?.image) {
    return invalid('images', '최소 1개의 이미지를 업로드해주세요')
  }
  if (!formData.modelName.trim()) {
    return invalid('modelName', '모델명을 입력해주세요')
  }
  if (!formData.dimensions.trim()) {
    return invalid('dimensions', '크기를 입력해주세요')
  }
  const validPower = formData.power.filter((p) => p > 0)
  if (validPower.length === 0) {
    return invalid('power', '최소 1개의 전력을 입력해주세요')
  }
  if (!formData.lifespan || formData.lifespan <= 0) {
    return invalid('lifespan', '수명을 입력해주세요')
  }
  const validColorTemp = formData.colorTemp.filter((c) => c > 0)
  if (validColorTemp.length === 0) {
    return invalid('colorTemp', '최소 1개의 색 온도를 입력해주세요')
  }
  if (!formData.ledChipManufacturer.trim()) {
    return invalid('ledChipManufacturer', 'LED 칩 제조 회사를 입력해주세요')
  }
  if (formData.certifications.length === 0) {
    return invalid('certifications', '최소 1개의 인증을 선택해주세요')
  }
  if (!formData.description.trim()) {
    return invalid('description', '기타 사항을 입력해주세요')
  }
  const detailErrors = validateDetailContent(formData.detailContent)
  if (detailErrors.length) {
    return invalid('detail', detailErrors[0]!.message)
  }
  return true
}

const handlePublish = async (): Promise<void> => {
  if (
    loading.value ||
    saving.value ||
    imageUpload.uploading.value ||
    aiGenerating.value ||
    !validateForm()
  )
    return

  saving.value = true
  try {
    // 빈 이미지 제거 (image URL이 없는 항목 제거)
    const images = formData.images.filter((img) => img.image.trim() !== '')
    // 빈 전력/색온도 제거 (0 이하 제거)
    const power = formData.power.filter((p) => p > 0)
    const colorTemp = formData.colorTemp.filter((c) => c > 0)
    const luminanceEfficiency =
      formData.luminanceEfficiency > 0 ? formData.luminanceEfficiency : undefined
    const detailContent = prepareDetailContent(formData.detailContent)

    if (isEditMode.value) {
      await productsAPI.update(formData.id, {
        name: formData.name,
        category: formData.category,
        images,
        modelName: formData.modelName,
        dimensions: formData.dimensions,
        power,
        lifespan: formData.lifespan,
        colorTemp,
        ledChipManufacturer: formData.ledChipManufacturer,
        certifications: formData.certifications,
        powerFactor: formData.powerFactor || undefined,
        luminanceEfficiency,
        colorRendering: formData.colorRendering || undefined,
        options: formData.options,
        description: formData.description,
        detailContent,
        isNew: formData.isNew,
        isFeatured: formData.isFeatured,
      })
      toast.success('제품이 수정되었습니다')
    } else {
      await productsAPI.create({
        name: formData.name,
        category: formData.category,
        images,
        modelName: formData.modelName,
        dimensions: formData.dimensions,
        power,
        lifespan: formData.lifespan,
        colorTemp,
        ledChipManufacturer: formData.ledChipManufacturer,
        certifications: formData.certifications,
        powerFactor: formData.powerFactor || undefined,
        luminanceEfficiency,
        colorRendering: formData.colorRendering || undefined,
        options: formData.options,
        description: formData.description,
        detailContent,
        isNew: formData.isNew,
        isFeatured: formData.isFeatured,
      })
      toast.success('제품이 추가되었습니다')
    }

    // 등록 완료 후 사용되지 않은 임시 이미지 삭제
    await imageUpload.cleanupUnusedImages([
      ...images.map((img) => img.image),
      ...detailImageUrls(detailContent),
    ])

    editor.value?.markSaved()
    await returnToList()
  } catch (error) {
    console.error('Failed to save product:', error)
    toast.error('저장에 실패했습니다')
  } finally {
    saving.value = false
  }
}

// AI 자동생성 가능 여부
const canGenerateDescription = computed(() => {
  const validPower = formData.power.filter((p) => p > 0)
  const validColorTemp = formData.colorTemp.filter((c) => c > 0)

  return (
    formData.name.trim() !== '' &&
    formData.category !== '' &&
    (formData.images[0]?.image ?? '') !== '' &&
    formData.modelName.trim() !== '' &&
    formData.dimensions.trim() !== '' &&
    validPower.length > 0 &&
    formData.lifespan > 0 &&
    validColorTemp.length > 0 &&
    formData.ledChipManufacturer.trim() !== ''
  )
})

// AI 제품 설명 및 이미지 생성
const generateAIDescription = async (): Promise<void> => {
  if (!canGenerateDescription.value) {
    toast.error('모든 필수 정보를 입력해주세요')
    return
  }

  if (formData.description.trim() && !confirm('작성한 기타 사항을 AI 설명으로 교체하시겠습니까?'))
    return
  const previousDescription = formData.description
  aiGenerating.value = true
  generatedImages.value = []

  try {
    const { data } = await productsAPI.generateDescription({
      name: formData.name,
      category: formData.category,
      images: formData.images.filter((img) => img.image.trim() !== '').map((img) => img.image),
      modelName: formData.modelName,
      dimensions: formData.dimensions,
      power: formData.power.filter((p) => p > 0),
      lifespan: formData.lifespan,
      colorTemp: formData.colorTemp.filter((c) => c > 0),
      ledChipManufacturer: formData.ledChipManufacturer,
      certifications: formData.certifications,
    })

    // 응답이 늦게 도착한 경우 생성 요청 후 직접 작성한 설명을 우선 보존한다.
    if (
      !editor.value ||
      (formData.description !== previousDescription &&
        !confirm(
          'AI 설명을 만드는 동안 기타 사항이 변경되었습니다. 지금 작성한 내용을 AI 설명으로 교체하시겠습니까?',
        ))
    )
      return
    formData.description = data.description

    // 생성된 이미지 저장
    generatedImages.value = data.generatedImages || []

    toast.success(`제품 설명이 생성되었습니다! (${generatedImages.value.length}개의 이미지 포함)`)
  } catch (error: unknown) {
    console.error('Failed to generate description:', error)
    const axiosError = error as { response?: { status?: number } }
    const timeoutMessage = adminOperationTimeoutMessage(error)
    if (timeoutMessage) {
      toast.error(timeoutMessage, 10000)
    } else if (axiosError.response?.status === 503) {
      toast.error('AI 서비스를 사용할 수 없습니다')
    } else {
      toast.error('설명 생성에 실패했습니다')
    }
  } finally {
    aiGenerating.value = false
  }
}

onMounted(async () => {
  await fetchAllProducts()
  if (isEditMode.value) {
    await fetchProduct(route.params.id as string)
  }
})

onBeforeUnmount(async () => {
  // 페이지 이탈 시 임시 이미지 정리 (등록이 완료되지 않은 경우)
  if (!saving.value) {
    await imageUpload.clearTempImages()
  }
})
</script>
