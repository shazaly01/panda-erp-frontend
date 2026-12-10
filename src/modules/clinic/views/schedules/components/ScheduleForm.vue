<!-- src/modules/clinic/views/schedules/components/ScheduleForm.vue -->
<template>
  <div
    class="-m-3 p-4 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-3.5 text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <!-- الصف الأول: المركز الصحي + الطبيب -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <AppDropdown
          id="schedule-center-id"
          label="المركز الصحي *"
          :model-value="modelValue.medical_center_id"
          @update:model-value="handleCenterChange($event)"
          :options="centerOptions"
          option-label="displayLabel"
          option-value="id"
          placeholder="اختر المركز الصحي..."
          filter-placeholder="ابحث باسم المركز أو الكود..."
          :loading="centersLoading"
          required
        />
      </div>

      <div>
        <AppDropdown
          id="schedule-doctor-id"
          label="الطبيب *"
          :model-value="modelValue.doctor_id"
          @update:model-value="updateField('doctor_id', $event)"
          :options="filteredDoctorOptions"
          option-label="displayLabel"
          option-value="id"
          placeholder="اختر الطبيب..."
          filter-placeholder="ابحث باسم الطبيب أو التخصص..."
          :loading="doctorsLoading"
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

    <!-- الصف الثاني: اختيار يوم الأسبوع (أزرار تفاعلية سريعة) -->
    <div class="space-y-1.5">
      <div class="flex items-center justify-between pr-1">
        <label class="text-xs font-bold text-text-secondary">يوم الدوام الأسبوعي *</label>
        <span v-if="selectedDayLabel" class="text-[11px] font-bold text-primary">
          المحدد: {{ selectedDayLabel }}
        </span>
      </div>

      <div class="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
        <button
          v-for="day in weekDays"
          :key="day.value"
          type="button"
          :aria-pressed="Number(modelValue.day_of_week) === day.value"
          @click="updateField('day_of_week', day.value)"
          class="py-2 px-1.5 rounded-lg border text-xs font-bold text-center transition-all cursor-pointer select-none"
          :class="
            Number(modelValue.day_of_week) === day.value
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50 hover:text-text-primary'
          "
        >
          {{ day.label }}
        </button>
      </div>
    </div>

    <!-- الصف الثالث: مسمى الفترة + اختصارات سريعة -->
    <div class="space-y-1.5">
      <AppInput
        id="schedule-shift-label"
        type="text"
        label="مسمى الفترة / الوردية (اختياري)"
        :model-value="modelValue.shift_label"
        @update:model-value="updateField('shift_label', $event)"
        placeholder="مثال: الفترة الصباحية، الفترة المسائية..."
        maxlength="50"
      />

      <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
        <span class="text-[11px] font-semibold text-text-muted ml-1">اختيار سريع:</span>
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

    <!-- الصف الرابع: وقت البداية + وقت النهاية + اختصارات الأوقات -->
    <div class="p-3 rounded-xl bg-surface-card/85 border border-surface-border space-y-2.5">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            for="schedule-start-time"
            class="block text-xs font-semibold text-text-muted mb-1.5 select-none"
          >
            وقت بداية الدوام *
          </label>
          <input
            id="schedule-start-time"
            type="time"
            step="60"
            :value="modelValue.start_time"
            @input="updateField('start_time', $event.target.value)"
            dir="ltr"
            required
            class="block w-full h-[42px] rounded-lg px-3 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-text-primary text-sm font-bold font-mono text-center shadow-2xs hover:border-primary/70 focus:bg-surface-section dark:focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
          />
        </div>

        <div>
          <label
            for="schedule-end-time"
            class="block text-xs font-semibold text-text-muted mb-1.5 select-none"
          >
            وقت نهاية الدوام *
          </label>
          <input
            id="schedule-end-time"
            type="time"
            step="60"
            :value="modelValue.end_time"
            @input="updateField('end_time', $event.target.value)"
            dir="ltr"
            required
            class="block w-full h-[42px] rounded-lg px-3 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-text-primary text-sm font-bold font-mono text-center shadow-2xs hover:border-primary/70 focus:bg-surface-section dark:focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
          />
        </div>
      </div>

      <!-- اختصارات أوقات شائعة -->
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-[11px] font-semibold text-text-muted ml-1">أوقات جاهزة:</span>
        <button
          v-for="range in timeRangePresets"
          :key="range.label"
          type="button"
          @click="applyTimePreset(range)"
          class="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold border transition-colors cursor-pointer"
          :class="
            modelValue.start_time === range.start && modelValue.end_time === range.end
              ? 'bg-primary/15 text-primary border-primary/50'
              : 'bg-surface-section text-text-secondary border-surface-border hover:border-primary/40'
          "
        >
          {{ range.label }}
        </button>
      </div>

      <!-- ملخص المدة والسعة التقديرية -->
      <div
        v-if="durationSummary"
        class="pt-2 border-t border-surface-border/70 flex flex-wrap items-center justify-between gap-2 text-[11px]"
      >
        <span class="font-bold text-text-secondary">
          مدة الفترة:
          <strong class="text-primary">{{ durationSummary.formattedDuration }}</strong>
        </span>

        <div v-if="durationSummary.suggestedCapacity" class="flex items-center gap-2">
          <span class="text-text-muted">
            السعة التقديرية ({{ durationSummary.consultationMinutes }} د/مريض):
            <strong class="text-text-primary font-mono">{{
              durationSummary.suggestedCapacity
            }}</strong>
          </span>
          <button
            type="button"
            @click="updateField('max_bookings', durationSummary.suggestedCapacity)"
            class="px-2 py-0.5 rounded bg-info/10 text-info border border-info/30 font-bold hover:bg-info/20 transition-colors cursor-pointer"
          >
            اعتماد كحد أقصى
          </button>
        </div>
      </div>
    </div>

    <!-- الصف الخامس: الحد الأقصى للحجوزات -->
    <div>
      <AppInput
        id="schedule-max-bookings"
        type="number"
        label="الحد الأقصى للحجوزات في هذه الفترة (اتركه فارغاً لعدد مفتوح)"
        :model-value="modelValue.max_bookings"
        @update:model-value="updateMaxBookings($event)"
        placeholder="مثال: 25"
        min="1"
        max="500"
        dir="ltr"
      />
    </div>

    <!-- الصف السادس: حالة التفعيل -->
    <div
      class="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-card border border-surface-border"
    >
      <label class="relative inline-flex items-center cursor-pointer select-none">
        <input
          type="checkbox"
          :checked="modelValue.is_active"
          @change="updateField('is_active', $event.target.checked)"
          class="sr-only peer"
        />
        <div
          class="w-10 h-5 bg-surface-border peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/25 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-surface-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"
        ></div>
        <span class="ms-2.5 text-xs font-bold text-text-primary">
          {{
            modelValue.is_active
              ? 'موعد الدوام نشط (يظهر في جدول الحجوزات والورديات)'
              : 'موعد الدوام موقوف'
          }}
        </span>
      </label>

      <span
        class="text-[10px] font-bold px-2 py-0.5 rounded-full border"
        :class="
          modelValue.is_active
            ? 'bg-success/10 text-success border-success/30'
            : 'bg-danger/10 text-danger border-danger/30'
        "
      >
        {{ modelValue.is_active ? 'مفعّل' : 'معطّل' }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
  centerOptions: { type: Array, default: () => [] },
  centersLoading: { type: Boolean, default: false },
  doctorOptions: { type: Array, default: () => [] },
  doctorsLoading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

// ترتيب أيام الأسبوع من السبت إلى الجمعة مع مطابقة أرقام الباك إند (0 = الأحد .. 6 = السبت)
const weekDays = [
  { value: 6, label: 'السبت' },
  { value: 0, label: 'الأحد' },
  { value: 1, label: 'الإثنين' },
  { value: 2, label: 'الثلاثاء' },
  { value: 3, label: 'الأربعاء' },
  { value: 4, label: 'الخميس' },
  { value: 5, label: 'الجمعة' },
]

const shiftLabelPresets = ['الفترة الصباحية', 'الفترة المسائية', 'فترة الظهيرة', 'عيادة مسائية']

const timeRangePresets = [
  { label: '08:00 - 13:00', start: '08:00', end: '13:00', shiftLabel: 'الفترة الصباحية' },
  { label: '09:00 - 14:00', start: '09:00', end: '14:00', shiftLabel: 'الفترة الصباحية' },
  { label: '16:00 - 21:00', start: '16:00', end: '21:00', shiftLabel: 'الفترة المسائية' },
  { label: '17:00 - 22:00', start: '17:00', end: '22:00', shiftLabel: 'الفترة المسائية' },
]

const selectedDayLabel = computed(() => {
  const found = weekDays.find((d) => d.value === Number(props.modelValue.day_of_week))
  return found ? found.label : ''
})

// تصفية قائمة الأطباء بناءً على المركز الصحي المختار (إذا كان لدى الطبيب مراكز مرتبطة)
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

const parseTimeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string' || !timeStr.includes(':')) return null
  const [hoursStr, minutesStr] = timeStr.split(':')
  const hours = Number(hoursStr)
  const minutes = Number(minutesStr)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
  return hours * 60 + minutes
}

const durationSummary = computed(() => {
  const startMins = parseTimeToMinutes(props.modelValue.start_time)
  const endMins = parseTimeToMinutes(props.modelValue.end_time)
  if (startMins === null || endMins === null || endMins <= startMins) return null

  const totalMinutes = endMins - startMins
  const hours = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60

  const parts = []
  if (hours > 0) parts.push(`${hours} ساعة`)
  if (mins > 0) parts.push(`${mins} دقيقة`)

  const selectedDoc = props.doctorOptions.find(
    (d) => Number(d.id) === Number(props.modelValue.doctor_id),
  )
  const centerId = Number(props.modelValue.medical_center_id)
  const centerSpecificMinutes =
    centerId && selectedDoc?.centerMinutesMap ? selectedDoc.centerMinutesMap[centerId] : null
  const consultationMinutes =
    centerSpecificMinutes || selectedDoc?.defaultConsultationMinutes || null

  const suggestedCapacity =
    consultationMinutes && consultationMinutes > 0
      ? Math.max(1, Math.floor(totalMinutes / consultationMinutes))
      : null

  return {
    formattedDuration: parts.join(' و '),
    consultationMinutes,
    suggestedCapacity,
  }
})

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}

const handleCenterChange = (newCenterId) => {
  const numericCenterId = newCenterId ? Number(newCenterId) : null
  const nextModel = {
    ...props.modelValue,
    medical_center_id: numericCenterId,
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

  emit('update:modelValue', nextModel)
}

const applyTimePreset = (range) => {
  const nextModel = {
    ...props.modelValue,
    start_time: range.start,
    end_time: range.end,
  }
  if (!nextModel.shift_label) {
    nextModel.shift_label = range.shiftLabel
  }
  emit('update:modelValue', nextModel)
}

const updateMaxBookings = (value) => {
  if (value === '' || value === null || value === undefined) {
    updateField('max_bookings', '')
    return
  }
  const parsed = Number(value)
  updateField('max_bookings', Number.isFinite(parsed) ? parsed : '')
}
</script>
