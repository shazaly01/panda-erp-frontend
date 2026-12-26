<!-- src/modules/shareholding/views/requests/components/RequestDialog.vue -->
<!-- الطلب وما يلزم لاتخاذ القرار فيه -->
<template>
  <AppDialog
    :model-value="true"
    :title="request ? `${request.type_label} — ${request.member_name}` : 'الطلب'"
    size="lg"
    @update:model-value="$emit('close')"
  >
    <p v-if="!request" class="py-10 text-center text-text-muted">
      {{ loadError || 'جارٍ التحميل...' }}
    </p>

    <div v-else class="space-y-4" dir="rtl">
      <div class="flex flex-wrap items-center gap-2 text-sm text-text-muted">
        <AppBadge size="md" :variant="REQUEST_STATUS_VARIANTS[request.status]">
          {{ request.status_label }}
        </AppBadge>
        <AppBadge v-if="request.is_overdue" size="md" variant="danger">تأخر القرار</AppBadge>
        <span>{{ request.number }} · {{ formatDate(request.request_date) }}</span>
      </div>

      <dl class="divide-y divide-surface-border rounded-lg border border-surface-border px-4">
        <div
          v-for="row in details"
          :key="row.label"
          class="flex justify-between gap-4 py-2.5 text-sm"
        >
          <dt class="text-text-muted">{{ row.label }}</dt>
          <dd class="font-bold text-text-primary">{{ row.value }}</dd>
        </div>
      </dl>

      <DecisionForm
        v-if="decision"
        :request="request"
        :action="decision"
        :paid-capital="summary.paid_capital"
        @close="decision = null"
        @done="onDecided"
      />
    </div>

    <template v-if="request && !decision && hasActions" #footer>
      <AppButton v-if="isPending && can('cancel')" variant="secondary" @click="isCancelling = true">
        سحب الطلب
      </AppButton>
      <template v-if="isPending && can('decide')">
        <AppButton variant="outline" @click="decision = 'reject'">رفض</AppButton>
        <AppButton @click="decision = 'approve'">موافقة</AppButton>
      </template>
      <AppButton v-if="canSettle" @click="decision = 'settle'">تسوية أسهمه</AppButton>
      <AppButton v-if="canPay" @click="isPaying = true">صرف المستحق له</AppButton>
    </template>
  </AppDialog>

  <AppConfirmDialog
    v-model="isCancelling"
    title="سحب الطلب"
    message="سيُلغى الطلب كأنه لم يُقدَّم."
    @confirmed="cancelRequest"
  />
  <PaymentDialog
    v-if="isPaying"
    title="رد قيمة الأسهم"
    :party="request.member_name"
    :due="summary.redemption_due"
    direction="payment"
    :submit="(payload) => service.payRequest(request.id, payload)"
    @close="isPaying = false"
    @saved="refresh"
  />
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import PaymentDialog from '@/modules/accounting/components/payments/PaymentDialog.vue'
import DecisionForm from './DecisionForm.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { REQUEST_STATUS_VARIANTS, sharesText } from '@/modules/shareholding/shares'
import { formatCurrency, formatDate } from '@/utils/formatters'
import service from '@/modules/shareholding/services/shareholding.service'

const props = defineProps({
  requestId: { type: Number, required: true },
})

const emit = defineEmits(['close', 'changed'])

const authStore = useAuthStore()
const toast = useToast()
const can = (action) => authStore.can(`shareholding.requests.${action}`)

const request = ref(null)
const summary = ref(null)
const loadError = ref('')
const decision = ref(null) // approve | reject | settle
const isCancelling = ref(false)
const isPaying = ref(false)

const load = async () => {
  try {
    const { data } = await service.request(props.requestId)
    summary.value = data.member_summary
    request.value = data.data
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل الطلب.')
  }
}
onMounted(load)

const refresh = () => {
  emit('changed')
  return load()
}

const isPending = computed(() => request.value.status === 'pending')
const canSettle = computed(
  () => request.value.type === 'expulsion' && request.value.status === 'approved' && can('decide'),
)
const canPay = computed(
  () =>
    ['approved', 'settled'].includes(request.value.status) &&
    request.value.type !== 'transfer' &&
    summary.value.redemption_due > 0 &&
    can('pay'),
)
const hasActions = computed(
  () => (isPending.value && (can('cancel') || can('decide'))) || canSettle.value || canPay.value,
)

const details = computed(() => {
  const r = request.value
  const s = summary.value
  const rows = []

  if (r.type === 'transfer') {
    rows.push({ label: 'يتنازل عن', value: sharesText(r.shares_count) })
    rows.push({ label: 'لصالح', value: r.to_member_name })
  }
  if (isPending.value || canSettle.value) {
    rows.push({ label: 'أسهمه المكتملة', value: String(s.shares) })
    rows.push({ label: 'دفع في الأسهم', value: formatCurrency(s.paid_capital) })
    if (s.debts > 0) rows.push({ label: 'ديون عليه', value: formatCurrency(s.debts) })
  }
  if (isPending.value && r.decision_due_date) {
    rows.push({ label: 'آخر موعد للقرار', value: formatDate(r.decision_due_date) })
  }
  if (r.decision_ref) {
    rows.push({ label: 'القرار', value: `${r.decision_ref} · ${formatDate(r.decision_date)}` })
  }
  if (r.settlement_amount !== null) {
    rows.push({ label: 'يُرد له', value: formatCurrency(r.settlement_amount) })
    rows.push({ label: 'الباقي لم يُصرف', value: formatCurrency(s.redemption_due) })
    rows.push({ label: 'آخر موعد للصرف', value: formatDate(r.settlement_due_date) })
  }
  if (r.reason) rows.push({ label: 'السبب', value: r.reason })
  if (r.decision_notes) rows.push({ label: 'ملاحظات القرار', value: r.decision_notes })
  return rows
})

const onDecided = async (message) => {
  decision.value = null
  toast.success(message)
  await refresh()
}

const cancelRequest = async () => {
  try {
    const { data } = await service.decideRequest(request.value.id, 'cancel')
    toast.success(data.message)
    await refresh()
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
