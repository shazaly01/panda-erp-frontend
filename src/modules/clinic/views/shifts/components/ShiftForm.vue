<!-- src/modules/clinic/views/shifts/components/ShiftForm.vue -->
<template>
  <div
    class="-m-3 p-4 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-3.5 text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <!-- تنبيه في حال كانت الوردية مفتوحة أو متوقفة أثناء التعديل -->
    <div
      v-if="isIdentityLocked"
      class="px-3 py-2 rounded-lg bg-warning/10 border border-warning/30 text-xs font-bold text-warning"
    >
      الوردية مفتوحة أو متوقفة حالياً؛ تم تثبيت المركز والطبيب والتاريخ حفاظاً على سلامة طابور
      الزيارات المرتبط بها.
    </div>

    <!-- الصف الأول: المركز الصحي + الطبيب -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <AppDropdown
          id="shift-center-id"
          label="المركز الصحي *"
          :model-value="modelValue.medical_center_id"
          @update:model-value="handleCenterChange($event)"
          :options="centerOptions"
          option-label="displayLabel"
          option-value="id"
          placeholder="اختر المركز الصحي..."
          filter-placeholder="ابحث باسم المركز أو الكود..."
          :loading="centersLoading"
          :disabled="isIdentityLocked"
          required
        />
      </div>

      <div>
        <AppDropdown
          id="shift-doctor-id"
          label="الطبيب *"
          :model-value="modelValue.doctor_id"
          @update:model-value="handleDoctorChange($event)"
          :options="filteredDoctorOptions"
          option-label="displayLabel"
          option-value="id"
          placeholder="اختر الطبيب..."
          filter-placeholder="ابحث باسم الطبيب أو التخصص..."
          :loading="doctorsLoading"
          :disabled="isIdentityLocked"
          required
        />
        <p
          v-if="
            modelValue.medical_center_id && filteredDoctorOptions.length === 0 && !doctorsLoading
          "
          class="text-[11px] font-semibold text-warning mt-1 pr-1"
        >
          تنبيه: لا يوجد أطباء مرتبطون بهذا المركز حالياً.
        </p>
      </div>
    </div>

    <!-- الصف الثاني: تاريخ الوردية + اختصارات التاريخ السريعة -->
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
      <div class="sm:col-span-6">
        <div class="flex items-center justify-between mb-1.5">
          <label
            for="shift-date-input"
            class="block text-xs font-semibold text-text-muted select-none"
          >
            تاريخ الوردية *
          </label>
          <span v-if="selectedDateDayLabel" class="text-[11px] font-bold text-primary">
            يوم {{ selectedDateDayLabel }}
          </span>
        </div>
        <input
          id="shift-date-input"
          type="date"
          :value="modelValue.shift_date"
          @input="handleDateChange($event.target.value)"
          :disabled="isIdentityLocked"
          dir="ltr"
          required
          class="block w-full h-[42px] rounded-lg px-3 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-text-primary text-sm font-bold font-mono text-center shadow-2xs hover:border-primary/70 focus:bg-surface-section dark:focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        />
      </div>

      <div class="sm:col-span-6 flex items-center gap-2">
        <button
          type="button"
          :disabled="isIdentityLocked"
          @click="handleDateChange(todayDateStr)"
          class="flex-1 h-[42px] rounded-lg border text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
          :class="
            modelValue.shift_date === todayDateStr
              ? 'bg-primary text-white border-primary shadow-xs'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50'
          "
        >
          اليوم
        </button>

        <button
          type="button"
          :disabled="isIdentityLocked"
          @click="handleDateChange(tomorrowDateStr)"
          class="flex-1 h-[42px] rounded-lg border text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
          :class="
            modelValue.shift_date === tomorrowDateStr
              ? 'bg-primary text-white border-primary shadow-xs'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50'
          "
        >
          غداً
        </button>
      </div>
    </div>

    <!-- الصف الثالث: ربط الوردية بجدول دوام الطبيب الأسبوعي (اختياري) -->
    <div class="p-3 rounded-xl bg-surface-card/85 border border-surface-border space-y-2">
      <AppDropdown
        id="shift-schedule-id"
        label="جدول الدوام المرتبط (اختياري - اتركه فارغاً لوردية طارئة)"
        :model-value="modelValue.schedule_id"
        @update:model-value="handleScheduleSelect($event)"
        :options="availableScheduleOptions"
        option-label="displayLabel"
        option-value="id"
        placeholder="بدون جدول دوام (وردية طارئة / استثنائية)"
        filter-placeholder="ابحث في فترات دوام الطبيب..."
        :loading="schedulesLoading"
        :disabled="!modelValue.medical_center_id || !modelValue.doctor_id"
      />

      <!-- اقتراحات سريعة لفترات دوام الطبيب المطابقة ليوم التاريخ -->
      <div
        v-if="matchingDaySchedules.length > 0"
        class="flex flex-wrap items-center gap-1.5 pt-0.5"
      >
        <span class="text-[11px] font-bold text-success ml-1">
          فترات دوام الطبيب يوم {{ selectedDateDayLabel }}:
        </span>
        <button
          v-for="sched in matchingDaySchedules"
          :key="sched.id"
          type="button"
          @click="handleScheduleSelect(sched.id)"
          class="px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer"
          :class="
            Number(modelValue.schedule_id) === Number(sched.id)
              ? 'bg-primary text-white border-primary'
              : 'bg-surface-section text-text-primary border-surface-border hover:border-primary/50'
          "
        >
          {{ sched.shift_label || 'فترة دوام' }} ({{ formatTime(sched.start_time) }} -
          {{ formatTime(sched.end_time) }})
        </button>
      </div>
    </div>

    <!-- الصف الرابع: مسمى الوردية + الأوقات المجدولة -->
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
      <div class="sm:col-span-6 space-y-1.5">
        <AppInput
          id="shift-label-input"
          type="text"
          label="مسمى الوردية (اختياري)"
          :model-value="modelValue.shift_label"
          @update:model-value="updateField('shift_label', $event)"
          placeholder="مثال: الفترة الصباحية، وردية طوارئ..."
          maxlength="50"
        />

        <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
          <button
            v-for="preset in shiftLabelPresets"
            :key="preset"
            type="button"
            @click="updateField('shift_label', preset)"
            class="px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer"
            :class="
              modelValue.shift_label === preset
                ? 'bg-primary/15 text-primary border-primary/50'
                : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/40'
            "
          >
            {{ preset }}
          </button>
        </div>
      </div>

      <div class="sm:col-span-3">
        <label
          for="shift-start-time"
          class="block text-xs font-semibold text-text-muted mb-1.5 select-none"
        >
          البداية المجدولة
        </label>
        <input
          id="shift-start-time"
          type="time"
          step="60"
          :value="modelValue.scheduled_start_time"
          @input="updateField('scheduled_start_time', $event.target.value)"
          dir="ltr"
          class="block w-full h-[42px] rounded-lg px-2.5 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-text-primary text-sm font-bold font-mono text-center shadow-2xs hover:border-primary/70 focus:bg-surface-section dark:focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
        />
      </div>

      <div class="sm:col-span-3">
        <label
          for="shift-end-time"
          class="block text-xs font-semibold text-text-muted mb-1.5 select-none"
        >
          النهاية المجدولة
        </label>
        <input
          id="shift-end-time"
          type="time"
          step="60"
          :value="modelValue.scheduled_end_time"
          @input="updateField('scheduled_end_time', $event.target.value)"
          dir="ltr"
          class="block w-full h-[42px] rounded-lg px-2.5 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-text-primary text-sm font-bold font-mono text-center shadow-2xs hover:border-primary/70 focus:bg-surface-section dark:focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
        />
      </div>
    </div>

    <!-- الصف الخامس: ملاحظات الوردية -->
    <div class="flex flex-col space-y-1">
      <label for="shift-notes" class="text-xs font-bold text-text-secondary pr-1">
        ملاحظات الوردية (اختياري)
      </label>
      <textarea
        id="shift-notes"
        rows="2"
        :value="modelValue.notes"
        @input="updateField('notes', $event.target.value)"
        placeholder="أي تعليمات للاستقبال أو ملاحظات حول هذه الوردية..."
        class="w-full px-3 py-2 bg-surface-card border border-surface-border rounded-lg text-xs font-semibold text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
      ></textarea>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
  isEditMode: { type: Boolean, default: false },
  shiftStatus: { type: String, default: 'scheduled' },
  centerOptions: { type: Array, default: () => [] },
  centersLoading: { type: Boolean, default: false },
  doctorOptions: { type: Array, default: () => [] },
  doctorsLoading: { type: Boolean, default: false },
  schedules: { type: Array, default: () => [] },
  schedulesLoading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const shiftLabelPresets = ['الفترة الصباحية', 'الفترة المسائية', 'وردية طوارئ']

const dayNamesMap = {
  0: 'الأحد',
  1: 'الإثنين',
  2: 'الثلاثاء',
  3: 'الأربعاء',
  4: 'الخميس',
  5: 'الجمعة',
  6: 'السبت',
}

const formatLocalDate = (dateObj) => {
  const year = dateObj.getFullYear()
  const month = String(dateObj.getMonth() + 1).padStart(2, '0')
  const day = String(dateObj.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const todayDateStr = computed(() => formatLocalDate(new Date()))

const tomorrowDateStr = computed(() => {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return formatLocalDate(tomorrow)
})

const isIdentityLocked = computed(
  () => props.isEditMode && props.shiftStatus && props.shiftStatus !== 'scheduled',
)

const selectedDayOfWeek = computed(() => {
  const dateStr = props.modelValue.shift_date
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).getDay()
})

const selectedDateDayLabel = computed(() => {
  if (selectedDayOfWeek.value === null) return ''
  return dayNamesMap[selectedDayOfWeek.value] || ''
})

const filteredDoctorOptions = computed(() => {
  const centerId = Number(props.modelValue.medical_center_id)
  if (!centerId) return props.doctorOptions

  return props.doctorOptions.filter((doc) => {
    if (!Array.isArray(doc.centerIds) || doc.centerIds.length === 0) {
      return Number(doc.id) === Number(props.modelValue.doctor_id)
    }
    return doc.centerIds.includes(centerId) || Number(doc.id) === Number(props.modelValue.doctor_id)
  })
})

const doctorCenterSchedules = computed(() => {
  const centerId = Number(props.modelValue.medical_center_id)
  const doctorId = Number(props.modelValue.doctor_id)
  if (!centerId || !doctorId) return []

  return (props.schedules || []).filter(
    (s) =>
      Number(s.medical_center_id) === centerId &&
      Number(s.doctor_id) === doctorId &&
      (Boolean(s.is_active) || Number(s.id) === Number(props.modelValue.schedule_id)),
  )
})

const matchingDaySchedules = computed(() => {
  if (selectedDayOfWeek.value === null) return []
  return doctorCenterSchedules.value.filter(
    (s) => Number(s.day_of_week) === selectedDayOfWeek.value,
  )
})

const formatTime = (timeStr) => {
  if (!timeStr) return '--:--'
  return String(timeStr).slice(0, 5)
}

const availableScheduleOptions = computed(() => {
  return doctorCenterSchedules.value.map((s) => {
    const dayName = s.day_name || dayNamesMap[Number(s.day_of_week)] || ''
    const labelPart = s.shift_label ? ` - ${s.shift_label}` : ''
    const timePart = ` (${formatTime(s.start_time)} - ${formatTime(s.end_time)})`
    const matchTag =
      selectedDayOfWeek.value !== null && Number(s.day_of_week) === selectedDayOfWeek.value
        ? ' ★ مطابق لليوم'
        : ''

    return {
      id: Number(s.id),
      displayLabel: `${dayName}${labelPart}${timePart}${matchTag}`,
    }
  })
})

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}

const applyMatchingScheduleForSelection = (nextModel) => {
  const centerId = Number(nextModel.medical_center_id)
  const doctorId = Number(nextModel.doctor_id)
  const dateStr = nextModel.shift_date

  if (!centerId || !doctorId || !dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return nextModel
  }

  const [y, m, d] = dateStr.split('-').map(Number)
  const dayOfWeek = new Date(y, m - 1, d).getDay()

  const matches = (props.schedules || []).filter(
    (s) =>
      Number(s.medical_center_id) === centerId &&
      Number(s.doctor_id) === doctorId &&
      Number(s.day_of_week) === dayOfWeek &&
      Boolean(s.is_active),
  )

  if (matches.length === 1) {
    const matched = matches[0]
    return {
      ...nextModel,
      schedule_id: Number(matched.id),
      shift_label: matched.shift_label || nextModel.shift_label,
      scheduled_start_time: formatTime(matched.start_time),
      scheduled_end_time: formatTime(matched.end_time),
    }
  }

  return nextModel
}

const handleCenterChange = (newCenterId) => {
  const numericCenterId = newCenterId ? Number(newCenterId) : null
  let nextModel = {
    ...props.modelValue,
    medical_center_id: numericCenterId,
    schedule_id: null,
  }

  if (numericCenterId && nextModel.doctor_id) {
    const selectedDoc = props.doctorOptions.find(
      (d) => Number(d.id) === Number(nextModel.doctor_id),
    )
    if (
      selectedDoc &&
      Array.isArray(selectedDoc.centerIds) &&
      selectedDoc.centerIds.length > 0 &&
      !selectedDoc.centerIds.includes(numericCenterId)
    ) {
      nextModel.doctor_id = null
    }
  }

  if (!props.isEditMode) {
    nextModel = applyMatchingScheduleForSelection(nextModel)
  }

  emit('update:modelValue', nextModel)
}

const handleDoctorChange = (newDoctorId) => {
  const numericDoctorId = newDoctorId ? Number(newDoctorId) : null
  let nextModel = {
    ...props.modelValue,
    doctor_id: numericDoctorId,
    schedule_id: null,
  }

  if (!props.isEditMode) {
    nextModel = applyMatchingScheduleForSelection(nextModel)
  }

  emit('update:modelValue', nextModel)
}

const handleDateChange = (newDate) => {
  let nextModel = {
    ...props.modelValue,
    shift_date: newDate,
  }

  if (!props.isEditMode) {
    nextModel.schedule_id = null
    nextModel = applyMatchingScheduleForSelection(nextModel)
  }

  emit('update:modelValue', nextModel)
}

const handleScheduleSelect = (scheduleId) => {
  const numericId = scheduleId ? Number(scheduleId) : null
  if (!numericId) {
    updateField('schedule_id', null)
    return
  }

  const found = doctorCenterSchedules.value.find((s) => Number(s.id) === numericId)
  if (!found) {
    updateField('schedule_id', numericId)
    return
  }

  emit('update:modelValue', {
    ...props.modelValue,
    schedule_id: numericId,
    shift_label: found.shift_label || props.modelValue.shift_label,
    scheduled_start_time: formatTime(found.start_time),
    scheduled_end_time: formatTime(found.end_time),
  })
}
</script>
