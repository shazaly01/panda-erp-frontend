<!-- src/modules/studies/components/StepsTimeline.vue -->
<!-- الخطة على خط الأيام: متى تبدأ كل خطوة وكم تأخذ، وأي الخطوات تتداخل -->
<template>
  <div>
    <ol class="space-y-1.5">
      <li
        v-for="(step, index) in steps"
        :key="index"
        class="grid grid-cols-[minmax(0,1fr)_1.4fr] items-center gap-3"
      >
        <span class="truncate text-xs text-text-secondary" :title="step.title">
          {{ index + 1 }}. {{ step.title || 'خطوة بلا عنوان' }}
        </span>
        <span class="relative block h-5 rounded bg-surface-ground">
          <span
            class="absolute inset-y-0 min-w-[6px] rounded"
            :class="TONES[step.phase]"
            :style="barStyle(step)"
            :title="`من يوم ${step.start_day}، المدة ${daysText(Number(step.duration_days) || 0)}`"
          />
        </span>
      </li>
    </ol>
    <div class="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-text-muted">
      <span class="flex flex-wrap gap-3">
        <span v-for="phase in PHASES" :key="phase.value" class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-2.5 rounded-sm" :class="TONES[phase.value]" /> {{ phase.label }}
        </span>
      </span>
      <span>الخطة كلها {{ daysText(total) }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { PHASES, daysText } from '@/modules/studies/format'

const TONES = { setup: 'bg-info', running: 'bg-primary', marketing: 'bg-success' }

const props = defineProps({
  steps: { type: Array, required: true }, // [{ title, phase, start_day, duration_days }]
})

const start = (step) => Math.max(1, Number(step.start_day) || 1)
const length = (step) => Math.max(1, Number(step.duration_days) || 1)
const total = computed(() => Math.max(...props.steps.map((s) => start(s) + length(s) - 1)))

const barStyle = (step) => ({
  insetInlineStart: `${((start(step) - 1) / total.value) * 100}%`,
  width: `${(length(step) / total.value) * 100}%`,
})
</script>
