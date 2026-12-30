<!-- src/modules/hr/views/leaves/components/LeaveReviewDialog.vue -->
<!-- ما يحتاجه المعتمد قبل قراره، ثم الاعتماد أو الرفض -->
<template>
  <ReasonDialog
    v-if="isRejecting"
    title="رفض طلب الإجازة"
    :message="`يرى ${leave.employee_name} السبب في طلبه.`"
    :submit="(reason) => leaveService.reject(leave.id, reason)"
    @close="isRejecting = false"
    @saved="finish"
  />

  <AppDialog
    v-else
    :model-value="true"
    :title="`إجازة ${leave.employee_name}`"
    size="lg"
    :loading="isSaving"
    @update:model-value="$emit('close')"
  >
    <div class="space-y-4" dir="rtl">
      <div class="rounded-xl border border-surface-border bg-surface-card p-3.5 text-sm">
        <p class="text-base font-black text-text-primary">
          {{ leave.leave_type_name }}، {{ daysLabel(leave.total_days) }}
        </p>
        <p class="mt-1 text-text-secondary">
          من <bdi>{{ leave.start_date }}</bdi> إلى <bdi>{{ leave.end_date }}</bdi>
        </p>
        <p v-if="leave.reason" class="mt-1 text-text-secondary">السبب: {{ leave.reason }}</p>
      </div>

      <p v-if="!review && !generalError" class="py-6 text-center text-sm text-text-muted">
        جارٍ التحميل...
      </p>

      <template v-if="review">
        <ul
          v-if="review.problems.length"
          class="space-y-1 rounded-xl border border-danger/30 bg-danger/5 p-3.5 text-sm font-bold text-danger"
        >
          <li v-for="problem in review.problems" :key="problem">{{ problem }}</li>
        </ul>

        <dl class="space-y-2.5 text-sm">
          <div v-for="line in lines" :key="line.label" class="flex justify-between gap-4">
            <dt class="shrink-0 text-text-muted">{{ line.label }}</dt>
            <dd class="text-left font-bold text-text-primary">{{ line.value }}</dd>
          </div>
        </dl>

        <p v-if="review.absences.length" class="text-sm text-text-secondary">
          الاعتماد يحوّل الغياب المسجل في هذه الأيام إلى إجازة، ويلغي جزاءه التلقائي إن لم يُخصم.
        </p>

        <PayrollConfirm v-if="review.payroll" v-model="payrollConfirmed" :notice="review.payroll" />
      </template>

      <AppFieldError :message="generalError" />
    </div>

    <template v-if="review" #footer>
      <AppButton
        v-if="!review.is_own"
        variant="outline"
        :disabled="isSaving"
        @click="isRejecting = true"
      >
        رفض
      </AppButton>
      <AppButton
        :disabled="
          isSaving || review.problems.length > 0 || (!!review.payroll && !payrollConfirmed)
        "
        @click="approve"
      >
        {{ isSaving ? 'جارٍ الاعتماد...' : 'اعتماد' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import ReasonDialog from '@/components/ui/ReasonDialog.vue'
import PayrollConfirm from './PayrollConfirm.vue'
import leaveService from '@/modules/hr/services/leave.service'
import { useFormErrors } from '@/composables/useFormErrors'
import { daysLabel } from '../leaveDisplay'

const props = defineProps({
  leave: { type: Object, required: true },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const review = ref(null)
const payrollConfirmed = ref(false)
const isRejecting = ref(false)
const isSaving = ref(false)
const { generalError, clearErrors, showErrors } = useFormErrors()

onMounted(async () => {
  try {
    const { data } = await leaveService.review(props.leave.id)
    review.value = data.data
  } catch (error) {
    showErrors(error, 'تعذر تحميل بيانات الطلب.')
  }
})

const lines = computed(() => {
  const { balances, absences, attended, colleagues } = review.value
  return [
    !balances.length && { label: 'الأثر', value: 'بدون راتب: تُخصم أيامها من الراتب' },
    ...balances.map((item) => ({
      label: balances.length > 1 ? `رصيد ${item.year}` : 'الرصيد',
      value:
        item.after >= 0
          ? `${daysLabel(item.before)}، يتبقى ${daysLabel(item.after)}`
          : daysLabel(item.before),
    })),
    absences.length && { label: 'غياب مسجل في هذه الأيام', value: daysLabel(absences.length) },
    attended.length && { label: 'حضر في هذه الأيام', value: attended.join('، ') },
    {
      label: 'في إجازة من قسمه',
      value: colleagues.length
        ? [...new Set(colleagues.map((item) => item.name))].join('، ')
        : 'لا أحد',
    },
  ].filter(Boolean)
})

const finish = () => {
  emit('saved')
  emit('close')
}

const approve = async () => {
  if (isSaving.value) return
  clearErrors()
  isSaving.value = true
  try {
    const { data } = await leaveService.approve(props.leave.id, {
      confirm_payroll: payrollConfirmed.value,
    })
    toast.success(data.message)
    finish()
  } catch (error) {
    showErrors(error)
  } finally {
    isSaving.value = false
  }
}
</script>
