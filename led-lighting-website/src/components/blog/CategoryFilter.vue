<script setup lang="ts">
import { ref, watch } from 'vue'

interface Props {
  categories: string[]
  selectedCategory: string
}

const props = defineProps<Props>()
const categoryBar = ref<HTMLElement | null>(null)

// A reset can originate outside the scrolled strip. Restore only this strip,
// without scrollIntoView moving the user's page or changing keyboard focus.
watch(
  () => props.selectedCategory,
  (category) => {
    if (category === '전체' && categoryBar.value) categoryBar.value.scrollLeft = 0
  },
)

const emit = defineEmits<{
  categoryChange: [category: string]
}>()

const handleCategoryClick = (category: string) => {
  emit('categoryChange', category)
}
</script>

<template>
  <div ref="categoryBar" class="df-categories" aria-label="분류">
    <button
      v-for="category in categories"
      :key="category"
      type="button"
      :aria-pressed="selectedCategory === category"
      :class="{ 'is-selected': selectedCategory === category }"
      @click="handleCategoryClick(category)"
    >
      {{ category }}
    </button>
  </div>
</template>
<style scoped>
.df-categories {
  display: flex;
  flex-wrap: wrap;
  gap: 0 clamp(14px, 1.3vw, 34px);
  padding: 10px 0 16px;
  border-bottom: 1px solid var(--df-line);
}
.df-categories button {
  min-height: 42px;
  padding: 8px 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  line-height: 1.6;
  transition:
    background 0.2s,
    color 0.2s;
  font-size: var(--df-font-control, 16px);
  font-weight: var(--df-weight-control, 600);
  color: var(--df-muted);
  max-width: 100%;
  overflow-wrap: anywhere;
}
.df-categories button:hover {
  color: var(--df-accent);
}
.df-categories button.is-selected {
  border-color: var(--df-accent);
  color: var(--df-accent);
}
.df-categories button:focus-visible {
  outline: 2px solid var(--df-accent);
  outline-offset: 4px;
}
@media (max-width: 640px) {
  .df-categories {
    gap: 22px;
    padding-block: 8px;
    overflow-x: auto;
    flex-wrap: nowrap;
    scrollbar-width: thin;
    scroll-padding-inline: 10px;
    padding-right: 30px;
    mask-image: linear-gradient(to left, transparent, black 28px);
  }
  .df-categories button {
    padding: 9px 0;
    flex: none;
    outline-offset: -2px;
    min-height: 44px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .df-categories button {
    transition: none;
  }
}
</style>
