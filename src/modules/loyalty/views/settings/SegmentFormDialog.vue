<!-- src/modules/loyalty/views/settings/SegmentFormDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    :title="segment ? 'تعديل الشريحة' : 'شريحة جديدة'"
    size="md"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="segment-form" class="space-y-4" dir="rtl" novalidate @submit.prevent="save">
      <div>
        <AppInput
          id="segment-name"
          v-model="form.name"
          label="اسم الشريحة"
          placeholder="مثل: عائلات"
        />
        <AppFieldError :message="errors.name" />
      </div>
      <ColorPicker v-model="form.color" />
      <div>
        <AppTextarea id="segment-notes" v-model="form.notes" label="ملاحظات (اختياري)" rows="2" />
        <AppFieldError :message="errors.notes" />
      </div>
      <AppCheckbox
        v-if="segment"
        id="segment-active"
        v-model="form.is_active"
        label="مفعّلة: يمكن إضافة أعضاء جدد إليها"
      />
      <AppFieldError :message="generalError" />
    </form>
    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="segment-form" :disabled="saving || !form.name.trim()">
        {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import ColorPicker from '@/modules/loyalty/components/ColorPicker.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import service from '@/modules/loyalty/services/loyalty.service'

const props = defineProps({ segment: { type: Object, default: null } })
const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const saving = ref(false)
const form = ref({
  name: props.segment?.name || '',
  color: props.segment?.color || 'sky',
  notes: props.segment?.notes || '',
  is_active: props.segment?.is_active ?? true,
})
const { errors, generalError, clearErrors, showErrors } = useFormErrors(['name', 'notes'])

const save = async () => {
  if (saving.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = props.segment
      ? await service.updateSegment(props.segment.id, form.value)
      : await service.createSegment(form.value)
    toast.success(data.message)
    emit('saved')
    emit('close')
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
