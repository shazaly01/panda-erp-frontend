<!-- src/modules/shareholding/views/distribution/components/ApprovalForm.vue -->
<!-- قرار الجمعية العمومية باعتماد التوزيع -->
<template>
  <form class="space-y-4" @submit.prevent="save">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div>
        <AppInput id="approval-ref" v-model="form.decision_ref" label="رقم القرار" />
        <AppFieldError :message="errors.decision_ref" />
      </div>
      <div>
        <AppInput
          id="approval-date"
          v-model="form.decision_date"
          type="date"
          label="تاريخ القرار"
        />
        <AppFieldError :message="errors.decision_date" />
      </div>
      <div>
        <AppInput
          id="approval-entry-date"
          v-model="form.entry_date"
          type="date"
          label="تاريخ التسجيل في الحسابات"
        />
        <AppFieldError :message="errors.entry_date" />
      </div>
    </div>
    <AppFieldError :message="generalError" />
    <AppButton type="submit" :disabled="saving || !form.decision_ref.trim()">
      {{ saving ? 'جارٍ الاعتماد...' : 'اعتماد التوزيع' }}
    </AppButton>
  </form>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { todayString } from '@/utils/dates'
import service from '@/modules/shareholding/services/shareholding.service'

const props = defineProps({
  distributionId: { type: Number, required: true },
})

const emit = defineEmits(['saved'])

const toast = useToast()
const form = ref({ decision_ref: '', decision_date: todayString(), entry_date: todayString() })
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(Object.keys(form.value))

const save = async () => {
  if (saving.value || !form.value.decision_ref.trim()) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.approveDistribution(props.distributionId, form.value)
    toast.success(data.message)
    emit('saved')
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
