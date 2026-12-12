<!-- src/modules/hr/views/loans/components/LoanInstallmentsModal.vue -->
<template>
  <Transition
    enter-active-class="transition ease-out duration-200"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition ease-in duration-150"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="modelValue"
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      @click.self="close"
    >
      <div
        class="bg-surface-section rounded-xl shadow-2xl p-6 w-full max-w-2xl border border-surface-border flex flex-col max-h-[88vh] text-right font-sans"
        dir="rtl"
        role="dialog"
      >
        <div class="flex justify-between items-center border-b border-surface-border pb-3 mb-4 shrink-0">
          <div>
            <h3 class="text-base font-bold text-text-primary">جدول أقساط السلفة</h3>
            <p class="text-xs text-text-muted mt-0.5">
              {{ details?.employee_name || loan?.employee_name }}
              <span v-if="details?.voucher_number" class="mr-2 font-mono text-primary font-bold">
                (سند صرف #{{ details.voucher_number }})
              </span>
            </p>
          </div>
          <button
            type="button"
            @click="close"
            class="text-text-muted hover:text-rose-500 p-1 rounded-full hover:bg-surface-border transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div v-if="isLoading" class="py-12 flex justify-center items-center">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>

        <div v-else-if="details" class="overflow-y-auto space-y-4 flex-1">
          <!-- بطاقات ملخص السلفة -->
          <div class="grid grid-cols-3 gap-3">
            <div class="p-3 rounded-lg bg-surface-ground border border-surface-border">
              <span class="block text-[11px] text-text-muted">إجمالي السلفة</span>
              <span class="font-mono font-black text-sm text-text-primary">
                {{ formatCurrency(details.amount || 0) }}
              </span>
            </div>
            <div class="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <span class="block text-[11px] text-emerald-700 dark:text-emerald-400">المخصوم فعلياً</span>
              <span class="font-mono font-black text-sm text-emerald-700 dark:text-emerald-400">
                {{ formatCurrency(details.paid_amount || 0) }}
              </span>
            </div>
            <div class="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <span class="block text-[11px] text-amber-700 dark:text-amber-400">المتبقي للسداد</span>
              <span class="font-mono font-black text-sm text-amber-700 dark:text-amber-400">
                {{ formatCurrency(details.remaining_amount ?? details.amount ?? 0) }}
              </span>
            </div>
          </div>

          <!-- جدول الأقساط -->
          <div class="overflow-x-auto rounded-lg border border-surface-border">
            <table class="w-full text-xs text-right">
              <thead class="bg-surface-ground text-text-muted border-b border-surface-border">
                <tr>
                  <th class="py-2.5 px-3 font-bold">#</th>
                  <th class="py-2.5 px-3 font-bold">شهر الاستحقاق</th>
                  <th class="py-2.5 px-3 font-bold">مبلغ القسط</th>
                  <th class="py-2.5 px-3 font-bold text-center">الحالة</th>
                  <th class="py-2.5 px-3 font-bold">مسير الرواتب</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-surface-border/70">
                <tr v-for="(inst, idx) in details.installments || []" :key="inst.id">
                  <td class="py-2.5 px-3 font-mono font-bold text-text-muted">{{ idx + 1 }}</td>
                  <td class="py-2.5 px-3 font-mono font-semibold text-text-primary" dir="ltr">
                    {{ inst.due_month }}
                  </td>
                  <td class="py-2.5 px-3 font-mono font-bold text-text-primary">
                    {{ formatCurrency(inst.amount) }}
                  </td>
                  <td class="py-2.5 px-3 text-center">
                    <span
                      class="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                      :class="installmentStatusClass(inst.status)"
                    >
                      {{ installmentStatusLabel(inst.status) }}
                    </span>
                  </td>
                  <td class="py-2.5 px-3 font-mono text-text-secondary">
                    {{ inst.payroll_batch_number || (inst.payroll_batch_id ? `#${inst.payroll_batch_id}` : '—') }}
                  </td>
                </tr>
                <tr v-if="!details.installments || details.installments.length === 0">
                  <td colspan="5" class="py-6 text-center text-text-muted italic">
                    لم يتم توليد أقساط بعد (تُولّد الأقساط تلقائياً عند اعتماد السلفة).
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="pt-4 mt-4 border-t border-surface-border flex justify-end shrink-0">
          <AppButton variant="secondary" size="sm" @click="close">إغلاق</AppButton>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useLoanStore } from '@/modules/hr/stores/loanStore'
import AppButton from '@/components/ui/AppButton.vue'
import { formatCurrency } from '@/utils/formatters'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  loan: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue'])

const loanStore = useLoanStore()
const isLoading = ref(false)
const details = ref(null)

watch(
  () => [props.modelValue, props.loan?.id],
  async ([isOpen, loanId]) => {
    if (isOpen && loanId) {
      isLoading.value = true
      try {
        details.value = await loanStore.fetchLoanById(loanId)
      } catch {
        details.value = props.loan
      } finally {
        isLoading.value = false
      }
    }
  },
  { immediate: true },
)

const installmentStatusLabel = (status) => {
  const map = {
    pending: 'معلق (بانتظار الخصم)',
    deducted: 'تم الخصم بالراتب',
    skipped: 'مؤجل',
  }
  return map[status] || status
}

const installmentStatusClass = (status) => {
  if (status === 'deducted') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
  }
  if (status === 'skipped') {
    return 'bg-slate-100 text-slate-600 border-slate-200'
  }
  return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'
}

const close = () => {
  emit('update:modelValue', false)
}
</script>
