<!-- src/modules/sales/views/shifts/components/PosShiftsTable.vue -->
<template>
  <AppCard>
    <AppTable
      :headers="tableHeaders"
      :items="shifts"
      :is-loading="loading"
      :row-clickable="true"
      @row-click="$emit('view-summary', $event)"
    >
      <!-- 1. رقم الوردية وأوقات الفتح والإغلاق -->
      <template #cell-shift_info="{ item }">
        <div class="flex flex-col items-start gap-1 text-right py-0.5" dir="rtl">
          <AppBadge variant="primary" size="sm">
            {{ item.shift_number || `#${item.id}` }}
          </AppBadge>
          <div class="text-[11px] font-mono text-text-secondary">
            فتح: {{ formatDateTime(item.opened_at) }}
          </div>
          <div v-if="item.closed_at" class="text-[10px] font-mono text-text-muted">
            إغلاق: {{ formatDateTime(item.closed_at) }}
          </div>
        </div>
      </template>

      <!-- 2. نقطة البيع والمستودع -->
      <template #cell-terminal_warehouse="{ item }">
        <div class="flex flex-col gap-0.5 text-right" dir="rtl">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="font-extrabold text-xs text-text-primary">
              {{ item.terminal?.name || 'نقطة بيع غير محددة' }}
            </span>
            <span
              v-if="item.terminal?.code"
              class="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-surface-ground border border-surface-border text-text-secondary"
              dir="ltr"
            >
              {{ item.terminal.code }}
            </span>
          </div>
          <span class="text-[11px] text-text-muted">
            المستودع: {{ item.warehouse?.name || '---' }}
          </span>
        </div>
      </template>

      <!-- 3. الكاشير ومن أغلقها -->
      <template #cell-users="{ item }">
        <div class="flex flex-col gap-0.5 text-right" dir="rtl">
          <span class="text-xs font-bold text-text-primary">
            {{ item.user?.name || '---' }}
          </span>
          <span
            v-if="item.status === 'closed' && item.closed_by?.name"
            class="text-[10px] text-text-muted"
          >
            أغلقها: {{ item.closed_by.name }}
          </span>
        </div>
      </template>

      <!-- 4. حالة الوردية -->
      <template #cell-status="{ item }">
        <div class="flex justify-center">
          <AppBadge
            :variant="item.status === 'open' ? 'success' : 'neutral'"
            size="xs"
            :dot="item.status === 'open'"
            pill
          >
            {{ item.status === 'open' ? 'مفتوحة الآن' : 'مغلقة' }}
          </AppBadge>
        </div>
      </template>

      <!-- 5. العهدة والمبيعات والمرتجعات -->
      <template #cell-sales_summary="{ item }">
        <div class="flex flex-col min-w-[145px] text-right gap-0.5" dir="rtl">
          <div class="flex justify-between text-[11px] text-text-secondary">
            <span>العهدة:</span>
            <span class="font-mono font-bold text-text-primary">
              {{ formatCurrency(item.opening_cash || 0) }}
            </span>
          </div>
          <div
            v-if="item.status === 'closed'"
            class="flex justify-between text-[11px] text-emerald-600 dark:text-emerald-400"
          >
            <span>المبيعات:</span>
            <span class="font-mono font-black">
              {{ formatCurrency(item.total_sales || 0) }}
            </span>
          </div>
          <div
            v-if="item.status === 'closed' && Number(item.total_returns) > 0"
            class="flex justify-between text-[10px] text-rose-600 dark:text-rose-400"
          >
            <span>المرتجعات:</span>
            <span class="font-mono font-bold">
              {{ formatCurrency(item.total_returns || 0) }}
            </span>
          </div>
          <span v-if="item.status === 'open'" class="text-[10px] text-text-muted italic">
            تُحتسب لحظياً في المعاينة
          </span>
        </div>
      </template>

      <!-- 6. صافي النقدي والشبكة/التحويل -->
      <template #cell-cash_card="{ item }">
        <div
          v-if="item.status === 'closed'"
          class="flex flex-col min-w-[135px] text-right gap-0.5"
          dir="rtl"
        >
          <div class="flex justify-between text-[11px] text-text-secondary">
            <span>نقدي:</span>
            <span class="font-mono font-bold text-text-primary">
              {{ formatCurrency(item.total_cash || 0) }}
            </span>
          </div>
          <div class="flex justify-between text-[11px] text-blue-600 dark:text-blue-400">
            <span>شبكة/بنك:</span>
            <span class="font-mono font-bold">
              {{ formatCurrency(item.total_card || 0) }}
            </span>
          </div>
        </div>
        <div v-else class="text-center text-[11px] text-text-muted font-medium">قيد العمل</div>
      </template>

      <!-- 7. الفارق النقدي والمطابقة -->
      <template #cell-difference="{ item }">
        <div v-if="item.status === 'closed'" class="flex flex-col items-center gap-1" dir="rtl">
          <AppBadge :variant="getDifferenceVariant(item.difference)" size="xs" pill>
            <span class="font-mono font-black" dir="ltr">
              {{ formatDifferenceBadge(item.difference) }}
            </span>
          </AppBadge>
          <div class="text-[10px] font-mono text-text-muted whitespace-nowrap">
            فعلي: {{ formatCurrency(item.actual_cash ?? 0) }}
          </div>
        </div>
        <div v-else class="flex justify-center">
          <AppBadge variant="warning" size="xs" pill> بانتظار الإقفال </AppBadge>
        </div>
      </template>

      <!-- 8. الإجراءات -->
      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end gap-1.5" @click.stop>
          <!-- معاينة تقرير الوردية (Z-Report / X-Report) -->
          <button
            v-if="authStore.can('sales.shifts.view')"
            type="button"
            class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
            :title="
              item.status === 'open'
                ? 'معاينة الملخص الحي للوردية (X-Report)'
                : 'معاينة وطباعة تقرير إقفال الوردية (Z-Report)'
            "
            @click="$emit('view-summary', item)"
          >
            <DocumentTextIcon class="w-4 h-4" />
          </button>

          <!-- إقفال الوردية المفتوحة -->
          <button
            v-if="item.status === 'open' && authStore.can('sales.shifts.close')"
            type="button"
            class="px-2.5 py-1 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500 hover:text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer"
            title="مطابقة وإقفال هذه الوردية"
            @click="$emit('close-shift', item)"
          >
            <LockClosedIcon class="w-3.5 h-3.5" />
            <span>إقفال</span>
          </button>
        </div>
      </template>
    </AppTable>

    <AppPagination :meta="pagination || {}" @page-change="$emit('page-change', $event)" />
  </AppCard>
</template>

<script setup>
import { computed } from 'vue'
import { DocumentTextIcon, LockClosedIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import { formatCurrency } from '@/utils/formatters'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

defineProps({
  shifts: { type: Array, required: true },
  pagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
})

defineEmits(['page-change', 'view-summary', 'close-shift'])

const authStore = useAuthStore()

const tableHeaders = computed(() => [
  { key: 'shift_info', label: 'الوردية والتوقيت' },
  { key: 'terminal_warehouse', label: 'نقطة البيع والمستودع' },
  { key: 'users', label: 'الكاشير والمسؤول' },
  { key: 'status', label: 'الحالة', class: 'text-center' },
  { key: 'sales_summary', label: 'العهدة والمبيعات' },
  { key: 'cash_card', label: 'النقدي والشبكة' },
  { key: 'difference', label: 'مطابقة الدرج', class: 'text-center' },
  { key: 'actions', label: 'إجراءات', class: 'text-left min-w-[120px]' },
])

const getDifferenceVariant = (diff) => {
  const num = Number(diff) || 0
  if (num === 0) return 'success'
  if (num > 0) return 'info'
  return 'danger'
}

const formatDifferenceBadge = (diff) => {
  const num = Number(diff) || 0
  if (num === 0) return 'مطابق ✓'
  if (num > 0) return `+${formatCurrency(num)}`
  return `-${formatCurrency(Math.abs(num))}`
}

const formatDateTime = (isoString) => {
  if (!isoString) return '---'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return date.toLocaleString('ar-EG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>
