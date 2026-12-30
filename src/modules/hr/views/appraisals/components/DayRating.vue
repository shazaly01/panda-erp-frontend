<!-- src/modules/hr/views/appraisals/components/DayRating.vue -->
<!-- تقييم اليوم: تقدير واحد للجميع، ثم تغيير الاستثناءات، ثم حفظ واحد -->
<template>
  <div class="space-y-4">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <AppInput
        id="rating-date"
        :key="filterKey"
        :model-value="date"
        type="date"
        label="اليوم"
        @update:model-value="setDate"
      />
      <AppDropdown
        v-if="context.can_manage"
        id="rating-day-department"
        :model-value="departmentId"
        label="تقييم نيابة عن مشرف قسم"
        :options="context.departments"
        placeholder="فريقي"
        @update:model-value="changeFilter(() => (departmentId = $event))"
      />
    </div>

    <div v-if="pendingDays.length" class="flex flex-wrap items-center gap-2">
      <span class="text-xs font-bold text-text-muted">أيام لم تكتمل:</span>
      <button
        v-for="day in pendingDays"
        :key="day"
        type="button"
        class="min-h-[36px] rounded-lg border px-3 text-xs font-bold"
        :class="
          day === date
            ? 'border-primary text-primary'
            : 'border-warning/60 text-text-primary hover:border-primary'
        "
        :aria-pressed="day === date"
        @click="setDate(day)"
      >
        {{ dayLabel(day) }}
      </button>
      <button
        v-if="date !== today"
        type="button"
        class="min-h-[36px] px-2 text-xs font-bold text-primary"
        @click="setDate(today)"
      >
        العودة لليوم
      </button>
    </div>

    <p v-if="loading && !sheet" class="py-12 text-center text-text-muted">جارٍ التحميل...</p>

    <AppCard v-else-if="loadError">
      <div class="space-y-3 text-center">
        <p class="text-sm font-bold text-danger">{{ loadError }}</p>
        <AppButton variant="outline" size="sm" @click="load()">إعادة المحاولة</AppButton>
      </div>
    </AppCard>

    <AppCard v-else-if="!items.length">
      <p class="py-6 text-center text-sm text-text-muted">
        {{
          context.can_manage && !departmentId
            ? 'لست مشرفاً على قسم. اختر قسماً لتقييم موظفيه نيابة عن مشرفهم.'
            : 'لا يوجد موظفون لتقييمهم في هذا اليوم.'
        }}
      </p>
    </AppCard>

    <template v-else>
      <p
        v-if="!sheet.is_editable"
        class="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm font-bold text-text-primary"
      >
        انتهت مهلة تقييم هذا اليوم (7 أيام). لتعديله راجع الموارد البشرية.
      </p>

      <div
        v-else-if="present.length > 1"
        class="space-y-2 rounded-xl border border-surface-border bg-surface-section p-3"
      >
        <p class="text-sm font-bold text-text-primary">
          الجميع <span class="text-xs text-text-muted">ثم غيّر من يختلف</span>
        </p>
        <AppSegmented
          :model-value="commonGrade"
          :options="bulkGrades"
          @update:model-value="rateAll"
        />
      </div>

      <DayRatingRow
        v-for="item in present"
        :key="item.employee.id"
        v-model="drafts[item.employee.id]"
        :item="item"
        :grades="context.grades"
        :readonly="!sheet.is_editable"
        :show-errors="showProblems"
      />

      <div v-if="away.length" class="space-y-3">
        <button
          type="button"
          class="min-h-[42px] text-sm font-bold text-text-secondary hover:text-primary"
          :aria-expanded="showAway"
          @click="isAwayOpen = !isAwayOpen"
        >
          {{ showAway ? 'إخفاء' : 'عرض' }} من لم يحضر ({{ away.length }})
        </button>
        <template v-if="showAway">
          <DayRatingRow
            v-for="item in away"
            :key="item.employee.id"
            v-model="drafts[item.employee.id]"
            :item="item"
            :grades="context.grades"
            :readonly="!sheet.is_editable"
            :show-errors="showProblems"
          />
        </template>
      </div>

      <RatingSaveBar
        v-if="sheet.is_editable && (ratable.length || changed.length)"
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
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import DayRatingRow from './DayRatingRow.vue'
import RatingSaveBar from './RatingSaveBar.vue'
import UnsavedRatingsDialog from './UnsavedRatingsDialog.vue'
import { useRatingSheet } from '@/modules/hr/composables/useRatingSheet'
import { todayString } from '@/utils/dates'
import service from '@/modules/hr/services/appraisal.service'
import { dayLabel } from '../appraisalConstants'

const props = defineProps({
  context: { type: Object, required: true },
})

const today = todayString()
const date = ref(today)
const departmentId = ref(null)
const isAwayOpen = ref(false)

const needsNote = (grade) =>
  Boolean(props.context.grades.find((item) => item.value === grade)?.needs_note)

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
  filterKey,
  changeFilter,
} = useRatingSheet({
  fetch: () =>
    service.teamDay({ date: date.value, department_id: departmentId.value || undefined }),
  send: (ratings) => service.saveTeamDay({ date: date.value, ratings }),
  toDraft: (item) => ({ grade: item.grade, note: item.note || '' }),
  toPayload: (item, draft) => ({
    employee_id: item.employee.id,
    grade: draft.grade,
    note: draft.note.trim() || null,
  }),
  hasProblem: (item, draft) => needsNote(draft.grade) && !draft.note.trim(),
})

const setDate = (value) => {
  if (!value || value > today) {
    filterKey.value++ // يعيد الحقل إلى اليوم المعروض
    return
  }
  if (value !== date.value) changeFilter(() => (date.value = value))
}

const pendingDays = computed(() => sheet.value?.pending_days || [])
const present = computed(() => items.value.filter((item) => !item.is_away))
const away = computed(() => items.value.filter((item) => item.is_away))
// لا تُخفى القائمة وفيها تقييم لم يُحفظ
const showAway = computed(() => isAwayOpen.value || changed.value.some((item) => item.is_away))
const ratable = computed(() => present.value.filter((item) => !item.is_locked))
const unratedCount = computed(
  () => ratable.value.filter((item) => !drafts.value[item.employee.id].grade).length,
)

// التقدير الضعيف يحتاج إلى سبب لكل موظف، فلا يُعطى للجميع
const bulkGrades = computed(() => props.context.grades.filter((grade) => !grade.needs_note))
const commonGrade = computed(() => {
  const grades = new Set(ratable.value.map((item) => drafts.value[item.employee.id].grade))
  return grades.size === 1 ? [...grades][0] : null
})
const rateAll = (grade) => {
  ratable.value.forEach((item) => {
    drafts.value[item.employee.id].grade = grade
  })
}

onMounted(() => load())

defineExpose({ canLeave })
</script>
