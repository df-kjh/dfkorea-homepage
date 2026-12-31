<script setup lang="ts">
defineProps<{ src: string; alt: string; loading?: 'lazy' | 'eager' }>()
</script>

<template>
  <picture v-if="src === '/images/catalog/50.webp'" class="wiring">
    <img :src :alt :loading width="1448" height="1086" />
  </picture>
  <img v-else :src :alt :loading />
</template>

<style scoped>
/* 크린룸 배선 실사는 양끝의 구형 마개만 제외하고 원본 연결부를 그대로 보여 준다.
   원본 1448 × 1086 중 (270, 241)부터 약 1000 × 602 영역을 상세와 확대에 똑같이 적용한다. */
.wiring {
  display: block;
  max-width: 100%;
  max-height: 100%;
  aspect-ratio: 1.66;
  overflow: hidden;
}
.wiring img {
  position: relative;
  max-width: none;
  width: 144.8%;
  height: auto;
  left: -27%;
  top: -40%;
}
</style>
