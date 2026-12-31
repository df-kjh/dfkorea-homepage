<template>
  <div class="product-detail">
    <CatalogDetail
      v-if="product && story"
      :key="product.id"
      :product="product"
      :story="story"
      :registered-images="detail?.registeredImages ?? []"
      @zoom="openCatalogImage"
    />
    <ProductDetailTemplate
      v-else-if="product"
      :key="product.id"
      :product="displayProduct"
      @quote="quote.addProduct(product, $event)"
      @image-click="handleImageClick"
    />
    <ProductImageLightbox
      :image="selectedImage"
      :title="product?.name || '제품'"
      @close="closeImageViewer"
    />
  </div>
</template>

<script setup lang="ts">
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import { computed, ref, watch } from 'vue'
import type { Product } from '@/types'
import { isDefaultDetail } from '@/components/products/card-photos'
import { EDGE_1018_ANGLE } from '@/components/products/edge-1018'
import { MOLDBAR_ANGLE_PHOTO } from '@/components/products/moldbar'
import type { ProductGalleryImage } from '@/types/product-gallery'
import ProductDetailTemplate from '@/components/products/detail/ProductDetailTemplate.vue'
import CatalogDetail from '@/components/products/detail/catalog/CatalogDetail.vue'
import { getStory } from '@/components/products/detail/catalog/catalog'
import {
  MOLDBAR_PRESET_ID,
  resolveProductDetail,
  sanitizeDetailContent,
} from '@/components/products/detail/content'
import ProductImageLightbox from '@/components/products/ProductImageLightbox.vue'
import { COMPANY_NAME, normalizeBaseUrl, stripMarkdown, toAbsoluteAssetUrl } from '@/utils/seo'
import { withRegisteredImageUrls } from '@/utils/product-images'

const quote = useQuoteDraft()
const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()
const productId = computed(() => String(route.params.id))
const apiBaseUrl = normalizeBaseUrl(String(config.public.apiBaseUrl))
const siteUrl = normalizeBaseUrl(String(config.public.siteUrl))
const assetUrlOptions = { apiBaseUrl, siteUrl }

const { data: product, error } = await useFetch<Product>(
  () => `${apiBaseUrl}/products/${productId.value}`,
  {
    key: computed(() => `product-${productId.value}`),
  },
)

if (error.value || !product.value) {
  throw createError({
    statusCode: 404,
    statusMessage: '제품을 찾을 수 없습니다.',
  })
}

const canonicalUrl = computed(() => `${siteUrl}/products/${product.value?.id || productId.value}`)
const story = computed(() => {
  if (!product.value) return
  // A deliberately customized editorial layout must still match the admin preview.
  const content = sanitizeDetailContent(product.value.detailContent)
  if (!isDefaultDetail(content)) return
  return getStory(product.value.id)
})
// 공유 카드에서도 계단표시등에 다른 회사 로고가 노출되지 않도록 교정본을 사용한다.
const correctedImages = computed(() => {
  const item = story.value
  if (item?.key === 'p09') return [item.front, item.feature[0]![0]].map((path) => siteUrl + path)
  if (item?.key === 'p04') return [siteUrl + item.front]
  // 카드와 공유 미리보기에서는 긴 제품의 끝까지 보이는 사선 사진을 먼저 사용한다.
  if (item?.key === 'mold') return [siteUrl + MOLDBAR_ANGLE_PHOTO, siteUrl + item.front]
  if (item?.key === 'p12') return [siteUrl + item.feature[0]![0], siteUrl + item.front]
  if (item?.key === 'p21') return [siteUrl + item.front, siteUrl + EDGE_1018_ANGLE]
  return []
})
const mainImage = computed(
  () =>
    correctedImages.value[0] ??
    toAbsoluteAssetUrl(product.value?.images?.find((image) => image.image)?.image, assetUrlOptions),
)
const isMoldbar = computed(() => product.value?.id === MOLDBAR_PRESET_ID)
const powerLabel = computed(() =>
  (product.value?.power || []).map((value) => `${value}W`).join('·'),
)
const seoTitle = computed(() =>
  isMoldbar.value
    ? [product.value?.name, product.value?.modelName, powerLabel.value, COMPANY_NAME]
        .filter(Boolean)
        .join(' | ')
    : `${product.value?.name || '제품'} | 제품 정보 | ${COMPANY_NAME}`,
)
const plainDescription = computed(() => {
  if (story.value?.key === 'p21') {
    return '엣지평판 1280×180은 복도와 사무실 통로에 어울리는 40W 조명입니다. 센서형은 M/W(도플러) 센서를 본체에 내장해 외부에 렌즈가 보이지 않습니다.'
  }
  // 크린룸 기본 상세의 등록 설명에는 치수가 포함되어 있어 검색·공유에도 공개 소개를 쓴다.
  // 관리자가 별도 상세를 작성하면 story가 없으므로 기존 등록 설명을 그대로 따른다.
  if (story.value?.key === 'p12') {
    const { tagline, name, variant } = story.value
    return `${tagline} ${name} ${variant}의 설치 예시와 색온도 옵션을 확인하세요.`
  }
  if (isMoldbar.value && product.value) {
    const dimensions = product.value.dimensions?.replace(/\*/g, ' × ')
    const dimensionsLabel = dimensions && !/mm/i.test(dimensions) ? `${dimensions} mm` : dimensions
    const specs = [product.value.modelName, dimensionsLabel, powerLabel.value]
      .filter(Boolean)
      .join(' · ')
    const options = (product.value.options || []).join('·')
    return `${product.value.name} ${specs}. ${options ? `${options} 옵션과 ` : ''}제품 사양을 확인하세요.`
  }
  return (
    stripMarkdown(product.value?.description || '').slice(0, 155) ||
    `${product.value?.name} 제품의 주요 사양과 특징을 확인하세요.`
  )
})

const displayProduct = computed(() => withRegisteredImageUrls(product.value!, assetUrlOptions))
const detail = computed(() => (product.value ? resolveProductDetail(displayProduct.value) : null))
const galleryImages = computed(() => {
  // Append curated photos after the legacy gallery so saved ?image=N links keep their meaning.
  const gallery: ProductGalleryImage[] = [...(detail.value?.gallery ?? [])]
  const catalog = story.value
  if (catalog) {
    // 기존 공유 주소의 인덱스는 유지하되 계단표시등은 보정본만 연다.
    if (catalog.key === 'p09') gallery.fill({ url: catalog.front, alt: catalog.alt })
    for (const [url, alt] of [[catalog.front, catalog.alt] as const, ...catalog.feature]) {
      if (url !== 'sizes' && !gallery.some((item) => item.url === url)) gallery.push({ url, alt })
    }
  }
  // 정면 원본을 확대해서 구조도 함께 보여 주는 두 제품의 예전 구조 사진 주소를 유지한다.
  // 두 URL을 합치면 과거에 공유한 마지막 ?image=N 링크가 사라진다.
  if (catalog?.key === 'p21' || catalog?.key === 'p17') {
    gallery.push({ url: catalog.front, alt: catalog.alt })
  }
  return gallery
})

const openedImageFromPage = ref(false)
// Image history belongs to one SKU. A later direct image URL must close with
// replace rather than using the previous SKU's lightbox back-navigation state.
watch(productId, () => {
  openedImageFromPage.value = false
})
const selectedImageIndex = computed(() => {
  const imageQuery = Array.isArray(route.query.image) ? route.query.image[0] : route.query.image
  if (!imageQuery) return null

  const index = Number(imageQuery)
  return Number.isInteger(index) ? index : null
})
const selectedImage = computed(() => {
  const index = selectedImageIndex.value
  if (index === null || index < 0 || index >= galleryImages.value.length) return null

  const image = galleryImages.value[index]
  const catalog = story.value
  // 크린룸의 등록 사진 세 장은 사선·배선·측면 순서다. 확대할 때만 대응 사진으로 바꿔
  // 중복 URL 제거로 인해 뒤에 붙는 설치 사진과 카탈로그 확대 주소가 당겨지지 않게 한다.
  if (catalog?.key === 'p12' && image && detail.value?.registeredImages[index]?.url === image.url) {
    const replacement = [
      catalog.feature[0],
      catalog.feature[2],
      [catalog.front, catalog.alt] as const,
    ][index]
    if (replacement) return { url: replacement[0], alt: replacement[1] }
  }
  // DF-FP-1018의 등록 원본은 외장 렌즈가 달린 이전 사진이다. 공유한 번호를 바꾸지 않고
  // 원본과 공용 설치 예시만 이 모델에 맞게 교체한다. 사선 사진은 같은 경로에 보정해 두었다.
  if (catalog?.key === 'p21' && image) {
    if (detail.value?.registeredImages.some(({ url }) => url === image.url))
      return { url: catalog.front, alt: catalog.alt }
    if (image.url === detail.value?.application?.image?.url) {
      const [url, alt, , description] = catalog.shots[0]
      return { url, alt, description }
    }
  }
  if (catalog?.key === 'p17' && image?.url.endsWith('/panel-tbar-square.webp'))
    return { url: catalog.front, alt: catalog.alt }
  return image ?? null
})

const handleImageClick = (_url: string, index: number) => {
  openedImageFromPage.value = true
  router.push({
    query: {
      ...route.query,
      image: String(index),
    },
  })
}
const openCatalogImage = (url: string) => {
  const index = galleryImages.value.findIndex((image) => image.url === url)
  if (index >= 0) handleImageClick(url, index)
}

const closeImageViewer = () => {
  if (openedImageFromPage.value) {
    openedImageFromPage.value = false
    router.back()
    return
  }

  const query = { ...route.query }
  delete query.image
  router.replace({ query })
}

useHead({
  meta: [
    {
      name: 'keywords',
      content: () =>
        `${product.value?.name || ''}, ${product.value?.category || ''}, ${product.value?.modelName || ''}, LED 조명, 디에프코리아`,
    },
  ],
})

useSeoMeta({
  title: () => seoTitle.value,
  description: () => plainDescription.value,
  ogTitle: () => product.value?.name,
  ogDescription: () => plainDescription.value,
  ogUrl: () => canonicalUrl.value,
  ogImage: () => mainImage.value,
  twitterCard: 'summary_large_image',
  twitterTitle: () => product.value?.name,
  twitterDescription: () => plainDescription.value,
  twitterImage: () => mainImage.value,
})

useHead({
  meta: [
    {
      property: 'og:type',
      content: 'product',
    },
  ],
  link: [
    {
      rel: 'canonical',
      href: canonicalUrl,
    },
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: computed(() =>
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.value?.name,
          description: plainDescription.value,
          image:
            story.value && ['p09', 'p12', 'p21'].includes(story.value.key)
              ? correctedImages.value
              : [
                  ...correctedImages.value,
                  ...(detail.value?.registeredImages ?? []).map((image) => image.url),
                ],
          sku: product.value?.modelName,
          category: product.value?.category,
          brand: {
            '@type': 'Brand',
            name: COMPANY_NAME,
          },
          manufacturer: {
            '@type': 'Organization',
            name: COMPANY_NAME,
          },
          url: canonicalUrl.value,
        }),
      ),
    },
  ],
})
</script>
