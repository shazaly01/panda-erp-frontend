<!-- src/modules/hr/views/appraisals/components/MonthStepper.vue -->
<!-- التنقل بين الأشهر، ولا يتجاوز الشهر الحالي -->
<template>
  <div>
    <span class="mb-1.5 block text-xs font-semibold text-text-muted">الشهر</span>
    <div class="flex items-center gap-2">
      <button
        type="button"
        class="h-[42px] w-11 shrink-0 rounded-lg border border-surface-border bg-surface-section text-text-secondary"
        aria-label="الشهر السابق"
        @click="$emit('update:modelValue', shiftMonth(modelValue, -1))"
      >
        <ChevronRightIcon class="mx-auto h-5 w-5" />
      </button>
      <strong class="min-w-[8.5rem] flex-1 text-center text-base text-text-primary">
        {{ monthLabel(modelValue) }}
      </strong>
      <button
        type="button"
        class="h-[42px] w-11 shrink-0 rounded-lg border border-surface-border bg-surface-section text-text-secondary disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="الشهر التالي"
        :disabled="modelValue >= currentMonth()"
        @click="$emit('update:modelValue', shiftMonth(modelValue, 1))"
      >
        <ChevronLeftIcon class="mx-auto h-5 w-5" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/vue/24/outline'
import { currentMonth, monthLabel, shiftMonth } from '../appraisalConstants'

defineProps({
  modelValue: { type: String, required: true }, // 2026-09
})

defineEmits(['update:modelValue'])
</script>
