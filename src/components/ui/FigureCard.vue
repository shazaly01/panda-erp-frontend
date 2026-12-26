<!-- src/components/ui/FigureCard.vue -->
<!-- رقم واحد مع اسمه -->
<template>
  <div class="rounded-xl border border-surface-border bg-surface-section p-4">
    <p class="text-xs font-semibold text-text-muted">{{ label }}</p>
    <p class="mt-1 text-lg font-bold" :class="TONES[tone] || 'text-text-primary'">{{ value }}</p>
    <p v-if="hint" class="text-xs text-text-muted">{{ hint }}</p>
    <slot />
  </div>
</template>

<script setup>
const TONES = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
}

defineProps({
  label: { type: String, required: true },
  value: { type: String, required: true },
  hint: { type: String, default: '' },
  tone: { type: String, default: '' }, // success | warning | danger
})
</script>
