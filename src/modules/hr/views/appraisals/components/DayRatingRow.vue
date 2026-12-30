<!-- src/modules/hr/views/appraisals/components/DayRatingRow.vue -->
<template>
  <div class="space-y-2.5 rounded-xl border border-surface-border bg-surface-section p-3">
    <div class="flex items-start justify-between gap-2">
      <div class="min-w-0">
        <p class="font-bold text-text-primary">{{ item.employee.full_name }}</p>
        <p v-if="item.employee.position" class="text-xs text-text-muted">
          {{ item.employee.position }}
        </p>
      </div>
      <AppBadge v-if="item.presence" :variant="item.is_away ? 'neutral' : 'warning'">
        {{ item.presence }}
      </AppBadge>
    </div>

    <p v-if="readonly || item.is_locked" class="text-sm text-text-secondary">
      <strong>{{ gradeLabel || 'لم يُقيَّم' }}</strong>
      <template v-if="item.note"> — {{ item.note }}</template>
      <span v-if="item.is_locked" class="text-xs text-text-muted"> (الشهر مقفل)</span>
    </p>
    <template v-else>
      <AppSegmented v-model="draft.grade" :options="grades" />
      <RatingNote
        v-if="draft.grade"
        :id="`day-note-${item.employee.id}`"
        v-model="draft.note"
        :required="selected.needs_note"
        :show-error="showErrors"
      />
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import RatingNote from './RatingNote.vue'

const props = defineProps({
  item: { type: Object, required: true },
  grades: { type: Array, required: true },
  readonly: { type: Boolean, default: false },
  showErrors: { type: Boolean, default: false },
})

const draft = defineModel({ type: Object, required: true })

const selected = computed(() => props.grades.find((grade) => grade.value === draft.value.grade))
const gradeLabel = computed(() => selected.value?.label)
</script>
