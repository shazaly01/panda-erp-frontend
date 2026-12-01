<!-- src/modules/sales/views/shifts/PosShiftsView.vue -->
<template>
  <div class="space-y-6 text-right font-sans" dir="rtl">
    <!-- 1. ترويسة الصفحة وأزرار الوصول السريع -->
    <div class="dashboard-luminous-hero p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3.5">
          <div
            class="w-12 h-12 rounded-2xl dashboard-icon-gem flex items-center justify-center shrink-0"
          >
            <ClockIcon class="w-6 h-6" />
          </div>
          <div>
            <h1 class="text-xl sm:text-2xl font-black text-text-primary">
              إدارة ومراقبة الورديات (POS Shifts)
            </h1>
            <p class="text-xs text-text-secondary mt-1">
              متابعة الورديات المفتوحة والمغلقة، مراجعة مطابقة الدرج والفروقات النقدية، واستعراض
              تقارير الإقفال (Z-Report).
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2.5 flex-wrap">
          <AppButton
            type="button"
            variant="secondary"
            :disabled="loading"
            @click="handlePageChange(pagination?.current_page || 1)"
          >
            <span class="inline-flex items-center gap-1.5">
              <ArrowPathIcon class="w-4 h-4" :class="{ 'animate-spin': loading }" />
              <span>تحديث</span>
            </span>
          </AppButton>

          <AppButton v-if="authStore.can('sales.pos.access')" type="button" @click="openPosCashier">
            <span class="inline-flex items-center gap-1.5">
              <ComputerDesktopIcon class="w-4 h-4" />
              <span>فتح شاشة الكاشير (POS)</span>
            </span>
          </AppButton>
        </div>
      </div>
    </div>

    <!-- 2. بطاقات ملخص سريع للورديات المعروضة -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-surface-section rounded-xl border border-surface-border p-4 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-text-muted">إجمالي الورديات</span>
          <span
            class="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center"
          >
            <ClockIcon class="w-4 h-4" />
          </span>
        </div>
        <div class="mt-2 text-2xl font-mono font-black text-text-primary">
          {{ pagination?.total ?? shifts.length }}
        </div>
        <div class="mt-0.5 text-[11px] text-text-muted">المعروض في الصفحة: {{ shifts.length }}</div>
      </div>

      <div class="bg-surface-section rounded-xl border border-surface-border p-4 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-text-muted">ورديات مفتوحة (بالصفحة)</span>
          <span
            class="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center"
          >
            <PlayCircleIcon class="w-4 h-4" />
          </span>
        </div>
        <div class="mt-2 text-2xl font-mono font-black text-emerald-600 dark:text-emerald-400">
          {{ openShiftsInPageCount }}
        </div>
        <div class="mt-0.5 text-[11px] text-text-muted">تعمل حالياً على نقاط البيع</div>
      </div>

      <div class="bg-surface-section rounded-xl border border-surface-border p-4 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-text-muted">ورديات مغلقة (بالصفحة)</span>
          <span
            class="w-8 h-8 rounded-lg bg-slate-500/10 text-slate-600 dark:text-slate-300 flex items-center justify-center"
          >
            <LockClosedIcon class="w-4 h-4" />
          </span>
        </div>
        <div class="mt-2 text-2xl font-mono font-black text-text-primary">
          {{ closedShiftsInPageCount }}
        </div>
        <div class="mt-0.5 text-[11px] text-text-muted">مكتملة ومطابقة الجرد</div>
      </div>

      <div class="bg-surface-section rounded-xl border border-surface-border p-4 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-text-muted">مبيعات المغلقة (بالصفحة)</span>
          <span
            class="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center"
          >
            <BanknotesIcon class="w-4 h-4" />
          </span>
        </div>
        <div class="mt-2 text-xl font-mono font-black text-primary truncate">
          {{ formatCurrency(closedShiftsTotalSales) }}
        </div>
        <div class="mt-0.5 text-[11px] text-text-muted">
          إجمالي المبيعات المعتمدة للورديات المغلقة
        </div>
      </div>
    </div>

    <!-- 3. شريط الفلاتر التفاعلية -->
    <PosShiftsFilter
      v-model:searchQuery="searchQuery"
      v-model:statusFilter="statusFilter"
      v-model:terminalFilter="terminalFilter"
      v-model:warehouseFilter="warehouseFilter"
      v-model:fromDateFilter="fromDateFilter"
      v-model:toDateFilter="toDateFilter"
      :terminals="terminals"
      @update:searchQuery="onSearch"
      @update:statusFilter="handlePageChange(1)"
      @update:terminalFilter="handlePageChange(1)"
      @update:warehouseFilter="handlePageChange(1)"
      @update:fromDateFilter="handlePageChange(1)"
      @update:toDateFilter="handlePageChange(1)"
      @reset="resetFilters"
    />

    <!-- 4. جدول سجل ومراقبة الورديات -->
    <PosShiftsTable
      :shifts="shifts"
      :pagination="pagination || {}"
      :loading="loading"
      @page-change="handlePageChange"
      @view-summary="openShiftSummary"
      @close-shift="openCloseShiftModal"
    />

    <!-- 5. نافذة معاينة وطباعة ملخص الوردية (Z-Report / X-Report) -->
    <ShiftSummaryModal
      v-model="isSummaryModalOpen"
      :shift="shiftToPreview"
      :reconcile-data="previewReconcileData"
    />

    <!-- 6. نافذة مطابقة وإقفال وردية مفتوحة -->
    <CloseShiftModal v-model="isCloseModalOpen" :shift="shiftToClose" @closed="handleShiftClosed" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import {
  ArrowPathIcon,
  BanknotesIcon,
  ClockIcon,
  ComputerDesktopIcon,
  LockClosedIcon,
  PlayCircleIcon,
} from '@heroicons/vue/24/outline'

import { useAuthStore } from '@/stores/authStore'
import { usePosShiftStore } from '@/modules/sales/stores/posShiftStore'
import { usePosTerminalStore } from '@/modules/sales/stores/posTerminalStore'
import { useWarehouseStore } from '@/modules/inventory/stores/warehouseStore'
import { formatCurrency } from '@/utils/formatters'

import AppButton from '@/components/ui/AppButton.vue'
import PosShiftsFilter from './components/PosShiftsFilter.vue'
import PosShiftsTable from './components/PosShiftsTable.vue'
import ShiftSummaryModal from './components/ShiftSummaryModal.vue'
import CloseShiftModal from '@/modules/sales/views/pos/components/CloseShiftModal.vue'

const toast = useToast()

const authStore = useAuthStore()
const posShiftStore = usePosShiftStore()
const posTerminalStore = usePosTerminalStore()
const warehouseStore = useWarehouseStore()

const { shifts, pagination, loading } = storeToRefs(posShiftStore)
const { terminals } = storeToRefs(posTerminalStore)

// -- حالة الفلاتر --
const searchQuery = ref('')
const statusFilter = ref('')
const terminalFilter = ref('')
const warehouseFilter = ref('')
const fromDateFilter = ref('')
const toDateFilter = ref('')
let searchTimeout = null

// -- مؤشرات سريعة للصفحة الحالية --
const openShiftsInPageCount = computed(
  () => (shifts.value || []).filter((s) => s.status === 'open').length,
)

const closedShiftsInPageCount = computed(
  () => (shifts.value || []).filter((s) => s.status === 'closed').length,
)

const closedShiftsTotalSales = computed(() =>
  (shifts.value || [])
    .filter((s) => s.status === 'closed')
    .reduce((sum, s) => sum + (Number(s.total_sales) || 0), 0),
)

// -- جلب البيانات --
const onSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    handlePageChange(1)
  }, 450)
}

const handlePageChange = (page = 1) => {
  const filters = {
    search: searchQuery.value?.trim() || '',
    status: statusFilter.value || '',
    pos_terminal_id: terminalFilter.value || '',
    warehouse_id: warehouseFilter.value || '',
    date_from: fromDateFilter.value || '',
    date_to: toDateFilter.value || '',
  }

  return posShiftStore.fetchShifts(page, filters).catch(() => {
    toast.error(posShiftStore.error || 'تعذر جلب سجل الورديات من الخادم.')
  })
}

const resetFilters = () => {
  clearTimeout(searchTimeout)
  searchQuery.value = ''
  statusFilter.value = ''
  terminalFilter.value = ''
  warehouseFilter.value = ''
  fromDateFilter.value = ''
  toDateFilter.value = ''
  handlePageChange(1)
}

// -- نافذة معاينة ملخص الوردية --
const isSummaryModalOpen = ref(false)
const shiftToPreview = ref(null)
const previewReconcileData = ref(null)

const openShiftSummary = (shift) => {
  if (!shift) return
  shiftToPreview.value = shift
  previewReconcileData.value = null
  isSummaryModalOpen.value = true
}

// -- نافذة مطابقة وإقفال الوردية --
const isCloseModalOpen = ref(false)
const shiftToClose = ref(null)

const openCloseShiftModal = (shift) => {
  if (!shift || shift.status !== 'open') return
  shiftToClose.value = shift
  isCloseModalOpen.value = true
}

const handleShiftClosed = async ({ shift: closedShift, reconcileData }) => {
  await handlePageChange(pagination.value?.current_page || 1)
  if (closedShift) {
    shiftToPreview.value = closedShift
    previewReconcileData.value = reconcileData || null
    isSummaryModalOpen.value = true
  }
}

const openPosCashier = () => {
  window.open('/pos', '_blank')
}

onMounted(async () => {
  handlePageChange(1)

  await Promise.allSettled([
    posTerminalStore.terminals.length === 0
      ? posTerminalStore.fetchTerminals(1, { per_page: 200 })
      : Promise.resolve(),
    warehouseStore.warehouses.length === 0
      ? warehouseStore.fetchWarehouses({ per_page: 1000 })
      : Promise.resolve(),
  ])
})

onBeforeUnmount(() => {
  clearTimeout(searchTimeout)
})
</script>
