<!-- src/modules/clinic/views/reception/components/MissingCardsPanel.vue -->
<!-- زيارات انتهت ولم يُصوَّر كرتها: آخر من خرج بزر بارز، والباقي عند الطلب -->
<template>
  <div
    v-if="latest"
    class="rounded-2xl p-3 sm:p-4 bg-surface-section border border-surface-border shadow-sm space-y-3"
    dir="rtl"
  >
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="text-xs font-bold text-text-muted">خرج دون صورة كرت</p>
        <p class="text-base font-extrabold text-text-primary truncate">
          {{ latest.patient?.full_name }}
          <span class="text-xs font-mono text-text-muted" dir="ltr">{{ latest.queue_number }}</span>
        </p>
      </div>

      <button
        type="button"
        class="h-12 px-6 rounded-xl text-base font-extrabold bg-primary text-white hover:bg-primary-dark shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
        @click="$emit('capture', latest)"
      >
        <CameraIcon class="w-5 h-5" />
        <span>صوّر الكرت</span>
      </button>
    </div>

    <template v-if="others.length > 0">
      <button
        type="button"
        class="w-full h-11 rounded-xl text-sm font-bold text-text-secondary bg-surface-ground border border-surface-border cursor-pointer"
        @click="isExpanded = !isExpanded"
      >
        {{ isExpanded ? 'إخفاء القائمة' : `كروت أخرى لم تُصوَّر (${others.length})` }}
      </button>

      <ul v-if="isExpanded" class="space-y-2 max-h-80 overflow-y-auto">
        <li
          v-for="visit in others"
          :key="visit.id"
          class="p-2 pr-3 rounded-xl bg-surface-card border border-surface-border flex items-center justify-between gap-3"
        >
          <div class="min-w-0">
            <p class="text-sm font-extrabold text-text-primary truncate">
              {{ visit.patient?.full_name }}
            </p>
            <p class="text-xs text-text-muted truncate">
              <span class="font-mono" dir="ltr">{{ visit.queue_number }}</span>
              • {{ visit.doctor?.full_name }} •
              <span class="font-mono" dir="ltr">{{ visit.visit_date }}</span>
            </p>
          </div>
          <button
            type="button"
            class="h-11 px-4 rounded-xl text-sm font-bold text-primary bg-primary/10 border border-primary/40 inline-flex items-center gap-2 cursor-pointer shrink-0"
            @click="$emit('capture', visit)"
          >
            <CameraIcon class="w-4 h-4" />
            <span>صوّر</span>
          </button>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { CameraIcon } from '@heroicons/vue/24/outline'

const props = defineProps({
  visits: { type: Array, default: () => [] },
})

defineEmits(['capture'])

const isExpanded = ref(false)
const latest = computed(() => props.visits[0] || null)
const others = computed(() => props.visits.slice(1))
</script>
