<!-- src/modules/clinic/views/medical-records/components/MedicalRecordUploadModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    title="رفع وأرشفة مستند طبي جديد"
    size="2xl"
    border-color="border-primary"
    :loading="uploading"
  >
    <MedicalRecordUploadForm
      v-model="form"
      :initial-patient="presetPatient"
      :lock-patient="Boolean(presetPatient?.id)"
      :centers="allCenters"
      :doctors="allDoctors"
    />

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="uploading">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="uploading">
        <span v-if="uploading">جاري الرفع والأرشفة...</span>
        <span v-else>رفع وحفظ المستند</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useMedicalRecordStore } from '@/modules/clinic/stores/medicalRecordStore'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'
import { useDoctorStore } from '@/modules/clinic/stores/doctorStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import MedicalRecordUploadForm from './MedicalRecordUploadForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  presetPatient: { type: Object, default: null },
  presetVisitId: { type: [Number, String, null], default: null },
  presetCenterId: { type: [Number, String, null], default: null },
  presetDoctorId: { type: [Number, String, null], default: null },
  presetCategory: { type: String, default: 'lab' },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const medicalRecordStore = useMedicalRecordStore()
const medicalCenterStore = useMedicalCenterStore()
const doctorStore = useDoctorStore()

const { uploading } = storeToRefs(medicalRecordStore)
const { allCenters } = storeToRefs(medicalCenterStore)
const { allDoctors } = storeToRefs(doctorStore)

const getTodayDateString = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const defaultForm = () => ({
  patient_id: props.presetPatient?.id ? Number(props.presetPatient.id) : null,
  visit_id: props.presetVisitId ? Number(props.presetVisitId) : null,
  medical_center_id: props.presetCenterId ? Number(props.presetCenterId) : null,
  doctor_id: props.presetDoctorId ? Number(props.presetDoctorId) : null,
  category: props.presetCategory || 'lab',
  title: '',
  record_date: getTodayDateString(),
  file: null,
  quick_notes: '',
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
      form.value = defaultForm()
      await ensureReferenceDataLoaded()
    }
  },
  { immediate: true },
)

const close = () => {
  if (uploading.value) return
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
  return medicalRecordStore.error || err?.response?.data?.message || 'فشل رفع المستند الطبي.'
}

const submit = async () => {
  if (!form.value.patient_id) {
    return toast.error('يرجى اختيار المريض صاحب المستند أولاً.')
  }
  if (!form.value.category) {
    return toast.error('يرجى تحديد نوع المستند الطبي.')
  }
  if (!form.value.file) {
    return toast.error('يرجى إرفاق ملف المستند (صورة أو PDF).')
  }
  if (!String(form.value.title || '').trim()) {
    return toast.error('عنوان المستند الطبي مطلوب.')
  }

  const payload = {
    patient_id: Number(form.value.patient_id),
    visit_id: form.value.visit_id ? Number(form.value.visit_id) : null,
    medical_center_id: form.value.medical_center_id ? Number(form.value.medical_center_id) : null,
    doctor_id: form.value.doctor_id ? Number(form.value.doctor_id) : null,
    category: form.value.category,
    title: form.value.title.trim(),
    record_date: form.value.record_date || null,
    file: form.value.file,
    quick_notes: form.value.quick_notes?.trim() || null,
  }

  try {
    const res = await medicalRecordStore.uploadRecord(payload)
    toast.success('تم رفع وأرشفة المستند الطبي بنجاح.')
    emit('update:modelValue', false)
    emit('saved', res?.data ?? res)
  } catch (err) {
    toast.error(extractErrorMessage(err))
  }
}
</script>
