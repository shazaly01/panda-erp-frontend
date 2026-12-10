<!-- src/modules/clinic/views/shifts/components/ShiftModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="title"
    size="2xl"
    border-color="border-primary"
    :loading="isSaving"
  >
    <ShiftForm
      v-model="form"
      :is-edit-mode="isEditMode"
      :shift-status="shiftToEdit?.status || 'scheduled'"
      :center-options="centerOptions"
      :centers-loading="centersLoading"
      :doctor-options="doctorOptions"
      :doctors-loading="doctorsLoading"
      :schedules="allSchedules"
      :schedules-loading="schedulesLoading"
    />

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'إنشاء الوردية' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useClinicShiftStore } from '@/modules/clinic/stores/clinicShiftStore'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'
import { useDoctorStore } from '@/modules/clinic/stores/doctorStore'
import { useDoctorScheduleStore } from '@/modules/clinic/stores/doctorScheduleStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import ShiftForm from './ShiftForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  shiftToEdit: { type: Object, default: null },
  presetCenterId: { type: [Number, String, null], default: null },
  presetDoctorId: { type: [Number, String, null], default: null },
  presetDate: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const shiftStore = useClinicShiftStore()
const medicalCenterStore = useMedicalCenterStore()
const doctorStore = useDoctorStore()
const scheduleStore = useDoctorScheduleStore()

const { allCenters, loading: centersLoading } = storeToRefs(medicalCenterStore)
const { allDoctors, loading: doctorsLoading } = storeToRefs(doctorStore)
const { allSchedules, loading: schedulesLoading } = storeToRefs(scheduleStore)

const isSaving = ref(false)
const isEditMode = computed(() => Boolean(props.shiftToEdit))

const title = computed(() =>
  isEditMode.value ? 'تعديل بيانات الوردية' : 'إنشاء وردية عيادة جديدة',
)

const getTodayDateString = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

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

    const centerIds = rawCenters.map((c) => Number(c.id))
    const name = doctor.full_name || `طبيب #${doctor.id}`
    const specialtySuffix = doctor.specialty?.name ? ` - ${doctor.specialty.name}` : ''

    return {
      id: Number(doctor.id),
      displayLabel: `${name}${specialtySuffix}`,
      centerIds,
    }
  }),
)

const normalizeTimeToHi = (rawTime) => {
  if (!rawTime) return ''
  const str = String(rawTime).trim()
  if (str.length >= 5 && str.includes(':')) {
    return str.slice(0, 5)
  }
  return ''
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
  schedule_id: null,
  shift_date: props.presetDate || getTodayDateString(),
  shift_label: '',
  scheduled_start_time: '',
  scheduled_end_time: '',
  notes: '',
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
  if ((allSchedules.value || []).length === 0) {
    tasks.push(scheduleStore.fetchAllSchedules())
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
          medical_center_id: Number(props.shiftToEdit.medical_center_id),
          doctor_id: Number(props.shiftToEdit.doctor_id),
          schedule_id: props.shiftToEdit.schedule_id ? Number(props.shiftToEdit.schedule_id) : null,
          shift_date: props.shiftToEdit.shift_date || getTodayDateString(),
          shift_label: props.shiftToEdit.shift_label || '',
          scheduled_start_time: normalizeTimeToHi(props.shiftToEdit.scheduled_start_time),
          scheduled_end_time: normalizeTimeToHi(props.shiftToEdit.scheduled_end_time),
          notes: props.shiftToEdit.notes || '',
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
  return shiftStore.error || err?.response?.data?.message || 'حدث خطأ أثناء حفظ بيانات الوردية.'
}

const submit = async () => {
  if (!form.value.medical_center_id) {
    return toast.error('المركز الصحي مطلوب.')
  }
  if (!form.value.doctor_id) {
    return toast.error('الطبيب مطلوب.')
  }
  if (!form.value.shift_date) {
    return toast.error('تاريخ الوردية مطلوب.')
  }

  const startTime = normalizeTimeToHi(form.value.scheduled_start_time) || null
  const endTime = normalizeTimeToHi(form.value.scheduled_end_time) || null

  if (startTime && endTime && endTime <= startTime) {
    return toast.error('وقت النهاية المجدول يجب أن يكون بعد وقت البداية.')
  }

  const payload = {
    medical_center_id: Number(form.value.medical_center_id),
    doctor_id: Number(form.value.doctor_id),
    schedule_id: form.value.schedule_id ? Number(form.value.schedule_id) : null,
    shift_date: form.value.shift_date,
    shift_label: form.value.shift_label?.trim() || null,
    scheduled_start_time: startTime,
    scheduled_end_time: endTime,
    notes: form.value.notes?.trim() || null,
  }

  isSaving.value = true
  try {
    if (isEditMode.value) {
      await shiftStore.updateShift(props.shiftToEdit.id, payload)
      toast.success('تم تحديث بيانات الوردية بنجاح.')
    } else {
      await shiftStore.createShift(payload)
      toast.success('تم إنشاء وردية العيادة بنجاح.')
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
