<script setup lang="ts">
withDefaults(
  defineProps<{
    image?: string
    title: string
    label?: string
    description?: string
    backTo?: string
    backLabel?: string
  }>(),
  { image: '', label: '', description: '', backTo: '', backLabel: '목록으로' },
)
</script>

<template>
  <header class="public-page-header" data-page-hero>
    <img v-if="image" class="public-page-header__image" :src="image" alt="" fetchpriority="high" />
    <div class="public-container">
      <NuxtLink v-if="backTo" :to="backTo" class="public-back-link"
        ><span aria-hidden="true">←</span>{{ backLabel }}</NuxtLink
      >
      <div class="public-page-header__content">
        <div>
          <p v-if="label" class="public-eyebrow" aria-hidden="true">{{ label }}</p>
          <h1>{{ title }}</h1>
        </div>
        <div v-if="description || $slots.actions" class="public-page-header__aside">
          <p v-if="description">{{ description }}</p>
          <div v-if="$slots.actions" class="public-page-header__actions">
            <slot name="actions" />
          </div>
        </div>
      </div>
    </div>
  </header>
</template>
