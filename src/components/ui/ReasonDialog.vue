<!-- src/components/ui/ReasonDialog.vue -->
<!-- تأكيد إجراء يُطلب له سبب -->
<template>
  <AppDialog
    :model-value="true"
    :title="title"
    size="md"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="reason-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <p class="text-sm text-text-secondary">{{ message }}</p>
      <slot />
      <div>
        <AppTextarea id="reason-text" v-model="reason" label="السبب" rows="2" />
        <AppFieldError :message="errors.reason" />
      </div>
      <AppFieldError :message="generalError" />
    </form>
    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">رجوع</AppButton>
      <AppButton
        type="submit"
        form="reason-form"
        variant="danger"
        :disabled="saving || !reason.trim()"
      >
        {{ saving ? 'جارٍ الحفظ...' : 'تأكيد' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppDialog from './AppDialog.vue'
import AppButton from './AppButton.vue'
import AppTextarea from './AppTextarea.vue'
import AppFieldError from './AppFieldError.vue'
import { useFormErrors } from '@/composables/useFormErrors'

const props = defineProps({
  title: { type: String, required: true },
  message: { type: String, required: true },
  submit: { type: Function, required: true }, // (reason) => رد الخادم وفيه message
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const reason = ref('')
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(['reason'])

const save = async () => {
  if (saving.value || !reason.value.trim()) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await props.submit(reason.value)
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
