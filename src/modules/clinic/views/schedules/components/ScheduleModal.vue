<!-- src/modules/clinic/views/schedules/components/ScheduleModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="title"
    size="xl"
    border-color="border-primary"
    :loading="isSaving"
  >
    <ScheduleForm
      v-model="form"
      :center-options="centerOptions"
      :centers-loading="centersLoading"
      :doctor-options="doctorOptions"
      :doctors-loading="doctorsLoading"
    />

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'إضافة موعد الدوام' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useDoctorScheduleStore } from '@/modules/clinic/stores/doctorScheduleStore'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'
import { useDoctorStore } from '@/modules/clinic/stores/doctorStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import ScheduleForm from './ScheduleForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  scheduleToEdit: { type: Object, default: null },
  presetCenterId: { type: [Number, String, null], default: null },
  presetDoctorId: { type: [Number, String, null], default: null },
  presetDayOfWeek: { type: [Number, String, null], default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const scheduleStore = useDoctorScheduleStore()
const medicalCenterStore = useMedicalCenterStore()
const doctorStore = useDoctorStore()

const { allCenters, loading: centersLoading } = storeToRefs(medicalCenterStore)
const { allDoctors, loading: doctorsLoading } = storeToRefs(doctorStore)

const isSaving = ref(false)
const isEditMode = computed(() => Boolean(props.scheduleToEdit))

const title = computed(() =>
  isEditMode.value ? 'تعديل موعد دوام الطبيب' : 'إضافة موعد دوام أسبوعي جديد',
)

const centerOptions = computed(() =>
  (allCenters.value || []).map((center) => ({
    id: Number(center.id),
    displayLabel: center.code ? `${center.name} (${center.code})` : center.name,
  })),
)

const doctorOptions = computed(() =>
  (allDoctors.value || []).map((doctor) => {
    const rawCenters = Array.isArray(doctor.medical_centers)
      ? doctor.medical_centers
      : Array.isArray(doctor.medicalCenters)
        ? doctor.medicalCenters
        : []

    const centerIds = []
    const centerMinutesMap = {}

    rawCenters.forEach((c) => {
      const cId = Number(c.id)
      centerIds.push(cId)
      const assignment = c.doctor_assignment || c.pivot || {}
      if (assignment.consultation_minutes) {
        centerMinutesMap[cId] = Number(assignment.consultation_minutes)
      }
    })

    const name = doctor.full_name || `طبيب #${doctor.id}`
    const specialtySuffix = doctor.specialty?.name ? ` - ${doctor.specialty.name}` : ''

    return {
      id: Number(doctor.id),
      displayLabel: `${name}${specialtySuffix}`,
      centerIds,
      centerMinutesMap,
      defaultConsultationMinutes: doctor.default_consultation_minutes
        ? Number(doctor.default_consultation_minutes)
        : null,
    }
  }),
)

const normalizeTimeToHi = (rawTime, fallback = '08:00') => {
  if (!rawTime) return fallback
  const str = String(rawTime).trim()
  if (str.length >= 5 && str.includes(':')) {
    return str.slice(0, 5)
  }
  return fallback
}

const defaultForm = () => ({
  medical_center_id:
    props.presetCenterId !== null && props.presetCenterId !== ''
      ? Number(props.presetCenterId)
      : null,
  doctor_id:
    props.presetDoctorId !== null && props.presetDoctorId !== ''
      ? Number(props.presetDoctorId)
      : null,
  day_of_week:
    props.presetDayOfWeek !== null && props.presetDayOfWeek !== ''
      ? Number(props.presetDayOfWeek)
      : 6, // السبت افتراضياً
  shift_label: 'الفترة الصباحية',
  start_time: '08:00',
  end_time: '13:00',
  max_bookings: '',
  is_active: true,
})

const form = ref(defaultForm())

const ensureReferenceDataLoaded = async () => {
  const tasks = []
  if ((allCenters.value || []).length === 0) {
    tasks.push(medicalCenterStore.fetchAllCenters())
  }
  if ((allDoctors.value || []).length === 0) {
    tasks.push(doctorStore.fetchAllDoctors())
  }
  if (tasks.length > 0) {
    await Promise.allSettled(tasks)
  }
}

watch(
  () => props.modelValue,
  async (isOpen) => {
    if (isOpen) {
      if (isEditMode.value) {
        form.value = {
          medical_center_id: Number(props.scheduleToEdit.medical_center_id),
          doctor_id: Number(props.scheduleToEdit.doctor_id),
          day_of_week: Number(props.scheduleToEdit.day_of_week ?? 6),
          shift_label: props.scheduleToEdit.shift_label || '',
          start_time: normalizeTimeToHi(props.scheduleToEdit.start_time, '08:00'),
          end_time: normalizeTimeToHi(props.scheduleToEdit.end_time, '13:00'),
          max_bookings:
            props.scheduleToEdit.max_bookings !== null &&
            props.scheduleToEdit.max_bookings !== undefined
              ? Number(props.scheduleToEdit.max_bookings)
              : '',
          is_active: props.scheduleToEdit.is_active ?? true,
        }
      } else {
        form.value = defaultForm()
      }

      await ensureReferenceDataLoaded()
    }
  },
  { immediate: true },
)

const close = () => {
  if (isSaving.value) return
  emit('update:modelValue', false)
}

const extractErrorMessage = (err) => {
  const validationErrors = err?.response?.data?.errors
  if (validationErrors && typeof validationErrors === 'object') {
    const firstFieldErrors = Object.values(validationErrors)[0]
    if (Array.isArray(firstFieldErrors) && firstFieldErrors[0]) {
      return firstFieldErrors[0]
    }
  }
  return scheduleStore.error || err?.response?.data?.message || 'حدث خطأ أثناء حفظ موعد الدوام.'
}

const submit = async () => {
  if (!form.value.medical_center_id) {
    return toast.error('يرجى اختيار المركز الصحي.')
  }
  if (!form.value.doctor_id) {
    return toast.error('يرجى اختيار الطبيب.')
  }

  const dayVal = Number(form.value.day_of_week)
  if (!Number.isInteger(dayVal) || dayVal < 0 || dayVal > 6) {
    return toast.error('يرجى اختيار يوم الأسبوع بشكل صحيح.')
  }

  const startTime = normalizeTimeToHi(form.value.start_time, '')
  const endTime = normalizeTimeToHi(form.value.end_time, '')
  if (!startTime) {
    return toast.error('وقت بداية الدوام مطلوب.')
  }
  if (!endTime) {
    return toast.error('وقت نهاية الدوام مطلوب.')
  }
  if (endTime <= startTime) {
    return toast.error('وقت نهاية الدوام يجب أن يكون بعد وقت البداية.')
  }

  let maxBookings = null
  if (
    form.value.max_bookings !== '' &&
    form.value.max_bookings !== null &&
    form.value.max_bookings !== undefined
  ) {
    const parsedMax = Number(form.value.max_bookings)
    if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 500) {
      return toast.error('الحد الأقصى للحجوزات يجب أن يكون رقماً صحيحاً بين 1 و 500.')
    }
    maxBookings = parsedMax
  }

  const payload = {
    medical_center_id: Number(form.value.medical_center_id),
    doctor_id: Number(form.value.doctor_id),
    day_of_week: dayVal,
    shift_label: form.value.shift_label?.trim() || null,
    start_time: startTime,
    end_time: endTime,
    max_bookings: maxBookings,
    is_active: Boolean(form.value.is_active),
  }

  isSaving.value = true
  try {
    if (isEditMode.value) {
      await scheduleStore.updateSchedule(props.scheduleToEdit.id, payload)
      toast.success('تم تحديث موعد دوام الطبيب بنجاح.')
    } else {
      await scheduleStore.createSchedule(payload)
      toast.success('تم إضافة موعد دوام الطبيب بنجاح.')
    }

    emit('update:modelValue', false)
    emit('saved')
  } catch (err) {
    toast.error(extractErrorMessage(err))
  } finally {
    isSaving.value = false
  }
}
</script>
