<!-- src/modules/hr/views/employee-actions/components/EmployeeActionDetails.vue -->
<!-- قرار واحد: ما يغيّره، ومن سجله واعتمده، وما يمكن فعله به الآن -->
<template>
  <ReasonDialog
    v-if="closing"
    :title="closing.title"
    :message="closing.message"
    :submit="closing.submit"
    @close="closing = null"
    @saved="finish"
  />

  <AppDialog
    v-else
    :model-value="true"
    :title="`${action.type_label}: ${action.employee.name}`"
    size="lg"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <div class="space-y-4" dir="rtl">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm text-text-muted">
          قرار رقم <strong class="text-text-primary" dir="ltr">{{ action.number }}</strong>
        </span>
        <AppBadge :variant="statusVariant(action)">{{ statusLabel(action) }}</AppBadge>
      </div>

      <p
        v-if="action.execution_error"
        class="rounded-xl border border-danger/30 bg-danger/5 p-3.5 text-sm font-bold text-danger"
      >
        {{ action.execution_error }}
      </p>

      <div
        v-if="action.changes.length"
        class="rounded-xl border border-surface-border bg-surface-card p-3.5"
      >
        <ChangesList :changes="action.changes" />
      </div>

      <dl class="space-y-2 text-sm">
        <div v-for="line in lines" :key="line.label" class="flex justify-between gap-4">
          <dt class="shrink-0 text-text-muted">{{ line.label }}</dt>
          <dd class="text-left font-bold text-text-primary">{{ line.value }}</dd>
        </div>
      </dl>

      <AppFieldError :message="actionError" />
    </div>

    <template #footer>
      <AppButton variant="outline" :disabled="saving" @click="print">طباعة</AppButton>
      <AppButton v-if="action.can.approve" variant="outline" :disabled="saving" @click="reject">
        رفض
      </AppButton>
      <AppButton v-if="action.can.cancel" variant="outline" :disabled="saving" @click="cancel">
        إلغاء القرار
      </AppButton>
      <AppButton v-if="action.can.approve" :disabled="saving" @click="run(service.approve)">
        {{ saving ? 'جارٍ الاعتماد...' : 'اعتماد' }}
      </AppButton>
      <AppButton v-if="action.can.execute" :disabled="saving" @click="run(service.execute)">
        {{ saving ? 'جارٍ التنفيذ...' : 'نفّذ الآن' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import ReasonDialog from '@/components/ui/ReasonDialog.vue'
import ChangesList from './ChangesList.vue'
import { errorMessage } from '@/composables/useFormErrors'
import service from '@/modules/hr/services/employeeAction.service'
import { formatCurrency } from '@/utils/formatters'
import { dateLabel, statusLabel, statusVariant } from '../employeeActionConstants'

const props = defineProps({
  action: { type: Object, required: true },
})

const emit = defineEmits(['close', 'saved'])

const router = useRouter()
const toast = useToast()
const saving = ref(false)
const actionError = ref('')
const closing = ref(null) // { title, message, submit } عند الرفض أو الإلغاء

const byWhom = (name, date) => [name, date].filter(Boolean).join(' · ')

const lines = computed(() => {
  const { action } = props
  return [
    { label: dateLabel(action.type), value: action.effective_date },
    { label: 'سبب إنهاء الخدمة', value: action.exit_reason_label },
    {
      label: 'مكافأة نهاية الخدمة',
      value: Number(action.gratuity_amount) ? formatCurrency(action.gratuity_amount) : null,
    },
    { label: 'باقي السلف', value: action.deducts_loans ? 'يُخصم كله من آخر راتب' : null },
    { label: 'المدير الجديد لمن يتبعونه', value: action.team_manager_name },
    {
      label: 'الإشراف على الأقسام',
      value: action.ends_supervision && action.type !== 'termination' ? 'ينتهي' : null,
    },
    {
      label: 'حساب الدخول',
      value: action.switches_account
        ? action.type === 'termination'
          ? 'يُوقف بعد آخر يوم عمل'
          : 'يُفعّل'
        : null,
    },
    { label: 'ملاحظات', value: action.reason },
    { label: 'سجله', value: byWhom(action.created_by_name, action.created_at) },
    { label: 'اعتمده', value: byWhom(action.approved_by_name, action.approved_at) },
    { label: 'نُفذ في', value: action.executed_at },
    {
      label: action.status === 'rejected' ? 'رفضه' : 'ألغاه',
      value: byWhom(action.closed_by_name, action.closed_at),
    },
    {
      label: action.status === 'rejected' ? 'سبب الرفض' : 'سبب الإلغاء',
      value: action.close_reason,
    },
  ].filter((line) => line.value)
})

const finish = () => {
  emit('saved')
  emit('close')
}

const run = async (request) => {
  if (saving.value) return
  saving.value = true
  actionError.value = ''
  try {
    const { data } = await request(props.action.id)
    if (data.data.execution_error) toast.warning(data.message)
    else toast.success(data.message)
    finish()
  } catch (error) {
    actionError.value = errorMessage(error)
  } finally {
    saving.value = false
  }
}

const reject = () => {
  closing.value = {
    title: 'رفض القرار',
    message: `لن يتغير شيء في ملف ${props.action.employee.name}.`,
    submit: (reason) => service.reject(props.action.id, reason),
  }
}

const cancel = () => {
  closing.value = {
    title: 'إلغاء القرار',
    message:
      props.action.status === 'executed'
        ? `سيعود ${props.action.employee.name} إلى وضعه قبل هذا القرار.`
        : `لن يُنفذ القرار، ويبقى ${props.action.employee.name} على وضعه الحالي.`,
    submit: (reason) => service.cancel(props.action.id, reason),
  }
}

const print = () => {
  const { href } = router.resolve({
    name: 'hr.employee-actions.print',
    params: { id: props.action.id },
  })
  window.open(href, '_blank')
}
</script>
