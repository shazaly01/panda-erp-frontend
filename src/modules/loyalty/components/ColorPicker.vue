<!-- src/modules/loyalty/components/ColorPicker.vue -->
<template>
  <div>
    <p class="mb-1.5 text-xs font-semibold text-text-muted">اللون</p>
    <div class="flex flex-wrap gap-2" role="radiogroup" aria-label="اللون">
      <button
        v-for="(className, color) in COLORS"
        :key="color"
        type="button"
        role="radio"
        class="h-8 w-8 rounded-full border-2 transition-transform"
        :class="[
          className,
          modelValue === color
            ? 'scale-110 border-text-primary'
            : 'border-surface-section hover:scale-105',
        ]"
        :aria-checked="modelValue === color"
        :aria-label="color"
        @click="$emit('update:modelValue', color)"
      ></button>
    </div>
  </div>
</template>

<script setup>
import { COLORS } from '@/modules/loyalty/format'

defineProps({ modelValue: { type: String, default: '' } })
defineEmits(['update:modelValue'])
</script>
