<!-- src/modules/hr/views/appraisals/components/MonthRating.vue -->
<!-- تقييم الشهر: بطاقة لكل موظف فيها نقاط المدير، ومعها ما وصل إليه من المشرف والنظام -->
<template>
  <div class="space-y-4">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <MonthStepper
        :model-value="month"
        @update:model-value="changeFilter(() => (month = $event))"
      />
      <AppDropdown
        v-if="context.can_manage"
        id="rating-month-department"
        :model-value="departmentId"
        label="تقييم نيابة عن مدير قسم"
        :options="context.departments"
        placeholder="فريقي ومن لا مدير له"
        @update:model-value="changeFilter(() => (departmentId = $event))"
      />
    </div>

    <p v-if="loading && !sheet" class="py-12 text-center text-text-muted">جارٍ التحميل...</p>

    <AppCard v-else-if="loadError">
      <div class="space-y-3 text-center">
        <p class="text-sm font-bold text-danger">{{ loadError }}</p>
        <AppButton variant="outline" size="sm" @click="load()">إعادة المحاولة</AppButton>
      </div>
    </AppCard>

    <AppCard v-else-if="!items.length">
      <p class="py-6 text-center text-sm text-text-muted">لا يوجد موظفون تقيّمهم في هذا الشهر.</p>
    </AppCard>

    <template v-else>
      <div
        v-for="item in items"
        :key="item.employee.id"
        class="space-y-3 rounded-xl border border-surface-border bg-surface-section p-4"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <p class="font-bold text-text-primary">{{ item.employee.full_name }}</p>
            <p class="text-xs text-text-muted">{{ progressText(item) }}</p>
          </div>
          <AppBadge v-if="item.is_locked" variant="success">
            مقفل: {{ item.total }} من 100
          </AppBadge>
        </div>

        <template v-if="!item.is_locked">
          <div v-if="item.can_rate.supervisor" class="space-y-1.5">
            <p class="text-sm font-bold text-text-secondary">تقييم المشرف للشهر</p>
            <AppSegmented
              v-model="drafts[item.employee.id].supervisor_grade"
              :options="context.grades"
            />
            <RatingNote
              v-if="drafts[item.employee.id].supervisor_grade"
              :id="`supervisor-note-${item.employee.id}`"
              v-model="drafts[item.employee.id].supervisor_note"
              :required="needsNote(drafts[item.employee.id].supervisor_grade)"
              :show-error="showProblems"
            />
          </div>

          <div v-if="item.can_rate.manager" class="space-y-3">
            <div v-for="(point, index) in points" :key="point" class="space-y-1.5">
              <p class="text-sm font-bold text-text-secondary">{{ point }}</p>
              <AppSegmented
                v-model="drafts[item.employee.id].manager_grades[index]"
                :options="context.grades"
              />
              <AppFieldError
                :message="
                  showProblems &&
                  isPartial(drafts[item.employee.id]) &&
                  !drafts[item.employee.id].manager_grades[index]
                    ? 'اختر التقدير.'
                    : ''
                "
              />
            </div>
            <RatingNote
              v-if="drafts[item.employee.id].manager_grades.some(Boolean)"
              :id="`manager-note-${item.employee.id}`"
              v-model="drafts[item.employee.id].manager_note"
              :required="drafts[item.employee.id].manager_grades.some(needsNote)"
              :show-error="showProblems"
            />
          </div>
        </template>
      </div>

      <RatingSaveBar
        :changed-count="changed.length"
        :unrated-count="unratedCount"
        :saving="saving"
        @save="save"
      />
    </template>

    <UnsavedRatingsDialog v-if="isAsking" @answer="answerLeave" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import MonthStepper from './MonthStepper.vue'
import RatingNote from './RatingNote.vue'
import RatingSaveBar from './RatingSaveBar.vue'
import UnsavedRatingsDialog from './UnsavedRatingsDialog.vue'
import { useRatingSheet } from '@/modules/hr/composables/useRatingSheet'
import service from '@/modules/hr/services/appraisal.service'
import { scoreText, workingMonth } from '../appraisalConstants'

const props = defineProps({
  context: { type: Object, required: true },
})

const month = ref(workingMonth())
const departmentId = ref(null)

const points = computed(() => props.context.policy.manager_points)
const needsNote = (grade) =>
  Boolean(props.context.grades.find((item) => item.value === grade)?.needs_note)

// قيّم نقطة وترك أخرى
const isPartial = (draft) =>
  draft.manager_grades.some(Boolean) && !draft.manager_grades.every(Boolean)

const {
  sheet,
  items,
  drafts,
  changed,
  loading,
  saving,
  loadError,
  showProblems,
  load,
  save,
  isAsking,
  canLeave,
  answerLeave,
  changeFilter,
} = useRatingSheet({
  fetch: () =>
    service.teamMonth({ month: month.value, department_id: departmentId.value || undefined }),
  send: (ratings) => service.saveTeamMonth({ month: month.value, ratings }),
  toDraft: ({ parts }) => ({
    supervisor_grade: parts.supervisor.grade,
    supervisor_note: parts.supervisor.note || '',
    manager_grades: points.value.map(
      (point) => parts.manager.points.find((item) => item.point === point)?.grade || null,
    ),
    manager_note: parts.manager.note || '',
  }),
  toPayload: (item, draft) => ({
    employee_id: item.employee.id,
    ...(item.can_rate.supervisor && draft.supervisor_grade
      ? {
          supervisor_grade: draft.supervisor_grade,
          supervisor_note: draft.supervisor_note.trim() || null,
        }
      : {}),
    ...(item.can_rate.manager && draft.manager_grades.every(Boolean)
      ? { manager_grades: draft.manager_grades, manager_note: draft.manager_note.trim() || null }
      : {}),
  }),
  hasProblem: (item, draft) =>
    isPartial(draft) ||
    (needsNote(draft.supervisor_grade) && !draft.supervisor_note.trim()) ||
    (draft.manager_grades.some(needsNote) && !draft.manager_note.trim()),
})

const unratedCount = computed(
  () =>
    items.value.filter((item) => {
      const draft = drafts.value[item.employee.id]
      return (
        !item.is_locked &&
        ((item.can_rate.supervisor && !draft.supervisor_grade) ||
          (item.can_rate.manager && !draft.manager_grades.every(Boolean)))
      )
    }).length,
)

// ما يساعد المدير على القرار: «المشرف 36 من 40 · النظام 32 من 40 (تأخير 4، غياب 1)»
const progressText = ({ parts }) => {
  const texts = []
  if (parts.supervisor.applies) texts.push(`المشرف ${scoreText(parts.supervisor)}`)
  if (parts.system.applies) {
    const days = [
      parts.system.late_days ? `تأخير ${parts.system.late_days}` : '',
      parts.system.absent_days ? `غياب ${parts.system.absent_days}` : '',
    ].filter(Boolean)
    texts.push(`النظام ${scoreText(parts.system)}${days.length ? ` (${days.join('، ')})` : ''}`)
  }
  return texts.join(' · ')
}

onMounted(() => load())

defineExpose({ canLeave })
</script>
