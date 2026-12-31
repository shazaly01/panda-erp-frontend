<!-- src/modules/loyalty/views/settings/LevelFormDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    :title="level ? 'تعديل المستوى' : 'مستوى جديد'"
    size="md"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="level-form" class="space-y-4" dir="rtl" novalidate @submit.prevent="save">
      <div>
        <AppInput id="level-name" v-model="form.name" label="اسم المستوى" placeholder="مثل: ذهبي" />
        <AppFieldError :message="errors.name" />
      </div>
      <ColorPicker v-model="form.color" />
      <div>
        <AppInput
          id="level-threshold"
          v-model="form.threshold"
          type="number"
          :label="
            isVisits ? 'يصل إليه بعد (عدد الفواتير)' : `يصل إليه إذا اشترى بـ (${DEFAULT_CURRENCY})`
          "
          placeholder="0 لمن سجّل للتو"
        />
        <AppFieldError :message="errors.threshold" />
      </div>
      <div>
        <AppInput
          id="level-multiplier"
          v-model="form.multiplier"
          type="number"
          label="مضاعف النقاط"
        />
        <p class="mt-1 text-xs text-text-muted">1 = النقاط العادية، و2 = ضعف النقاط.</p>
        <AppFieldError :message="errors.multiplier" />
      </div>
      <AppCheckbox v-if="level" id="level-active" v-model="form.is_active" label="مفعّل" />
      <AppFieldError :message="generalError" />
    </form>
    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="level-form" :disabled="saving || !form.name.trim()">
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
import ColorPicker from '@/modules/loyalty/components/ColorPicker.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { DEFAULT_CURRENCY } from '@/utils/formatters'
import service from '@/modules/loyalty/services/loyalty.service'

const props = defineProps({
  level: { type: Object, default: null },
  isVisits: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const saving = ref(false)
const form = ref({
  name: props.level?.name || '',
  color: props.level?.color || 'yellow',
  threshold: props.level?.threshold ?? '',
  multiplier: props.level?.multiplier ?? 1,
  is_active: props.level?.is_active ?? true,
})
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'name',
  'threshold',
  'multiplier',
])

const save = async () => {
  if (saving.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = props.level
      ? await service.updateLevel(props.level.id, form.value)
      : await service.createLevel(form.value)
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
