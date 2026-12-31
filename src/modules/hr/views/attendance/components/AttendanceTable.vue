<!--src\modules\hr\views\attendance\components\AttendanceTable.vue--->
<template>
  <AppCard class="overflow-hidden">
    <!-- شريط الترقيم العلوي مع ضبط المساحات العلوية والسفلية -->
    <AppPagination
      class="-mt-3 mb-2"
      :meta="pagination"
      @page-change="$emit('page-change', $event)"
    />

    <AppTable :headers="tableHeaders" :items="logs" :is-loading="loading">
      <template #cell-employee="{ item }">
        <div class="flex flex-col gap-1 py-1 text-right">
          <div class="flex items-center gap-2 justify-start">
            <span class="font-bold text-sm text-text-primary">
              {{ item.employee_name }}
            </span>

            <span
              v-if="item.employment_type"
              class="px-2 py-0.5 text-[9px] font-black rounded-md border tracking-wide transition-all"
              :class="
                item.employment_type === 'intern'
                  ? 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20'
                  : 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20'
              "
            >
              {{ item.employment_type === 'intern' ? 'متدرب' : 'موظف' }}
            </span>
          </div>

          <span class="text-xs text-text-muted">
            التاريخ: <span class="font-mono">{{ item.date }}</span>
          </span>
        </div>
      </template>

      <template #cell-shift="{ item }">
        <span class="text-sm text-text-primary block text-right">
          {{ item.shift_name || '---' }}
        </span>
      </template>

      <template #cell-times="{ item }">
        <div class="flex flex-col gap-1 text-right">
          <span class="text-xs text-text-primary">
            دخول:
            <span
              class="font-mono font-bold transition-colors"
              :class="item.check_in ? 'text-blue-600 dark:text-sky-400' : 'text-text-muted'"
            >
              {{ item.check_in || '--:--' }}
            </span>
          </span>

          <span class="text-xs text-text-primary flex items-center gap-1">
            خروج:
            <span v-if="item.check_out" class="font-mono font-bold text-blue-600 dark:text-sky-400">
              {{ item.check_out }}
            </span>

            <span
              v-else-if="item.attendance_mode === 'single_punch'"
              class="text-[10px] text-text-muted bg-surface-ground border border-surface-border px-1.5 py-0.5 rounded shadow-sm"
            >
              غير مطلوب
            </span>

            <span
              v-else
              class="text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40 px-1.5 py-0.5 rounded shadow-sm animate-pulse"
            >
              مفقودة!
            </span>
          </span>
        </div>
      </template>

      <template #cell-calculations="{ item }">
        <div class="flex flex-col gap-1 text-[11px] font-mono text-right">
          <span v-if="item.delay_minutes > 0" class="text-rose-600 dark:text-rose-400 font-bold">
            تأخير: {{ item.delay_minutes }} دقيقة
          </span>
          <span v-else class="text-text-muted">تأخير: 0</span>

          <span
            v-if="item.early_leave_minutes > 0"
            class="text-amber-700 dark:text-amber-400 font-bold"
          >
            خروج مبكر: {{ item.early_leave_minutes }} دقيقة
          </span>

          <span
            v-if="item.overtime_minutes > 0"
            class="text-emerald-600 dark:text-emerald-400 font-bold"
          >
            إضافي: {{ item.overtime_minutes }} دقيقة
          </span>
        </div>
      </template>

      <template #cell-status="{ item }">
        <span
          class="px-2.5 py-1 text-[11px] font-bold rounded-full inline-flex items-center gap-1.5 shadow-sm border transition-all"
          :class="getStatusClass(item.status)"
        >
          <span class="w-1.5 h-1.5 rounded-full" :class="getStatusDotClass(item.status)"></span>
          {{ getStatusLabel(item.status) }}
        </span>
      </template>

      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end space-x-1 space-x-reverse">
          <button
            v-if="authStore.can('hr.attendance.manage')"
            @click.stop="$emit('edit', item)"
            class="p-1.5 text-sky-500 dark:text-sky-400 hover:text-sky-600 dark:hover:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 rounded-lg transition-all duration-150"
            title="تعديل السجل"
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
            v-if="authStore.can('hr.attendance.manage')"
            @click.stop="$emit('delete', item)"
            class="p-1.5 text-rose-500 dark:text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-all duration-150"
            title="حذف السجل"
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

    <!-- شريط الترقيم السفلي -->
    <AppPagination :meta="pagination" @page-change="$emit('page-change', $event)" />
  </AppCard>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'

const props = defineProps({
  logs: { type: Array, required: true },
  pagination: { type: Object, required: true },
  loading: { type: Boolean, default: false },
})

defineEmits(['page-change', 'edit', 'delete'])

const authStore = useAuthStore()

const tableHeaders = computed(() => [
  { key: 'employee', label: 'الموظف والتاريخ', class: 'min-w-[180px]' },
  { key: 'shift', label: 'الوردية', class: 'min-w-[120px]' },
  { key: 'times', label: 'البصمة (حضور / انصراف)', class: 'min-w-[160px]' },
  { key: 'calculations', label: 'تحليل الدقائق', class: 'min-w-[150px]' },
  { key: 'status', label: 'الحالة', class: 'min-w-[100px]' },
  { key: 'actions', label: 'إجراءات', class: 'text-left min-w-[100px]' },
])

const getStatusLabel = (status) => {
  const labels = {
    present: 'حاضر',
    absent: 'غائب',
    late: 'متأخر',
    on_leave: 'في إجازة',
  }
  return labels[status] || status
}

const getStatusClass = (status) => {
  const classes = {
    present:
      'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/30',
    absent:
      'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/30',
    late: 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/30',
    on_leave:
      'bg-sky-50 text-sky-700 border-sky-100 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-900/30',
  }
  return classes[status] || 'bg-surface-ground text-text-secondary border-surface-border'
}

const getStatusDotClass = (status) => {
  const classes = {
    present: 'bg-emerald-500 dark:bg-emerald-400',
    absent: 'bg-rose-500 dark:bg-rose-400',
    late: 'bg-amber-500 dark:bg-amber-400',
    on_leave: 'bg-sky-500 dark:bg-sky-400',
  }
  return classes[status] || 'bg-gray-400'
}
</script>

<style scoped>
/* قواعد تباين وهندسة الجداول المتوافقة مع Panda ERP */
</style>
