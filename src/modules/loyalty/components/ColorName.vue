<!-- src/modules/loyalty/components/ColorName.vue -->
<!-- اسم شريحة أو مستوى مع لونه -->
<template>
  <span v-if="name" class="inline-flex items-center gap-1.5">
    <span class="h-2.5 w-2.5 shrink-0 rounded-full" :class="colorClass(color)"></span>
    <span class="font-bold text-text-primary">{{ name }}</span>
  </span>
  <span v-else class="text-text-muted">—</span>
</template>

<script setup>
import { colorClass } from '@/modules/loyalty/format'

defineProps({
  name: { type: String, default: '' },
  color: { type: String, default: '' },
})
</script>
