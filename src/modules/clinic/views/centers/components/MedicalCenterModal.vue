<!-- src/modules/clinic/views/centers/components/MedicalCenterModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="title"
    size="xl"
    border-color="border-primary"
    :loading="isSaving"
  >
    <MedicalCenterForm v-model="form" />

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'إضافة المركز الصحي' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import MedicalCenterForm from './MedicalCenterForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  centerToEdit: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const medicalCenterStore = useMedicalCenterStore()

const isSaving = ref(false)
const isEditMode = computed(() => Boolean(props.centerToEdit))

const title = computed(() =>
  isEditMode.value ? 'تعديل بيانات المركز الصحي' : 'إضافة مركز صحي جديد',
)

const defaultForm = () => ({
  code: '',
  name: '',
  english_name: '',
  type: 'medical_center',
  phone: '',
  email: '',
  city: '',
  address: '',
  latitude: '',
  longitude: '',
  notes: '',
  is_active: true,
})

const form = ref(defaultForm())

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      if (isEditMode.value) {
        form.value = {
          code: props.centerToEdit.code || '',
          name: props.centerToEdit.name || '',
          english_name: props.centerToEdit.english_name || '',
          type: props.centerToEdit.type || null,
          phone: props.centerToEdit.phone || '',
          email: props.centerToEdit.email || '',
          city: props.centerToEdit.city || '',
          address: props.centerToEdit.address || '',
          latitude:
            props.centerToEdit.latitude !== null && props.centerToEdit.latitude !== undefined
              ? String(props.centerToEdit.latitude)
              : '',
          longitude:
            props.centerToEdit.longitude !== null && props.centerToEdit.longitude !== undefined
              ? String(props.centerToEdit.longitude)
              : '',
          notes: props.centerToEdit.notes || '',
          is_active: props.centerToEdit.is_active ?? true,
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
  return (
    medicalCenterStore.error || err?.response?.data?.message || 'حدث خطأ أثناء حفظ المركز الصحي.'
  )
}

const parseOptionalCoordinate = (rawValue) => {
  if (rawValue === '' || rawValue === null || rawValue === undefined) return null
  const num = Number(rawValue)
  return Number.isFinite(num) ? num : null
}

const submit = async () => {
  if (!form.value.code.trim()) {
    return toast.error('كود المركز الصحي مطلوب.')
  }
  if (!form.value.name.trim()) {
    return toast.error('اسم المركز الصحي مطلوب.')
  }

  const lat = parseOptionalCoordinate(form.value.latitude)
  if (lat !== null && (lat < -90 || lat > 90)) {
    return toast.error('خط العرض يجب أن يكون بين -90 و 90.')
  }

  const lng = parseOptionalCoordinate(form.value.longitude)
  if (lng !== null && (lng < -180 || lng > 180)) {
    return toast.error('خط الطول يجب أن يكون بين -180 و 180.')
  }

  const payload = {
    code: form.value.code.trim().toUpperCase(),
    name: form.value.name.trim(),
    english_name: form.value.english_name?.trim() || null,
    type: form.value.type || null,
    phone: form.value.phone?.trim() || null,
    email: form.value.email?.trim() || null,
    city: form.value.city?.trim() || null,
    address: form.value.address?.trim() || null,
    latitude: lat,
    longitude: lng,
    notes: form.value.notes?.trim() || null,
    is_active: Boolean(form.value.is_active),
  }

  isSaving.value = true
  try {
    if (isEditMode.value) {
      await medicalCenterStore.updateCenter(props.centerToEdit.id, payload)
      toast.success('تم تحديث بيانات المركز الصحي بنجاح.')
    } else {
      await medicalCenterStore.createCenter(payload)
      toast.success('تم إضافة المركز الصحي بنجاح.')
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
