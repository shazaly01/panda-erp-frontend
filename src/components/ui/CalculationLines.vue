<!-- src/components/ui/CalculationLines.vue -->
<!-- عملية حسابية سطراً سطراً -->
<template>
  <dl class="divide-y divide-surface-border rounded-lg border border-surface-border px-4">
    <div
      v-for="(row, index) in rows"
      :key="index"
      class="flex justify-between gap-4 py-2.5"
      :class="[row.nested ? 'pr-5' : '', row.strong ? 'text-base' : 'text-sm']"
    >
      <dt :class="row.strong ? 'font-bold text-text-primary' : 'text-text-secondary'">
        {{ row.label }}
      </dt>
      <dd
        class="text-left"
        :class="row.nested ? 'text-text-secondary' : 'font-bold text-text-primary'"
      >
        {{ row.value }}
      </dd>
    </div>
  </dl>
</template>

<script setup>
defineProps({
  // [{ label, value, strong?, nested? }]
  rows: { type: Array, required: true },
})
</script>
