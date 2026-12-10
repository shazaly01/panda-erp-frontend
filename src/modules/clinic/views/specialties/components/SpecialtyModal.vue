<!-- src/modules/clinic/views/specialties/components/SpecialtyModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="title"
    size="md"
    border-color="border-primary"
    :loading="isSaving"
  >
    <SpecialtyForm v-model="form" />

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'إضافة التخصص' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useSpecialtyStore } from '@/modules/clinic/stores/specialtyStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import SpecialtyForm from './SpecialtyForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  specialtyToEdit: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const specialtyStore = useSpecialtyStore()

const isSaving = ref(false)
const isEditMode = computed(() => Boolean(props.specialtyToEdit))

const title = computed(() =>
  isEditMode.value ? 'تعديل بيانات التخصص الطبي' : 'إضافة تخصص طبي جديد',
)

const defaultForm = () => ({
  code: '',
  name: '',
  english_name: '',
  description: '',
  icon: '',
  sort_order: 0,
  is_active: true,
})

const form = ref(defaultForm())

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      if (isEditMode.value) {
        form.value = {
          code: props.specialtyToEdit.code || '',
          name: props.specialtyToEdit.name || '',
          english_name: props.specialtyToEdit.english_name || '',
          description: props.specialtyToEdit.description || '',
          icon: props.specialtyToEdit.icon || '',
          sort_order: Number(props.specialtyToEdit.sort_order ?? 0),
          is_active: props.specialtyToEdit.is_active ?? true,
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
  return specialtyStore.error || err?.response?.data?.message || 'حدث خطأ أثناء حفظ التخصص الطبي.'
}

const submit = async () => {
  if (!form.value.code.trim()) {
    return toast.error('كود التخصص الطبي مطلوب.')
  }
  if (!form.value.name.trim()) {
    return toast.error('اسم التخصص الطبي مطلوب.')
  }

  const payload = {
    code: form.value.code.trim().toUpperCase(),
    name: form.value.name.trim(),
    english_name: form.value.english_name?.trim() || null,
    description: form.value.description?.trim() || null,
    icon: form.value.icon?.trim() || null,
    sort_order: Number.isFinite(Number(form.value.sort_order)) ? Number(form.value.sort_order) : 0,
    is_active: Boolean(form.value.is_active),
  }

  isSaving.value = true
  try {
    if (isEditMode.value) {
      await specialtyStore.updateSpecialty(props.specialtyToEdit.id, payload)
      toast.success('تم تحديث بيانات التخصص الطبي بنجاح.')
    } else {
      await specialtyStore.createSpecialty(payload)
      toast.success('تم إضافة التخصص الطبي بنجاح.')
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
