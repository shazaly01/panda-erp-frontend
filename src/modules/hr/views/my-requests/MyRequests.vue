<!-- src/modules/hr/views/my-requests/MyRequests.vue -->
<!-- الموظف صاحب الحساب: رصيده، وطلب إجازة أو سلفة، وحالة طلباته -->
<template>
  <div class="space-y-4 max-w-3xl mx-auto pb-12 text-right font-sans" dir="rtl">
    <div class="flex items-center py-1.5 border-b border-surface-border/60">
      <h1 class="text-sm sm:text-base font-black text-text-primary flex items-center gap-2">
        <span class="inline-block w-1.5 h-3.5 bg-primary rounded-full"></span>
        <span>طلباتي</span>
      </h1>
    </div>

    <p v-if="loadError" class="text-sm font-bold text-danger">
      {{ loadError }}
      <button type="button" class="mr-2 text-primary underline" @click="load">
        إعادة المحاولة
      </button>
    </p>
    <p v-else-if="!mine" class="py-10 text-center text-sm text-text-muted">جارٍ التحميل...</p>

    <div
      v-else-if="!mine.employee_name"
      class="rounded-xl border border-surface-border bg-surface-section p-5 text-sm"
    >
      <p class="font-bold text-text-primary">حسابك غير مربوط بملف موظف</p>
      <p class="mt-1 text-text-secondary">
        اطلب من الموارد البشرية ربطه من ملفك الوظيفي، ثم افتح هذه الصفحة مرة أخرى.
      </p>
    </div>

    <template v-else>
      <AppSegmented v-if="tabs.length > 1" v-model="tab" :options="tabs" />

      <!-- الإجازات -->
      <section v-if="tab === 'leaves'" class="space-y-4">
        <p v-if="!mine.leave_types.length" class="text-sm text-text-secondary">
          لم تُضف أنواع الإجازات بعد. راجع الموارد البشرية.
        </p>
        <template v-else>
          <ul v-if="mine.balances.length" class="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <li
              v-for="balance in mine.balances"
              :key="balance.leave_type_id"
              class="rounded-xl border border-surface-border bg-surface-section p-4"
            >
              <span class="block text-xs text-text-muted">{{ balance.name }}</span>
              <strong class="mt-1 block text-lg text-text-primary">
                {{ daysLabel(balance.remaining) }}
              </strong>
              <span v-if="balance.pending" class="block text-xs text-text-muted">
                منها {{ daysLabel(balance.pending) }} قيد الانتظار
              </span>
            </li>
          </ul>
          <AppButton @click="openLeave(null)">طلب إجازة</AppButton>
        </template>

        <p v-if="!mine.leaves.length" class="text-sm text-text-muted">لا توجد إجازات سابقة.</p>
        <ul v-else class="space-y-3">
          <RequestCard
            v-for="leave in mine.leaves"
            :key="leave.id"
            :title="`${leave.leave_type_name}، ${daysLabel(leave.total_days)}`"
            :details="`من ${leave.start_date} إلى ${leave.end_date}`"
            :note="decisionText(leave)"
            :status="LEAVE_STATUSES[leave.status]"
            :is-pending="leave.status === 'pending'"
            @edit="openLeave(leave)"
            @withdraw="askWithdraw('leave', leave)"
          />
        </ul>
      </section>

      <!-- السلف -->
      <section v-else class="space-y-4">
        <AppButton @click="openLoan(null)">طلب سلفة</AppButton>
        <p v-if="!mine.loans.length" class="text-sm text-text-muted">لا توجد سلف سابقة.</p>
        <ul v-else class="space-y-3">
          <RequestCard
            v-for="loan in mine.loans"
            :key="loan.id"
            :title="formatCurrency(loan.amount)"
            :details="loanDetails(loan)"
            :status="LOAN_STATUSES[loan.status] || { label: loan.status, variant: 'neutral' }"
            :is-pending="loan.status === 'pending'"
            @edit="openLoan(loan)"
            @withdraw="askWithdraw('loan', loan)"
          />
        </ul>
      </section>
    </template>

    <LeaveRequestModal
      v-if="isLeaveOpen"
      is-self
      :request-to-edit="edited"
      :types="mine.leave_types"
      :own-balances="mine.balances"
      @close="isLeaveOpen = false"
      @saved="load"
    />
    <LoanModal
      v-if="isLoanOpen"
      v-model="isLoanOpen"
      is-self
      :loan-to-edit="edited"
      @saved="load"
    />
    <AppConfirmDialog
      v-model="isWithdrawOpen"
      title="إلغاء الطلب"
      message="هل تريد إلغاء هذا الطلب؟"
      @confirmed="withdraw"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import LeaveRequestModal from '../leaves/components/LeaveRequestModal.vue'
import LoanModal from '../loans/components/LoanModal.vue'
import RequestCard from './components/RequestCard.vue'
import leaveService from '@/modules/hr/services/leave.service'
import loanService from '@/modules/hr/services/loan.service'
import { errorMessage } from '@/composables/useFormErrors'
import { formatCurrency } from '@/utils/formatters'
import { LEAVE_STATUSES, daysLabel, decisionText } from '../leaves/leaveDisplay'

const LOAN_STATUSES = {
  pending: { label: 'قيد الانتظار', variant: 'warning' },
  approved: { label: 'معتمدة، تنتظر الصرف', variant: 'info' },
  paid_to_employee: { label: 'صُرفت', variant: 'success' },
  completed: { label: 'سُددت', variant: 'neutral' },
  rejected: { label: 'مرفوضة', variant: 'danger' },
}

const toast = useToast()
const mine = ref(null)
const loadError = ref('')
const tab = ref('')

const tabs = computed(() =>
  [
    mine.value?.can_request.leaves && { value: 'leaves', label: 'الإجازات' },
    mine.value?.can_request.loans && { value: 'loans', label: 'السلف' },
  ].filter(Boolean),
)

const load = async () => {
  loadError.value = ''
  try {
    const { data } = await leaveService.mine()
    mine.value = data.data
    tab.value ||= tabs.value[0].value
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل طلباتك.')
  }
}

onMounted(load)

const loanDetails = (loan) =>
  loan.paid_amount > 0 && loan.remaining_amount > 0
    ? `سددت ${formatCurrency(loan.paid_amount)}، والباقي ${formatCurrency(loan.remaining_amount)}`
    : `${loan.installments_count} قسط، ${formatCurrency(loan.estimated_installment)} في الشهر من ${loan.deduction_start_date}`

const edited = ref(null)
const isLeaveOpen = ref(false)
const isLoanOpen = ref(false)

const openLeave = (leave) => {
  edited.value = leave
  isLeaveOpen.value = true
}

const openLoan = (loan) => {
  edited.value = loan
  isLoanOpen.value = true
}

const isWithdrawOpen = ref(false)
let toWithdraw = null

const askWithdraw = (kind, request) => {
  toWithdraw = { service: kind === 'leave' ? leaveService : loanService, id: request.id }
  isWithdrawOpen.value = true
}

const withdraw = async () => {
  try {
    const { data } = await toWithdraw.service.delete(toWithdraw.id)
    toast.success(data.message)
  } catch (error) {
    toast.error(errorMessage(error))
  }
  await load()
}
</script>
