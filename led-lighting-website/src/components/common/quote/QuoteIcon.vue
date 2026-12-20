<script setup lang="ts">
import {
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Check,
  CircleCheck,
  Plus,
  Minus,
  Search,
  SlidersHorizontal,
  ShoppingBag,
  ClipboardList,
  ClipboardCheck,
  PenLine,
  ImagePlus,
  Camera,
  X,
  Copy,
  CircleAlert,
  Pencil,
} from 'lucide-vue-next'
const icons = {
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Check,
  CircleCheck,
  Plus,
  Minus,
  Search,
  SlidersHorizontal,
  ShoppingBag,
  ClipboardList,
  ClipboardCheck,
  PenLine,
  ImagePlus,
  Camera,
  X,
  Copy,
  CircleAlert,
  Pencil,
}
defineProps<{ name: keyof typeof icons }>()
</script>
<template>
  <i class="icon" aria-hidden="true"><component :is="icons[name]" /></i>
</template>
