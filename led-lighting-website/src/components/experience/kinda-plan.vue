<script setup lang="ts">
import { computed } from 'vue'
import type { ExperienceConditions } from './handoff'
const props = defineProps<{ space: ExperienceConditions['space']; index: number }>()
// 동일한 구역을 통로 양쪽에 대칭으로 배치한다.
const bays = [[0, 2, 3], [1, 2], [0, 3], [1, 3], [0, 1, 2], [2]]
const layout = computed(() =>
  props.space === 'building'
    ? ['foyer', 'desks', 'meeting'][props.index]
    : ['entry', 'elevator', 'stairs'][props.index],
)
</script>
<template>
  <svg
    viewBox="0 0 160 218"
    preserveAspectRatio="xMidYMid meet"
    fill="none"
    stroke="currentColor"
    stroke-width="1.4"
    aria-hidden="true"
  >
    <g v-for="n in [0, 1]" :key="n" :transform="n ? 'translate(160 218) rotate(180)' : undefined">
      <template v-if="space === 'parking'">
        <path d="M4 68V4h152v64M42 4v64M80 4v64M118 4v64" />
        <g
          v-for="spot in bays[index + 3 * n]"
          :key="spot"
          :transform="`translate(${spot * 38 + 10} 10)`"
        >
          <rect width="26" height="53" rx="7" fill="currentColor" fill-opacity=".28" />
          <path
            d="M3 10q10-4 20 0l2 5H1ZM3 43h20l-2 5q-8 3-16 0ZM3 20v16m20-16v16"
            fill="#0e1e35"
          />
        </g>
      </template>
      <template v-else>
        <path d="M4 69V4h152v65M4 69h32m88 0h32" stroke-width="3" />
        <g v-if="layout === 'desks'">
          <g v-for="x in [0, 48, 96]" :key="x" :transform="`translate(${x + 11} 13)`">
            <rect width="42" height="27" />
            <rect x="11" y="6" width="20" height="4" />
            <rect x="13" y="31" width="16" height="14" rx="5" />
          </g>
        </g>
        <g v-else-if="layout === 'meeting'">
          <rect x="34" y="19" width="92" height="34" rx="10" />
          <path
            d="M44 19V9h14v10m15 0V9h14v10m15 0V9h14v10M44 53v10h14V53m15 0v10h14V53m15 0v10h14V53"
          />
        </g>
        <path
          v-else-if="layout === 'elevator'"
          d="M16 12v44h50V12H16l50 44m0-44L16 56M94 12v44h50V12H94l50 44m0-44L94 56"
        />
        <path
          v-else-if="layout === 'stairs'"
          d="M15 10h130v44H15ZM26 10v44m12 0V10m12 0v44m12 0V10m12 0v44m12 0V10m12 0v44m12 0V10m12 0v44m12 0V10M21 32h116l-8-8m8 8-8 8"
        />
        <path
          v-else-if="layout === 'entry'"
          d="M25 5v54h23V5H25M112 5v54h23V5h-23M48 59V27a32 32 0 0 1 32 32m32 0V27a32 32 0 0 0-32 32"
        />
        <g v-else>
          <rect x="15" y="14" width="85" height="22" rx="4" />
          <path d="M42 14v22m28 0V14" />
          <rect x="32" y="46" width="49" height="17" rx="4" />
          <circle cx="128" cy="26" r="12" />
          <path d="M122 20l12 12M134 20l-12 12" />
        </g>
      </template>
    </g>
  </svg>
</template>
