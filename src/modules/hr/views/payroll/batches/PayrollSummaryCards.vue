<!--src/modules/hr/views/payroll/batches/PayrollSummaryCards.vue-->
<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
    <!-- 1. إجمالي صافي الاستحقاق (100%) + التراكمي السابق إن وجد -->
    <div
      class="bg-surface-section border border-surface-border rounded-xl p-4 shadow-sm flex flex-col justify-between"
    >
      <div class="flex justify-between items-center mb-1.5">
        <span class="text-xs font-bold text-text-muted">إجمالي صافي الشهر (100%)</span>
        <span class="p-1.5 bg-emerald-500/10 text-emerald-600 rounded-lg">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </span>
      </div>
      <div class="space-y-1">
        <span
          v-if="payrollStore.isSummaryLoading"
          class="animate-pulse inline-block h-7 w-28 bg-surface-border rounded"
        ></span>
        <template v-else>
          <span class="text-xl font-bold font-mono text-text-primary block">
            {{ formatCurrency(payrollStore.batchSummary.total_net) }}
          </span>
          <div
            v-if="payrollStore.hasPreviousArrears"
            class="pt-1.5 mt-1 border-t border-surface-border/70 space-y-0.5 text-[11px]"
          >
            <div class="flex justify-between text-blue-600 dark:text-blue-400 font-medium">
              <span>تراكمي سابق:</span>
              <span class="font-mono font-bold">{{
                formatCurrency(payrollStore.batchSummary.total_previous_unpaid)
              }}</span>
            </div>
            <div class="flex justify-between text-text-secondary font-bold">
              <span>الشامل (الحالي + التراكمي):</span>
              <span class="font-mono">{{ formatCurrency(payrollStore.totalDueWithArrears) }}</span>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- 2. المبلغ المستلم للصرف (يدعم التغطية الجزئية أو الفائض لسداد التراكمي) -->
    <div
      class="bg-surface-section border border-primary/30 rounded-xl p-4 shadow-sm flex flex-col justify-between"
    >
      <div class="flex justify-between items-center gap-1.5 mb-1.5">
        <label for="disbursed-amount-input" class="text-xs font-bold text-text-primary">
          المبلغ المستلم للصرف
        </label>
        <div class="flex items-center gap-1.5 flex-wrap justify-end">
          <span
            class="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full"
            :class="percentageBadgeClass"
          >
            {{ payrollStore.disbursementPercentage }}%
          </span>
          <button
            v-if="payrollStore.hasCustomDisbursedAmount && !isDisabled"
            type="button"
            @click="payrollStore.resetDisbursedToFull()"
            class="text-[10px] text-primary hover:underline font-bold cursor-pointer"
            title="ضبط المبلغ ليغطي 100% من راتب الشهر الحالي"
          >
            الشهر
          </button>
          <button
            v-if="payrollStore.hasPreviousArrears && !isDisabled"
            type="button"
            @click="payrollStore.setDisbursedToTotalWithArrears()"
            class="text-[10px] text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
            title="ضبط المبلغ لتغطية الشهر الحالي + كامل التراكمي السابق"
          >
            الشامل
          </button>
        </div>
      </div>

      <div class="space-y-1.5">
        <AppCurrencyInput
          id="disbursed-amount-input"
          :model-value="payrollStore.disbursedAmount"
          @update:model-value="payrollStore.setDisbursedAmount"
          :disabled="isDisabled"
          symbol=""
          placeholder="0"
          input-class="!py-1.5 !text-base !text-emerald-600 dark:!text-emerald-400 !bg-surface-ground !rounded-lg"
        />

        <!-- شارة الفائض المسدد من التراكمي -->
        <div
          v-if="surplusForArrears > 0"
          class="flex justify-between items-center text-[11px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-2 py-1 rounded-md"
        >
          <span>يغطي الشهر + سداد تراكمي:</span>
          <span class="font-mono">+{{ formatCurrency(surplusForArrears) }}</span>
        </div>

        <!-- اختيار سياسة التوزيع عند وجود عجز وتراكمي سابق معاً -->
        <div
          v-else-if="showDeficitModeToggle"
          class="flex items-center gap-1 bg-surface-ground p-0.5 rounded-lg border border-surface-border text-[10px]"
        >
          <button
            type="button"
            @click="payrollStore.setDisbursementMode('current_first')"
            :disabled="isDisabled"
            class="flex-1 py-1 px-1.5 rounded font-bold transition-colors cursor-pointer"
            :class="
              payrollStore.disbursementMode === 'current_first'
                ? 'bg-primary text-white shadow-2xs'
                : 'text-text-muted hover:text-text-primary'
            "
          >
            نسبة من الشهر
          </button>
          <button
            type="button"
            @click="payrollStore.setDisbursementMode('cumulative_proportional')"
            :disabled="isDisabled"
            class="flex-1 py-1 px-1.5 rounded font-bold transition-colors cursor-pointer"
            :class="
              payrollStore.disbursementMode === 'cumulative_proportional'
                ? 'bg-primary text-white shadow-2xs'
                : 'text-text-muted hover:text-text-primary'
            "
          >
            حسب التراكمي
          </button>
        </div>

        <div
          v-if="closingRemainingTotal > 0"
          class="flex justify-between items-center text-[11px] text-amber-600 dark:text-amber-400 font-medium"
        >
          <span>{{
            payrollStore.hasPreviousArrears ? 'التراكمي المتبقي الجديد:' : 'المتبقي (مديونية للموظفين):'
          }}</span>
          <span class="font-mono font-bold">{{ formatCurrency(closingRemainingTotal) }}</span>
        </div>
      </div>
    </div>

    <!-- 3. الاستحقاقات والـ Net الأول والاستقطاعات -->
    <div
      class="bg-surface-section border border-surface-border rounded-xl p-4 shadow-sm flex flex-col justify-between"
    >
      <div class="flex justify-between items-center text-xs mb-1.5">
        <span class="text-text-muted font-medium">إجمالي الاستحقاقات</span>
        <span class="font-mono font-bold text-sm text-text-primary">
          <span
            v-if="payrollStore.isSummaryLoading"
            class="animate-pulse inline-block h-4 w-20 bg-surface-border rounded"
          ></span>
          <template v-else>{{
            formatCurrency(payrollStore.batchSummary.total_allowances)
          }}</template>
        </span>
      </div>

      <div
        v-if="hasPostNetDeductions"
        class="py-1.5 border-t border-surface-border/70 flex justify-between items-center text-[11px]"
      >
        <span class="text-text-muted font-medium">الـ Net (قبل خصومات ما بعد الصافي)</span>
        <span class="font-mono font-bold text-blue-600 dark:text-blue-400">
          {{ formatCurrency(payrollStore.batchSummary.total_net_before_post_deductions) }}
        </span>
      </div>

      <div class="pt-1.5 border-t border-surface-border flex justify-between items-center text-xs">
        <span class="text-text-muted font-medium">
          {{ hasPostNetDeductions ? 'إجمالي كل الاستقطاعات' : 'إجمالي الاستقطاعات' }}
        </span>
        <span class="font-mono font-bold text-sm text-rose-600 dark:text-rose-400">
          <span
            v-if="payrollStore.isSummaryLoading"
            class="animate-pulse inline-block h-4 w-20 bg-surface-border rounded"
          ></span>
          <template v-else>{{
            formatCurrency(payrollStore.batchSummary.total_deductions)
          }}</template>
        </span>
      </div>
    </div>

    <!-- 4. الموظفون المحددون وتقسيم البنك مقابل الكاش -->
    <div
      class="bg-surface-section border border-surface-border rounded-xl p-4 shadow-sm flex flex-col justify-between"
    >
      <div class="flex justify-between items-center mb-1.5">
        <span class="text-xs font-bold text-text-muted">الموظفين المحددين</span>
        <span class="p-1.5 bg-primary/10 text-primary rounded-lg">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
        </span>
      </div>
      <div class="space-y-1.5">
        <div class="flex items-baseline gap-2">
          <span
            v-if="payrollStore.isSummaryLoading"
            class="animate-pulse inline-block h-7 w-12 bg-surface-border rounded"
          ></span>
          <template v-else>
            <span class="text-xl font-bold font-mono text-text-primary">
              {{ payrollStore.batchSummary.employee_count }}
            </span>
            <span class="text-xs text-text-muted">موظف</span>
          </template>
        </div>

        <div
          v-if="!payrollStore.isSummaryLoading && payrollStore.batchSummary.employee_count > 0"
          class="flex items-center gap-2 pt-1.5 border-t border-surface-border/70 text-[11px]"
        >
          <span
            class="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300 font-bold"
          >
            بنك: {{ paymentMethodCounts.bank }}
          </span>
          <span
            class="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300 font-bold"
          >
            كاش: {{ paymentMethodCounts.cash }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { usePayrollStore } from '@/modules/hr/stores/payrollStore'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'

const payrollStore = usePayrollStore()

const isDisabled = computed(() => {
  return payrollStore.isCurrentBatchLocked || payrollStore.isSummaryLoading
})

const hasPostNetDeductions = computed(() => {
  return Number(payrollStore.batchSummary.total_post_net_deductions || 0) > 0
})

const surplusForArrears = computed(() => {
  const net = Number(payrollStore.batchSummary.total_net || 0)
  const disbursed = Number(payrollStore.disbursedAmount || 0)
  if (!payrollStore.hasPreviousArrears || disbursed <= net) return 0
  return Math.round((disbursed - net + Number.EPSILON) * 100) / 100
})

const showDeficitModeToggle = computed(() => {
  const net = Number(payrollStore.batchSummary.total_net || 0)
  const disbursed = Number(payrollStore.disbursedAmount || 0)
  return payrollStore.hasPreviousArrears && disbursed > 0 && disbursed < net
})

const closingRemainingTotal = computed(() => {
  const totalDue = Number(payrollStore.totalDueWithArrears || 0)
  const disbursed = Number(payrollStore.disbursedAmount || 0)
  return Math.max(0, Math.round((totalDue - disbursed + Number.EPSILON) * 100) / 100)
})

const percentageBadgeClass = computed(() => {
  const pct = Number(payrollStore.disbursementPercentage || 0)
  if (pct > 100) {
    return 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
  }
  if (pct < 100) {
    return 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
  }
  return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
})

const paymentMethodCounts = computed(() => {
  const items = Object.values(payrollStore.batchSummary.items || {})
  let bank = 0
  let cash = 0
  for (const item of items) {
    if (item.payment_method === 'cash') cash++
    else bank++
  }
  return { bank, cash }
})

const formatCurrency = (value) => {
  return Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}
</script>
