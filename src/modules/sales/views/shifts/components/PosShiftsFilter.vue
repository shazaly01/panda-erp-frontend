<!-- src/modules/sales/views/shifts/components/PosShiftsFilter.vue -->
<template>
  <div
    class="p-4 sm:p-5 bg-surface-header rounded-xl border border-surface-border border-t-4 border-t-primary shadow-sm space-y-4 text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <!-- الصف الأول: البحث السريع + حالة الوردية + نقطة البيع -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <!-- 1. البحث السريع -->
      <div class="flex flex-col space-y-1">
        <label class="text-[11px] font-bold text-text-secondary pr-1">بحث سريع</label>
        <div
          class="relative w-full h-11 bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <span class="absolute right-3 text-text-muted pointer-events-none z-10">
            <MagnifyingGlassIcon class="w-4 h-4" />
          </span>
          <input
            v-model="search"
            type="text"
            placeholder="رقم الوردية، اسم الكاشير، نقطة البيع، ملاحظات..."
            class="block w-full h-full pr-10 pl-3 bg-transparent text-text-primary placeholder:text-text-muted focus:outline-none text-xs font-semibold"
          />
        </div>
      </div>

      <!-- 2. حالة الوردية -->
      <div class="flex flex-col space-y-1">
        <label class="text-[11px] font-bold text-text-secondary pr-1">حالة الوردية</label>
        <div
          class="relative w-full h-11 bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <span class="absolute right-3 text-primary pointer-events-none z-10">
            <ClockIcon class="w-4 h-4" />
          </span>
          <select
            v-model="status"
            class="block w-full h-full pr-10 pl-8 bg-transparent text-text-primary focus:outline-none text-xs font-bold appearance-none cursor-pointer"
          >
            <option value="" class="bg-surface-section text-text-primary">كل الحالات</option>
            <option value="open" class="bg-surface-section text-text-primary">
              مفتوحة حالياً (Open)
            </option>
            <option value="closed" class="bg-surface-section text-text-primary">
              مغلقة ومطابقة (Closed)
            </option>
          </select>
          <span class="absolute left-3 text-text-muted pointer-events-none text-[10px]">▼</span>
        </div>
      </div>

      <!-- 3. نقطة البيع -->
      <div class="flex flex-col space-y-1">
        <label class="text-[11px] font-bold text-text-secondary pr-1">نقطة البيع</label>
        <div
          class="relative w-full h-11 bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs overflow-hidden"
        >
          <span class="absolute right-3 text-primary pointer-events-none z-10">
            <ComputerDesktopIcon class="w-4 h-4" />
          </span>
          <div class="w-full h-full pr-10 pl-1 flex items-center">
            <AppDropdown
              id="shift-terminal-filter"
              v-model="terminalId"
              :options="terminalOptions"
              option-label="displayLabel"
              option-value="id"
              placeholder="كل نقاط البيع..."
              filter-placeholder="ابحث باسم النقطة أو الكود..."
              :show-clear="true"
              class="w-full bg-transparent filter-embedded-dropdown"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- الصف الثاني: المستودع + من تاريخ + إلى تاريخ + مسح الفلاتر -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
      <!-- 4. المستودع -->
      <div class="flex flex-col space-y-1 lg:col-span-4">
        <label class="text-[11px] font-bold text-text-secondary pr-1">المستودع</label>
        <div
          class="relative w-full h-11 bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs overflow-hidden"
        >
          <span class="absolute right-3 text-text-muted pointer-events-none z-10">
            <BuildingStorefrontIcon class="w-4 h-4" />
          </span>
          <div class="w-full h-full pr-10 pl-1 flex items-center">
            <WarehouseDropdown
              id="shift-warehouse-filter"
              v-model="warehouseId"
              label=""
              class="w-full bg-transparent filter-embedded-dropdown"
            />
          </div>
        </div>
      </div>

      <!-- 5. من تاريخ -->
      <div class="flex flex-col space-y-1 lg:col-span-3">
        <label class="text-[11px] font-bold text-text-secondary pr-1">من تاريخ الفتح</label>
        <div
          class="relative w-full h-11 bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <input
            v-model="fromDate"
            type="date"
            class="block w-full h-full pr-3 pl-10 bg-transparent text-text-primary focus:outline-none text-xs font-mono font-bold text-right cursor-pointer"
          />
          <span class="absolute left-3 text-text-muted pointer-events-none z-10">
            <CalendarDaysIcon class="w-4 h-4" />
          </span>
        </div>
      </div>

      <!-- 6. إلى تاريخ -->
      <div class="flex flex-col space-y-1 lg:col-span-3">
        <label class="text-[11px] font-bold text-text-secondary pr-1">إلى تاريخ الفتح</label>
        <div
          class="relative w-full h-11 bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <input
            v-model="toDate"
            type="date"
            class="block w-full h-full pr-3 pl-10 bg-transparent text-text-primary focus:outline-none text-xs font-mono font-bold text-right cursor-pointer"
          />
          <span class="absolute left-3 text-text-muted pointer-events-none z-10">
            <CalendarDaysIcon class="w-4 h-4" />
          </span>
        </div>
      </div>

      <!-- 7. زر مسح الفلاتر -->
      <div class="lg:col-span-2 flex justify-end">
        <button
          type="button"
          :disabled="!hasActiveFilters"
          class="w-full h-11 px-3 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          :class="
            hasActiveFilters
              ? 'border-danger/35 bg-danger/10 text-danger hover:bg-danger hover:text-white'
              : 'border-surface-border bg-surface-card text-text-muted'
          "
          @click="$emit('reset')"
        >
          <XMarkIcon class="w-4 h-4" />
          <span>مسح الفلاتر</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  BuildingStorefrontIcon,
  CalendarDaysIcon,
  ClockIcon,
  ComputerDesktopIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import WarehouseDropdown from '@/modules/inventory/forms/WarehouseDropdown.vue'

const search = defineModel('searchQuery', { type: String, default: '' })
const status = defineModel('statusFilter', { type: String, default: '' })
const terminalId = defineModel('terminalFilter', { type: [String, Number, null], default: '' })
const warehouseId = defineModel('warehouseFilter', { type: [String, Number, null], default: '' })
const fromDate = defineModel('fromDateFilter', { type: String, default: '' })
const toDate = defineModel('toDateFilter', { type: String, default: '' })

const props = defineProps({
  terminals: {
    type: Array,
    default: () => [],
  },
})

defineEmits(['reset'])

const terminalOptions = computed(() =>
  (props.terminals || []).map((t) => ({
    ...t,
    displayLabel: t.code ? `${t.name} (${t.code})` : t.name,
  })),
)

const hasActiveFilters = computed(() =>
  Boolean(
    search.value?.trim() ||
      status.value ||
      terminalId.value ||
      warehouseId.value ||
      fromDate.value ||
      toDate.value,
  ),
)
</script>

<style scoped>
:global(.dark input[type='date']::-webkit-calendar-picker-indicator) {
  filter: invert(1);
}

input[type='date']::-webkit-calendar-picker-indicator {
  cursor: pointer;
  opacity: 0.6;
}

:deep(.filter-embedded-dropdown .p-dropdown),
:deep(.filter-embedded-dropdown [data-pc-name='dropdown']),
:deep(.filter-embedded-dropdown [data-pc-section='root']),
:deep(.filter-embedded-dropdown div.inline-flex) {
  background: transparent !important;
  background-color: transparent !important;
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
  height: 42px !important;
  min-height: 42px !important;
}

:deep(.filter-embedded-dropdown .p-dropdown-label),
:deep(.filter-embedded-dropdown [data-pc-section='input']) {
  font-size: 0.75rem !important;
  font-weight: 700 !important;
  padding: 0 0.25rem !important;
  display: flex !important;
  align-items: center !important;
}
</style>
