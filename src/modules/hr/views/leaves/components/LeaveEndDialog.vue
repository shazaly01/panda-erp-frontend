<!-- src/modules/hr/views/leaves/components/LeaveEndDialog.vue -->
<!-- إجازة معتمدة تغيّرت: لم يأخذها الموظف، أو عاد قبل نهايتها -->
<template>
  <AppDialog
    :model-value="true"
    :title="`تغيير إجازة ${leave.employee_name}`"
    size="md"
    :loading="isSaving"
    @update:model-value="$emit('close')"
  >
    <form id="leave-end-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <p class="text-sm text-text-secondary">
        معتمدة من <bdi>{{ leave.start_date }}</bdi> إلى <bdi>{{ leave.end_date }}</bdi>
      </p>

      <AppSegmented v-if="leave.total_days > 1" v-model="change" :options="CHANGES" />

      <div v-if="change === 'return'">
        <AppInput
          id="leave-last-day"
          v-model="lastDay"
          type="date"
          label="آخر يوم أخذه من الإجازة"
          required
        />
        <AppFieldError :message="errors.last_day" />
        <p v-if="returnedDays > 0" class="mt-2 text-sm text-text-secondary">
          {{
            leave.is_paid
              ? `يعود إلى رصيده: ${daysLabel(returnedDays)}`
              : `لا تُخصم من راتبه: ${daysLabel(returnedDays)}`
          }}
        </p>
      </div>

      <div v-else>
        <AppTextarea id="leave-cancel-reason" v-model="reason" label="سبب الإلغاء" rows="2" />
        <AppFieldError :message="errors.reason" />
        <p class="mt-2 text-sm text-text-secondary">
          {{ leave.is_paid ? 'تعود كل أيامها إلى رصيده.' : 'لا تُخصم أيامها من راتبه.' }}
        </p>
      </div>

      <PayrollConfirm v-if="payrollNotice" v-model="payrollConfirmed" :notice="payrollNotice" />
      <AppFieldError :message="generalError" />
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="isSaving" @click="$emit('close')">رجوع</AppButton>
      <AppButton type="submit" form="leave-end-form" :disabled="isSaving || !isReady">
        {{ isSaving ? 'جارٍ الحفظ...' : change === 'return' ? 'تسجيل العودة' : 'إلغاء الإجازة' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import PayrollConfirm from './PayrollConfirm.vue'
import leaveService from '@/modules/hr/services/leave.service'
import { useFormErrors } from '@/composables/useFormErrors'
import { countDays, daysLabel, todayDate } from '../leaveDisplay'

const CHANGES = [
  { value: 'return', label: 'عاد مبكراً' },
  { value: 'cancel', label: 'لم يأخذها' },
]

const props = defineProps({
  leave: { type: Object, required: true },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const hasStarted = props.leave.start_date <= todayDate()
const change = ref(hasStarted && props.leave.total_days > 1 ? 'return' : 'cancel')
const lastDay = ref('')
const reason = ref('')
const payrollNotice = ref('')
const payrollConfirmed = ref(false)
const isSaving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(['last_day', 'reason'])

const returnedDays = computed(() =>
  lastDay.value >= props.leave.start_date ? countDays(lastDay.value, props.leave.end_date) - 1 : 0,
)
const isReady = computed(
  () =>
    (change.value === 'return' ? !!lastDay.value : !!reason.value.trim()) &&
    (!payrollNotice.value || payrollConfirmed.value),
)

// التنبيه يخص الأيام المختارة، فيُعاد فحصه إذا تغيرت
watch([change, lastDay], () => {
  payrollNotice.value = ''
  payrollConfirmed.value = false
  clearErrors()
})

const save = async () => {
  if (isSaving.value || !isReady.value) return
  clearErrors()
  isSaving.value = true
  const confirmation = { confirm_payroll: payrollConfirmed.value }
  try {
    const { data } =
      change.value === 'return'
        ? await leaveService.returnEarly(props.leave.id, {
            last_day: lastDay.value,
            ...confirmation,
          })
        : await leaveService.cancel(props.leave.id, { reason: reason.value, ...confirmation })
    toast.success(data.message)
    emit('saved')
    emit('close')
  } catch (error) {
    const notice = error.response?.data?.errors?.confirm_payroll?.[0]
    if (notice) payrollNotice.value = notice
    else showErrors(error)
  } finally {
    isSaving.value = false
  }
}
</script>
