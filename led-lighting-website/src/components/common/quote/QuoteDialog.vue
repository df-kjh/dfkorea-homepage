<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import QuoteIcon from './QuoteIcon.vue'
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const el = ref<HTMLDialogElement>()
const heading = useId()
onMounted(() => el.value?.showModal())
onBeforeUnmount(() => el.value?.close())
</script>
<template>
  <dialog
    ref="el"
    :aria-labelledby="heading"
    @cancel.prevent="emit('close')"
    @click.self="emit('close')"
  >
    <div class="paper">
      <div class="row modalhead">
        <h2 :id="heading">{{ title }}</h2>
        <button type="button" aria-label="창 닫기" @click="emit('close')">
          <QuoteIcon name="X" />
        </button>
      </div>
      <div class="inside"><slot /></div>
      <div v-if="$slots.footer" class="modalend"><slot name="footer" /></div>
    </div>
  </dialog>
</template>
