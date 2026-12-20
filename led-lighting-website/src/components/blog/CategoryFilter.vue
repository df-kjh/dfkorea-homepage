<script setup lang="ts">
interface Props {
  categories: string[]
  selectedCategory: string
}

defineProps<Props>()

const emit = defineEmits<{
  categoryChange: [category: string]
}>()

const handleCategoryClick = (category: string) => {
  emit('categoryChange', category)
}
</script>

<template>
  <div class="df-categories" aria-label="분류">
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
  gap: 9px;
  padding: 21px 0;
  border-top: 1px solid var(--df-line);
  border-bottom: 1px solid var(--df-line);
}
.df-categories button {
  min-height: 42px;
  padding: 10px 20px;
  border: 1px solid transparent;
  border-radius: 4px;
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
  background: var(--df-surface);
}
.df-categories button.is-selected {
  background: var(--df-ink);
  border-color: var(--df-ink);
  color: var(--df-paper);
}
.df-categories button:focus-visible {
  outline: 2px solid var(--df-accent);
  outline-offset: 4px;
}
@media (max-width: 640px) {
  .df-categories {
    gap: 7px;
    padding-block: 17px;
  }
  .df-categories button {
    padding: 9px 15px;
    min-height: 44px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .df-categories button {
    transition: none;
  }
}
</style>
