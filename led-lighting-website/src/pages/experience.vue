<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import ExperienceHero from '@/components/experience/ExperienceHero.vue'
import Calculator from '@/components/experience/Calculator.vue'
import DimmingDemo from '@/components/experience/DimmingDemo.vue'
import KindaQuote from '@/components/experience/KindaQuote.vue'
import { calculate, examples, type Calculation } from '@/components/experience/calculator'
import { parseSpace, type Settings, type Space } from '@/components/experience/experience'
import '@/components/experience/experience.css'

const route = useRoute()
const router = useRouter()
const space = computed(() => parseSpace(route.query.space))
const initialSettings: Settings = { mode: '그룹디밍', group: 3, standby: 20, bright: 100 }
const settings = ref<Settings>(initialSettings)
const calc = ref<Calculation | null>(calculate(examples[space.value]))

watch(space, (room) => {
  settings.value = initialSettings
  calc.value = calculate(examples[room])
})

async function changeSpace(next: Space) {
  if (space.value === next) return
  // Nuxt scrolls to the hash again on query changes. Keep the reader's position
  // within the section, including when they switched rooms from the hero.
  const top = window.scrollY
  const fromEditor = document.activeElement?.matches('[data-room]')
  await router.replace({ query: { ...route.query, space: next }, hash: route.hash })
  await nextTick()
  if (space.value !== next) return
  window.scrollTo({ top, behavior: 'instant' })
  if (fromEditor)
    document.querySelector<HTMLSelectElement>('#demo [data-room]')?.focus({ preventScroll: true })
}

const siteUrl = useRuntimeConfig().public.siteUrl
const title = 'LED 조명 디밍 체험과 전기료 절감 계산 | (주)디에프코리아'
const description =
  '지하주차장, 빌딩과 아파트의 LED 조명을 3D로 체험하세요. 그룹디밍과 개별디밍을 비교하고 연간 전기료 절감액을 계산한 뒤 현장에 맞는 견적을 요청할 수 있습니다.'
const canonical = siteUrl + '/experience'
useSeoMeta({
  title,
  description,
  robots: 'index, follow',
  ogTitle: title,
  ogDescription: description,
  ogUrl: canonical,
  ogType: 'website',
  ogImage: siteUrl + '/experience/parking.webp',
  twitterTitle: title,
  twitterDescription: description,
})
useHead({ link: [{ rel: 'canonical', href: canonical }] })
</script>
<template>
  <div class="experience">
    <ExperienceHero :space="space" @room="changeSpace" />
    <DimmingDemo
      :key="'demo-' + space"
      :space="space"
      @change="settings = $event"
      @room="changeSpace"
    />
    <Calculator
      :key="'calculator-' + space"
      :space="space"
      :mode="settings.mode"
      @change="calc = $event"
    />
    <KindaQuote :key="'quote-' + space" :space="space" :settings="settings" :calc="calc" />
  </div>
</template>
