<script setup lang="ts">
import { computed, useId } from 'vue'
import { stations, type dimmingFrame } from './catalog-motion'

const props = defineProps<{
  layout: 'wall' | 'panel' | 'linear'
  frame: ReturnType<typeof dimmingFrame>
}>()
const prefix = useId()
const paint = (id: string) => `url(#${prefix}-${id})`
const wall = computed(() => props.layout === 'wall')
const width = computed(() => (wall.value ? 55 : props.layout === 'panel' ? 128 : 161))
const height = computed(() => (wall.value ? 18 : props.layout === 'panel' ? 19 : 6))
const layers = [
  { inset: -4, fill: '#070d17' },
  { inset: -2, fill: '#83919c' },
  { inset: 0, fill: '#97a9b9' },
]
function placement(x: number) {
  // 천장면의 양옆으로 갈수록 등기구의 방향은 소실점에서 멀어진다.
  const cx = wall.value ? x : x + (x - 600) * 0.07
  const skew = wall.value ? 0 : (Math.atan((600 - cx) / 380) * 180) / Math.PI
  return `translate(${cx} ${wall.value ? 187 : 70}) skewX(${skew})`
}
</script>
<template>
  <svg
    class="ds-room"
    viewBox="0 0 1200 558"
    aria-hidden="true"
    preserveAspectRatio="xMidYMid meet"
  >
    <defs>
      <linearGradient :id="prefix + '-slab'" x2="0" y2="1">
        <stop stop-color="#171f2c" />
        <stop offset=".52" stop-color="#293447" />
        <stop offset="1" stop-color="#151e2c" />
      </linearGradient>
      <linearGradient :id="prefix + '-floor'" x2="0" y2="1">
        <stop stop-color="#0c131e" />
        <stop offset=".15" stop-color="#263245" />
        <stop offset="1" stop-color="#0d1623" />
      </linearGradient>
      <radialGradient :id="prefix + '-wash'">
        <stop stop-color="#e0f0ff" />
        <stop offset=".55" stop-color="#c8e0fa" stop-opacity=".54" />
        <stop offset="1" stop-color="#bbd9fd" stop-opacity="0" />
      </radialGradient>
      <radialGradient :id="prefix + '-halo'">
        <stop stop-color="white" />
        <stop offset=".44" stop-color="#f4f8ff" stop-opacity=".55" />
        <stop offset="1" stop-color="#d8eaff" stop-opacity="0" />
      </radialGradient>
      <radialGradient :id="prefix + '-shadow'">
        <stop stop-color="#030711" />
        <stop offset="1" stop-color="#030711" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="prefix + '-recess'" x2="0" y2="1">
        <stop stop-color="#000" stop-opacity=".65" />
        <stop offset="1" stop-color="#000" stop-opacity="0" />
      </linearGradient>
      <linearGradient :id="prefix + '-side'">
        <stop stop-color="#070c15" stop-opacity=".74" />
        <stop offset=".17" stop-color="#070c15" stop-opacity="0" />
        <stop offset=".83" stop-color="#070c15" stop-opacity="0" />
        <stop offset="1" stop-color="#070c15" stop-opacity=".74" />
      </linearGradient>
      <clipPath :id="prefix + '-back'"><rect x="-250" y="108" width="500" height="290" /></clipPath>
      <clipPath :id="prefix + '-ground'"><rect x="-320" width="640" height="170" /></clipPath>
      <pattern
        :id="prefix + '-form'"
        width="228"
        height="142"
        y="108"
        x="30"
        patternUnits="userSpaceOnUse"
      >
        <path d="M0 142V0H228" stroke="#000713" opacity=".29" fill="none" stroke-width="3" />
        <path d="M2 142V2H228" stroke="white" opacity=".09" fill="none" />
        <g fill="#070b14" opacity=".28">
          <circle cx="22" cy="22" r="2.4" />
          <circle cx="206" cy="22" r="2.4" />
          <circle cx="22" cy="120" r="2.4" />
          <circle cx="206" cy="120" r="2.4" />
        </g>
      </pattern>
    </defs>
    <rect width="1200" height="558" fill="#1b2532" />
    <path d="M0 18H1200 M0 53H1200 M0 90H1200" stroke="#080e17" stroke-width="3" />
    <g stroke="#0b121b" stroke-width="4">
      <path v-for="i in 45" :key="i" :d="`M${(i - 23) * 38 + 600} 0L${(i - 23) * 29 + 600} 111`" />
    </g>
    <path d="M0 107H1200" stroke="#080e18" stroke-width="14" />
    <rect y="108" width="1200" height="290" :fill="paint('slab')" />
    <rect y="398" width="1200" height="160" :fill="paint('floor')" />
    <g
      v-for="(x, i) in stations"
      :key="x"
      class="ds-light"
      :transform="`translate(${x} 0)`"
      :opacity="0.105 + 0.845 * (frame.lights[i] ?? 0)"
    >
      <g :clip-path="paint('back')">
        <ellipse :cy="wall ? 220 : 145" rx="222" ry="304" :fill="paint('wash')" opacity=".86" />
        <ellipse
          :cy="wall ? 187 : 120"
          :rx="wall ? 150 : 179"
          :ry="wall ? 140 : 300"
          :fill="paint('halo')"
          opacity=".68"
        />
        <ellipse cy="361" rx="155" ry="56" :fill="paint('wash')" opacity=".21" />
      </g>
      <g :transform="`translate(0 398) skewX(${(x - 600) / 12})`" :clip-path="paint('ground')">
        <ellipse cy="20" rx="258" ry="108" :fill="paint('wash')" opacity=".82" />
        <ellipse cy="109" rx="140" ry="263" :fill="paint('wash')" opacity=".53" />
        <ellipse cy="156" rx="91" ry="146" :fill="paint('wash')" opacity=".34" />
      </g>
    </g>
    <rect y="108" width="1200" height="284" :fill="paint('form')" />
    <rect y="108" width="1200" height="48" :fill="paint('recess')" />
    <path d="M0 392H1200" stroke="#040914" stroke-opacity=".54" stroke-width="12" />
    <path d="M0 399H1200" stroke="#060a10" stroke-width="3" />
    <g stroke="#0a101c" opacity=".44" fill="none">
      <path d="M0 424H1200 M0 470H1200 M0 546H1200" />
      <path
        v-for="i in 8"
        :key="i"
        :d="`M${(i - 4.5) * 180 + 600} 400L${(i - 4.5) * 363 + 600} 558`"
      />
    </g>
    <g v-for="(x, i) in stations" :key="x" :transform="placement(x)">
      <rect
        v-for="{ inset, fill } in layers"
        :key="inset"
        :x="-width / 2 + inset"
        :y="-height / 2 + inset"
        :width="width - inset * 2"
        :height="height - inset * 2"
        :rx="wall ? 3 : 1"
        :fill="fill"
      />
      <rect v-if="wall" x="-4" width="8" height="3" y="11" fill="#4d5f75" />
      <g class="ds-emitter" :opacity="0.095 + 0.905 * (frame.lights[i] ?? 0)">
        <rect
          :x="-width / 2"
          :y="-height / 2"
          :width="width"
          :height="height"
          :rx="wall ? 3 : 1"
          fill="#fff"
        />
        <ellipse :rx="width * 1.18" :ry="height * 2.3" :fill="paint('halo')" opacity=".65" />
      </g>
    </g>
    <path d="M243 474H957l60 40H183Z" fill="#b6dcff" fill-opacity=".08" />
    <path d="M243 474H957 M183 514H1017" stroke="#c4dfff" opacity=".33" />
    <path d="M243 474L183 514 M957 474L1017 514" stroke="#eaf6ff" stroke-width="3" opacity=".75" />
    <g stroke="#f1f8ff" fill="none" stroke-width="3" opacity=".64">
      <path v-for="x in [315, 600, 885]" :key="x" :d="`M${x - 11} 487l10 7-10 7m12-14 10 7-10 7`" />
    </g>
    <rect width="1200" height="558" :fill="paint('side')" />
    <g
      class="ds-person"
      :transform="`translate(${frame.walker.x} 457)`"
      :opacity="frame.walker.opacity"
    >
      <ellipse rx="65" ry="10" :fill="paint('shadow')" />
      <ellipse cx="12" cy="25" rx="31" ry="50" :fill="paint('shadow')" opacity=".69" />
      <g stroke-linejoin="round" stroke-linecap="round" fill="none">
        <path :d="frame.walker.limbs[0]?.leg" stroke="#192430" stroke-width="14" />
        <path :d="frame.walker.limbs[1]?.leg" stroke="#0b141e" stroke-width="14" />
        <path :d="frame.walker.limbs[0]?.arm" stroke="#172431" stroke-width="10" />
        <g :transform="`translate(0 ${frame.walker.bounce})`">
          <path
            d="M-7-118l4-12 11 2-1 10 7 8-4 32 3 12-27 1 2-37z"
            fill="#0b131e"
            stroke="#57677b"
            stroke-width="1.1"
          />
          <path d="M-5-124q-6-7-4-15 3-10 15-7 9 2 8 11l3 5-3 1-2 6-10 1-1 4z" fill="#121b29" />
        </g>
        <path :d="frame.walker.limbs[1]?.arm" stroke="#243241" stroke-width="10" />
      </g>
    </g>
  </svg>
</template>
