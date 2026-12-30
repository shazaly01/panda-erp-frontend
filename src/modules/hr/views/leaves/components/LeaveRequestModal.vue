<!-- src/modules/hr/views/leaves/components/LeaveRequestModal.vue -->
<!-- طلب إجازة: من الإدارة لأي موظف، أو من «طلباتي» لصاحب الحساب -->
<template>
  <AppDialog
    :model-value="true"
    :title="requestToEdit ? 'تعديل طلب الإجازة' : 'طلب إجازة'"
    size="lg"
    :loading="isSaving"
    @update:model-value="$emit('close')"
  >
    <form id="leave-request-form" @submit.prevent="submit">
      <LeaveRequestForm
        v-model="form"
        :types="types"
        :balances="balances"
        :own-pending="requestToEdit"
        :errors="errors"
        :is-edit-mode="!!requestToEdit"
        :is-self="isSelf"
      />
      <AppFieldError :message="generalError" />
    </form>

    <template #footer>
      <AppButton variant="secondary" size="sm" :disabled="isSaving" @click="$emit('close')">
        رجوع
      </AppButton>
      <AppButton type="submit" form="leave-request-form" size="sm" :disabled="isSaving">
        {{ isSaving ? 'جارٍ الحفظ...' : requestToEdit ? 'حفظ التعديل' : 'إرسال الطلب' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import LeaveRequestForm from './LeaveRequestForm.vue'
import leaveService from '@/modules/hr/services/leave.service'
import { useFormErrors } from '@/composables/useFormErrors'
import { todayDate } from '../leaveDisplay'

const props = defineProps({
  requestToEdit: { type: Object, default: null },
  types: { type: Array, required: true },
  // من «طلباتي»: رصيد صاحب الحساب معروف. وفي الإدارة يُجلب رصيد الموظف عند اختياره
  isSelf: { type: Boolean, default: false },
  ownBalances: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const isSaving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'employee_id',
  'leave_type_id',
  'start_date',
  'end_date',
  'reason',
])

const edited = props.requestToEdit
const form = ref({
  employee_id: edited?.employee_id ?? null,
  leave_type_id: edited?.leave_type_id ?? (props.types.length === 1 ? props.types[0].id : null),
  start_date: edited?.start_date ?? todayDate(),
  end_date: edited?.end_date ?? todayDate(),
  reason: edited?.reason ?? '',
})

const balances = ref(props.ownBalances)
let latestBalance = 0

watch(
  () => [form.value.employee_id, form.value.start_date?.slice(0, 4)],
  async ([employeeId, year]) => {
    if (props.isSelf) return
    const current = ++latestBalance
    balances.value = []
    if (!employeeId || !/^20\d\d$/.test(year || '')) return
    try {
      const { data } = await leaveService.balances({ employee_id: employeeId, year })
      if (current === latestBalance) balances.value = data.data[0]?.balances ?? []
    } catch {
      // الرصيد هنا للاطلاع فقط، والخادم يتحقق منه عند الحفظ
    }
  },
  { immediate: true },
)

const submit = async () => {
  if (isSaving.value) return
  clearErrors()
  if (!props.isSelf && !form.value.employee_id) {
    errors.value = { employee_id: 'اختر الموظف.' }
    return
  }
  if (!form.value.leave_type_id) {
    errors.value = { leave_type_id: 'اختر نوع الإجازة.' }
    return
  }
  if (form.value.end_date < form.value.start_date) {
    errors.value = { end_date: 'تاريخ النهاية قبل البداية.' }
    return
  }

  const { employee_id, ...payload } = form.value
  isSaving.value = true
  try {
    if (edited) await leaveService.update(edited.id, payload)
    else await leaveService.create(props.isSelf ? payload : { employee_id, ...payload })
    toast.success(edited ? 'تم تعديل الطلب.' : 'تم إرسال طلب الإجازة.')
    emit('saved')
    emit('close')
  } catch (error) {
    showErrors(error)
  } finally {
    isSaving.value = false
  }
}
</script>
