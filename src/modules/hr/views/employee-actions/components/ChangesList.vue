<!-- src/modules/hr/views/employee-actions/components/ChangesList.vue -->
<!-- ما يغيّره القرار: من ← إلى -->
<template>
  <ul class="space-y-1.5 text-sm">
    <li
      v-for="change in changes"
      :key="change.label"
      class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
    >
      <span class="text-xs text-text-muted">{{ change.label }}:</span>
      <span class="text-text-secondary">{{ changeText(change, 'from') }}</span>
      <span class="text-text-muted" aria-label="إلى">←</span>
      <strong class="text-text-primary">{{ changeText(change, 'to') }}</strong>
    </li>
  </ul>
</template>

<script setup>
import { changeText } from '../employeeActionConstants'

defineProps({
  // [{ label, from, to, is_money }]
  changes: { type: Array, required: true },
})
</script>
