<!-- src/modules/hr/views/loans/components/LoansTable.vue -->
<template>
  <AppCard>
    <AppTable :headers="tableHeaders" :items="loans" :is-loading="loading">
      <!-- 1. الموظف وتاريخ الطلب -->
      <template #cell-employee="{ item }">
        <div class="flex flex-col items-start gap-0.5 py-1 text-right" dir="rtl">
          <span class="font-bold text-xs sm:text-sm text-text-primary">
            {{ item.employee_name }}
          </span>
          <span class="text-[11px] text-text-muted">
            تاريخ الطلب:
            <span class="font-mono font-semibold text-text-secondary">
              {{ item.requested_at?.split(' ')[0] || '---' }}
            </span>
          </span>
        </div>
      </template>

      <!-- 2. المبلغ والمبرر -->
      <template #cell-loan_info="{ item }">
        <div class="flex flex-col items-start gap-1 py-1 text-right" dir="rtl">
          <span class="font-mono font-black text-xs sm:text-sm text-primary">
            {{ formatCurrency(item.amount || 0) }}
          </span>
          <span class="text-xs text-text-secondary truncate max-w-[220px]" :title="item.reason">
            {{ item.reason || '---' }}
          </span>
        </div>
      </template>

      <!-- 3. خطة السداد وتقدم الأقساط -->
      <template #cell-installments="{ item }">
        <div class="flex flex-col items-start gap-1 py-1 text-right" dir="rtl">
          <span class="text-xs font-medium text-text-primary">
            <strong class="font-mono font-black">{{ item.installments_count }}</strong>
            أشهر (بواقع
            <strong class="font-mono font-bold text-success">
              {{ formatCurrency(item.estimated_installment || 0) }}
            </strong>
            شهرياً)
          </span>
          <div class="flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
            <span>
              يبدأ الخصم:
              <span class="font-mono font-semibold text-text-secondary">
                {{ item.deduction_start_date || '---' }}
              </span>
            </span>
            <span
              v-if="['paid_to_employee', 'completed'].includes(item.status) && item.deducted_installments_count !== null"
              class="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono font-bold text-[10px]"
            >
              مخصوم {{ item.deducted_installments_count }} / {{ item.installments_count }}
            </span>
          </div>
        </div>
      </template>

      <!-- 4. الحالة والمعتمد وسند الصرف -->
      <template #cell-status="{ item }">
        <div class="flex flex-col items-center justify-center gap-1" dir="rtl">
          <AppBadge :variant="getStatusVariant(item.status)" size="xs" pill>
            {{ getStatusLabel(item.status) }}
          </AppBadge>
          <span
            v-if="item.voucher_number"
            class="text-[10px] font-mono font-bold text-sky-600 dark:text-sky-400"
          >
            سند #{{ item.voucher_number }}
          </span>
          <span v-if="item.approved_by_name" class="text-[10px] text-text-muted text-center">
            بواسطة: {{ item.approved_by_name }}
          </span>
        </div>
      </template>

      <!-- 5. الإجراءات الكاملة لدورة السلفة -->
      <template #cell-actions="{ item }">
        <div class="flex flex-wrap items-center justify-end gap-1.5" @click.stop>
          <!-- حالة قيد الانتظار: اعتماد + رفض + تعديل + إلغاء -->
          <template v-if="item.status === 'pending'">
            <button
              v-if="canApproveLoans"
              type="button"
              @click="$emit('approve', item)"
              class="px-2 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              title="اعتماد السلفة وتوليد جدول الأقساط"
            >
              اعتماد
            </button>

            <button
              v-if="canApproveLoans"
              type="button"
              @click="$emit('reject', item)"
              class="px-2 py-1 text-[11px] font-bold rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20 transition-colors cursor-pointer"
              title="رفض طلب السلفة"
            >
              رفض
            </button>

            <button
              v-if="canManageLoans"
              type="button"
              @click="$emit('edit', item)"
              class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
              title="تعديل الطلب"
            >
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
            </button>

            <button
              v-if="canManageLoans"
              type="button"
              @click="$emit('delete', item)"
              class="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
              title="إلغاء الطلب"
            >
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </template>

          <!-- حالة معتمدة: صرف للموظف + عرض الأقساط -->
          <template v-else-if="item.status === 'approved'">
            <button
              v-if="canApproveLoans"
              type="button"
              @click="$emit('disburse', item)"
              class="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer"
              title="صرف مبلغ السلفة من الخزينة أو البنك وترحيل سند الصرف"
            >
              صرف للموظف
            </button>

            <button
              type="button"
              @click="$emit('view-installments', item)"
              class="px-2 py-1 text-[11px] font-bold rounded-lg bg-surface-ground text-text-secondary border border-surface-border hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
              title="عرض جدول الأقساط"
            >
              الأقساط
            </button>
          </template>

          <!-- حالة مصروفة أو مسددة بالكامل: عرض جدول الأقساط -->
          <template v-else-if="['paid_to_employee', 'completed'].includes(item.status)">
            <button
              type="button"
              @click="$emit('view-installments', item)"
              class="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-surface-ground text-text-primary border border-surface-border hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
              title="عرض جدول الأقساط وحالة الخصم"
            >
              جدول الأقساط
            </button>
          </template>

          <span v-else class="text-[11px] text-text-muted italic px-2">مرفوضة</span>
        </div>
      </template>
    </AppTable>

    <AppPagination :meta="pagination || {}" @page-change="$emit('page-change', $event)" />
  </AppCard>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import { formatCurrency } from '@/utils/formatters'

defineProps({
  loans: { type: Array, required: true },
  pagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
})

defineEmits(['page-change', 'edit', 'delete', 'approve', 'reject', 'disburse', 'view-installments'])

const authStore = useAuthStore()

const canApproveLoans = computed(
  () => authStore.can('hr.loans.approve') || authStore.can('hr.loans.manage'),
)

const canManageLoans = computed(
  () =>
    authStore.can('hr.loans.manage') ||
    authStore.can('hr.loans.request') ||
    authStore.can('loan.update'),
)

const tableHeaders = computed(() => [
  { key: 'employee', label: 'الموظف والتاريخ', class: 'min-w-[180px]' },
  { key: 'loan_info', label: 'المبلغ والمبرر', class: 'min-w-[160px]' },
  { key: 'installments', label: 'خطة السداد', class: 'min-w-[230px]' },
  { key: 'status', label: 'الحالة والسند', class: 'min-w-[160px] text-center' },
  { key: 'actions', label: 'إجراءات', class: 'text-left min-w-[170px]' },
])

const getStatusLabel = (status) => {
  const labels = {
    pending: 'قيد الانتظار',
    approved: 'معتمدة — بانتظار الصرف',
    paid_to_employee: 'تم الصرف — جاري الخصم',
    completed: 'مسددة بالكامل',
    rejected: 'مرفوضة',
  }
  return labels[status] || status
}

const getStatusVariant = (status) => {
  const map = {
    pending: 'warning',
    approved: 'info',
    paid_to_employee: 'primary',
    completed: 'success',
    rejected: 'danger',
  }
  return map[status] || 'secondary'
}
</script>
