<template>
  <AdminEditorLayout
    ref="editor"
    :title="isEditMode ? '게시글 수정' : '게시글 등록'"
    :sections="{ general: '기본 정보', image: '대표 이미지', content: '본문' }"
    :editing="isEditMode"
    :saving="saving"
    :loading="loading"
    :uploading="imageUpload.uploading.value"
    :draft="formData"
    @save="handlePublish"
    @cancel="returnToList"
    ><section class="ae-block" tabindex="-1" id="general">
      <h2>기본 정보</h2>
      <label class="ae-field" id="title"
        ><span>제목<b class="ae-required">필수</b></span
        ><input
          class="ae-input"
          v-model="formData.title"
          placeholder="게시글 제목을 입력하세요"
          required
      /></label>
      <div id="category" class="ae-field" tabindex="-1">
        <span>카테고리<b class="ae-required">필수</b></span
        ><BaseSelectBox
          v-model="formData.category"
          :options="categoryOptions"
          placeholder="카테고리 선택"
        />
      </div>
      <label id="excerpt" class="ae-field"
        ><span>요약<b class="ae-required">필수</b></span
        ><textarea
          rows="3"
          required
          v-model="formData.excerpt"
          class="ae-input"
          placeholder="목록에 표시할 짧은 소개를 입력하세요"
        />
      </label>
    </section>
    <section class="ae-block" tabindex="-1" id="image">
      <h2>대표 이미지<b class="ae-required">필수</b></h2>
      <div class="ae-cover">
        <ImageUploader
          v-model="formData.image"
          tip-title="대표 이미지 추가"
          tip-description="권장 크기 1200 × 630px"
          aspect-ratio="video"
        />
      </div>
    </section>
    <section class="ae-block" tabindex="-1" id="content">
      <h2>본문<b class="ae-required">필수</b></h2>
      <AdminEditorMarkdown v-model="formData.content" /></section
  ></AdminEditorLayout>
</template>
<script setup lang="ts">
import AdminEditorLayout from '@/components/common/admin/AdminEditorLayout.vue'
import { editorReturn } from '@/components/common/admin/editor-return'

import { ref, reactive, computed, onMounted, onBeforeUnmount, provide } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { postsAPI } from '@/api'
import { useToast } from '@/composables/useToast'
import { useImageUpload } from '@/composables/useImageUpload'
import ImageUploader from '@/components/common/ImageUploader.vue'
import BaseSelectBox from '@/components/common/BaseSelectBox.vue'
import AdminEditorMarkdown from '@/components/common/admin/AdminEditorMarkdown.vue'

const editor = ref<InstanceType<typeof AdminEditorLayout>>()
const returnToList = () => router.push(editorReturn(route.query, 'news'))

const router = useRouter()
const route = useRoute()
const toast = useToast()
const imageUpload = useImageUpload('posts')

// ImageUploader에서 사용할 수 있도록 provide
provide('imageUpload', imageUpload)

const isEditMode = computed(() => !!route.params.id)
const saving = ref(false)
const loading = ref(isEditMode.value)

// 카테고리 옵션
const categoryOptions = [
  { label: '회사소식', value: '회사소식' },
  { label: '제품소식', value: '제품소식' },
  { label: '기술정보', value: '기술정보' },
  { label: '산업동향', value: '산업동향' },
]

const formData = reactive({
  id: '',
  title: '',
  excerpt: '',
  content: '',
  category: '',
  image: '',
})

const fetchPost = async (id: string): Promise<void> => {
  loading.value = true
  try {
    const { data } = await postsAPI.getOne(id)
    Object.assign(formData, data)
  } catch (error) {
    console.error('Failed to fetch post:', error)
    toast.error('게시글 정보를 불러오는데 실패했습니다')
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
  if (!formData.title.trim()) {
    return invalid('title', '제목을 입력해주세요')
  }
  if (!formData.category) {
    return invalid('category', '카테고리를 선택해주세요')
  }
  if (!formData.excerpt.trim()) {
    return invalid('excerpt', '요약을 입력해주세요')
  }
  if (!formData.image) {
    return invalid('image', '커버 이미지를 업로드해주세요')
  }
  if (!formData.content.trim()) {
    return invalid('content', '내용을 입력해주세요')
  }
  return true
}

const handlePublish = async (): Promise<void> => {
  if (loading.value || saving.value || imageUpload.uploading.value || !validateForm()) return

  saving.value = true
  try {
    if (isEditMode.value) {
      await postsAPI.update(formData.id, {
        title: formData.title,
        excerpt: formData.excerpt,
        content: formData.content,
        category: formData.category,
        image: formData.image,
      })
      toast.success('게시글이 수정되었습니다')
    } else {
      await postsAPI.create({
        title: formData.title,
        excerpt: formData.excerpt,
        content: formData.content,
        category: formData.category,
        image: formData.image,
      })
      toast.success('게시글이 추가되었습니다')
    }

    // 등록 완료 후 사용되지 않은 임시 이미지 삭제
    await imageUpload.cleanupUnusedImages([formData.image])

    editor.value?.markSaved()
    await returnToList()
  } catch (error) {
    console.error('Failed to save post:', error)
    toast.error('저장에 실패했습니다')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  if (isEditMode.value) {
    await fetchPost(route.params.id as string)
  }
})

onBeforeUnmount(async () => {
  // 페이지 이탈 시 임시 이미지 정리 (등록이 완료되지 않은 경우)
  if (!saving.value) {
    await imageUpload.clearTempImages()
  }
})
</script>
