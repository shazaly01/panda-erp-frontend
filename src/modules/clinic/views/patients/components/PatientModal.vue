<!-- src/modules/clinic/views/patients/components/PatientModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="title"
    size="2xl"
    border-color="border-primary"
    :loading="isSaving"
  >
    <PatientForm
      v-model="form"
      :is-edit-mode="isEditMode"
      :file-number="patientToEdit?.file_number || ''"
      :has-app-account="
        Boolean(patientToEdit?.has_app_account || patientToEdit?.patient_account_id)
      "
    />

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'فتح ملف المريض' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { usePatientStore } from '@/modules/clinic/stores/patientStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import PatientForm from './PatientForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  patientToEdit: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const patientStore = usePatientStore()

const isSaving = ref(false)
const isEditMode = computed(() => Boolean(props.patientToEdit))

const title = computed(() => (isEditMode.value ? 'تعديل بيانات ملف المريض' : 'فتح ملف مريض جديد'))

const defaultForm = () => ({
  patient_account_id: null,
  full_name: '',
  phone: '',
  gender: 'male',
  birth_date: '',
  birth_date_is_approximate: false,
  blood_type: '',
  relation_type: null,
  medical_alerts: '',
  chronic_diseases: '',
  notes: '',
})

const form = ref(defaultForm())

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      if (isEditMode.value) {
        form.value = {
          patient_account_id: props.patientToEdit.patient_account_id ?? null,
          full_name: props.patientToEdit.full_name || '',
          phone: props.patientToEdit.phone || '',
          gender: props.patientToEdit.gender || 'male',
          birth_date: props.patientToEdit.birth_date || '',
          birth_date_is_approximate: Boolean(props.patientToEdit.birth_date_is_approximate),
          blood_type: props.patientToEdit.blood_type || '',
          relation_type: props.patientToEdit.relation_type || null,
          medical_alerts: props.patientToEdit.medical_alerts || '',
          chronic_diseases: props.patientToEdit.chronic_diseases || '',
          notes: props.patientToEdit.notes || '',
        }
      } else {
        form.value = defaultForm()
      }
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
  return patientStore.error || err?.response?.data?.message || 'حدث خطأ أثناء حفظ ملف المريض.'
}

const submit = async () => {
  if (!form.value.full_name.trim()) {
    return toast.error('اسم المريض الكامل مطلوب.')
  }
  if (!form.value.gender) {
    return toast.error('تحديد جنس المريض مطلوب.')
  }

  const payload = {
    patient_account_id: form.value.patient_account_id
      ? Number(form.value.patient_account_id)
      : null,
    full_name: form.value.full_name.trim(),
    phone: form.value.phone?.trim() || null,
    gender: form.value.gender,
    birth_date: form.value.birth_date || null,
    birth_date_is_approximate: form.value.birth_date_is_approximate,
    blood_type: form.value.blood_type || null,
    relation_type: form.value.relation_type || null,
    medical_alerts: form.value.medical_alerts?.trim() || null,
    chronic_diseases: form.value.chronic_diseases?.trim() || null,
    notes: form.value.notes?.trim() || null,
  }

  isSaving.value = true
  try {
    let responseData = null
    if (isEditMode.value) {
      responseData = await patientStore.updatePatient(props.patientToEdit.id, payload)
      toast.success('تم تحديث بيانات ملف المريض بنجاح.')
    } else {
      responseData = await patientStore.createPatient(payload)
      const createdFileNumber = responseData?.data?.file_number
      toast.success(
        createdFileNumber
          ? `تم فتح ملف المريض بنجاح برقم (${createdFileNumber}).`
          : 'تم فتح ملف المريض بنجاح.',
      )
    }

    emit('update:modelValue', false)
    emit('saved', responseData?.data ?? responseData)
  } catch (err) {
    toast.error(extractErrorMessage(err))
  } finally {
    isSaving.value = false
  }
}
</script>
