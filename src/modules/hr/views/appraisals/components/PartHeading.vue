<!-- src/modules/hr/views/appraisals/components/PartHeading.vue -->
<!-- عنوان جزء من التقييم ودرجته، أو سبب استبعاده -->
<template>
  <div
    class="flex items-baseline justify-between gap-3 border-b border-surface-border pb-1.5 font-bold"
  >
    <h4 class="text-text-primary">{{ label }}</h4>
    <span v-if="part.applies" class="text-primary">{{ scoreText(part) }}</span>
    <span v-else class="text-xs text-text-muted">لم يُحسب: {{ part.reason }}</span>
  </div>
</template>

<script setup>
import { scoreText } from '../appraisalConstants'

defineProps({
  label: { type: String, required: true },
  part: { type: Object, required: true },
})
</script>
