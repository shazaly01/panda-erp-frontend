<!-- src/modules/clinic/views/reception/components/FollowUpPrompt.vue -->
<!-- بعد حفظ الكرت والمريض ما زال أمام الموظف: موعد المراجعة بضغطة، ولا يوقف عمل الدور -->
<template>
  <div
    class="rounded-2xl p-4 bg-success/10 border border-success/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    dir="rtl"
  >
    <div class="min-w-0">
      <p class="text-xs font-bold text-text-muted">حُفظ الكرت. هل كتب الطبيب مراجعة؟</p>
      <p class="text-base font-extrabold text-text-primary truncate">
        {{ visit.patient?.full_name }}
      </p>
    </div>

    <div class="flex gap-2 shrink-0">
      <button
        type="button"
        class="flex-1 h-12 px-5 rounded-xl text-base font-extrabold bg-primary text-white hover:bg-primary-dark shadow-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        @click="$emit('book', visit)"
      >
        <CalendarDaysIcon class="w-5 h-5" />
        <span>موعد المراجعة</span>
      </button>
      <button
        type="button"
        class="h-12 px-4 rounded-xl text-sm font-bold bg-surface-section text-text-secondary border border-surface-border cursor-pointer"
        @click="$emit('dismiss')"
      >
        لا
      </button>
    </div>
  </div>
</template>

<script setup>
import { CalendarDaysIcon } from '@heroicons/vue/24/outline'

defineProps({
  visit: { type: Object, required: true },
})

defineEmits(['book', 'dismiss'])
</script>
