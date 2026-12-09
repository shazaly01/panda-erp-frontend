<!-- src/modules/accounting/views/journal-entries/JournalEntriesTable.vue -->
<template>
  <AppCard>
    <AppTable
      :headers="tableHeaders"
      :items="journalEntries"
      :is-loading="loading"
      :row-clickable="true"
      @row-click="$emit('view', $event)"
    >
      <template #cell-entry_info="{ item }">
        <div class="flex flex-col gap-1.5 py-1">
          <div class="flex items-center gap-2">
            <span
              v-if="item.entry_number"
              class="font-mono font-bold text-sm bg-surface-ground text-text-primary border border-surface-border px-2 py-0.5 rounded tracking-wider"
            >
              #{{ item.entry_number }}
            </span>
            <span
              v-else
              class="text-[10px] font-bold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded"
            >
              مسودة (Draft)
            </span>
          </div>
          <div class="flex items-center gap-1 text-xs text-text-muted font-medium">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span dir="ltr">{{ item.date }}</span>
          </div>
        </div>
      </template>

      <template #cell-description="{ item }">
        <span
          class="text-sm font-medium text-text-primary line-clamp-2 max-w-[260px]"
          :title="item.description"
        >
          {{ item.description }}
        </span>
      </template>

      <template #cell-amount="{ item }">
        <div class="flex flex-col gap-1">
          <span class="font-mono font-bold text-text-primary text-sm">
            {{ formatNumber(item.total_debit) }}
          </span>
          <span class="text-[10px] text-text-muted"> إجمالي المدين/الدائن </span>
        </div>
      </template>

      <template #cell-source="{ item }">
        <div class="flex justify-center">
          <span
            :class="[
              'inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border whitespace-nowrap',
              getSourceBadgeMeta(item.source).badgeClass,
            ]"
          >
            <!-- أيقونة اتجاه الصرف (خروج) -->
            <svg
              v-if="item.source === 'payment'"
              class="w-3.5 h-3.5 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.2"
                d="M7 17L17 7M17 7H8M17 7v9"
              />
            </svg>

            <!-- أيقونة اتجاه القبض (دخول) -->
            <svg
              v-else-if="item.source === 'receipt'"
              class="w-3.5 h-3.5 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.2"
                d="M17 7L7 17M7 17h9M7 17V8"
              />
            </svg>

            <span>{{ item.source_label || getSourceBadgeMeta(item.source).fallbackLabel }}</span>
          </span>
        </div>
      </template>

      <template #cell-status="{ item }">
        <span
          :class="[
            'px-2.5 py-0.5 text-[11px] font-bold rounded-full border flex items-center w-fit gap-1.5',
            item.status === 'posted'
              ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
              : 'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/30',
          ]"
        >
          <span
            :class="[
              'w-1.5 h-1.5 rounded-full',
              item.status === 'posted' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400',
            ]"
          ></span>
          {{ item.status_label || (item.status === 'posted' ? 'مُرحل' : 'مسودة') }}
        </span>
      </template>

      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end space-x-1 space-x-reverse">
          <button
            type="button"
            @click.stop="$emit('view', item)"
            class="p-1.5 text-sky-500 hover:text-sky-600 hover:bg-sky-500/10 rounded-lg transition-colors cursor-pointer"
            title="عرض التفاصيل"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
              />
            </svg>
          </button>

          <button
            v-if="
              item.source === 'manual' &&
              item.status !== 'void' &&
              authStore.can('journal_entry.update')
            "
            type="button"
            @click.stop="$emit('edit', item)"
            class="p-1.5 text-emerald-500 hover:text-emerald-600 hover:bg-emerald-500/10 rounded-lg transition-colors cursor-pointer"
            title="تعديل القيد اليدوي"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>

          <button
            v-if="item.status !== 'posted' && authStore.can('journal_entry.post')"
            type="button"
            @click.stop="$emit('post', item)"
            class="p-1.5 text-indigo-500 hover:text-indigo-600 hover:bg-indigo-500/10 rounded-lg transition-colors cursor-pointer"
            title="ترحيل القيد للاعتماد"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </button>

          <button
            v-if="authStore.can('journal_entry.delete')"
            type="button"
            @click.stop="item.status !== 'posted' ? $emit('delete', item) : null"
            :class="[
              'p-1.5 rounded-lg transition-colors',
              item.status === 'posted'
                ? 'text-text-muted/40 cursor-not-allowed'
                : 'text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer',
            ]"
            :title="item.status === 'posted' ? 'لا يمكن حذف قيد مُرحل' : 'حذف القيد'"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </template>
    </AppTable>

    <AppPagination :meta="pagination" @page-change="$emit('page-change', $event)" />
  </AppCard>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'

defineProps({
  journalEntries: { type: Array, required: true },
  pagination: { type: Object, required: true },
  loading: { type: Boolean, default: false },
})

defineEmits(['page-change', 'view', 'edit', 'post', 'delete'])

const authStore = useAuthStore()

// تنسيق الأرقام بفاصلة الألوف وعلامتين عشريتين
const formatNumber = (num) => {
  return Number(num || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const sourceBadgeMap = {
  payment: {
    fallbackLabel: 'سند صرف',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
  },
  receipt: {
    fallbackLabel: 'سند قبض',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  manual: {
    fallbackLabel: 'قيد يدوي',
    badgeClass: 'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/30',
  },
  sales: {
    fallbackLabel: 'مبيعات',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  purchases: {
    fallbackLabel: 'مشتريات',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  inventory: {
    fallbackLabel: 'مخزون',
    badgeClass: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/30',
  },
  payroll: {
    fallbackLabel: 'رواتب',
    badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  },
  opening: {
    fallbackLabel: 'رصيد افتتاحي',
    badgeClass: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/30',
  },
}

const getSourceBadgeMeta = (source) => {
  return (
    sourceBadgeMap[source] || {
      fallbackLabel: source || '-',
      badgeClass: 'bg-surface-bg text-text-secondary border-surface-border',
    }
  )
}

const tableHeaders = computed(() => {
  return [
    { key: 'entry_info', label: 'رقم وتاريخ القيد', class: 'min-w-[150px]' },
    { key: 'description', label: 'البيان', class: 'min-w-[200px]' },
    { key: 'amount', label: 'الإجمالي', class: 'text-left min-w-[120px]' },
    { key: 'source', label: 'المصدر', class: 'text-center min-w-[125px]' },
    { key: 'status', label: 'الحالة', class: 'min-w-[100px]' },
    { key: 'actions', label: 'إجراءات', class: 'text-left min-w-[160px]' },
  ]
})
</script>
