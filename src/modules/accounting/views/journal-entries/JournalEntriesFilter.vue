<!-- src/modules/accounting/views/journal-entries/JournalEntriesFilter.vue -->
<template>
  <div
    class="bg-surface-header/60 p-4 rounded-xl border border-surface-border border-t-4 border-t-primary shadow-xs mb-6 transition-all duration-200 space-y-3"
    dir="rtl"
  >
    <!-- شريط حالة الفلاتر النشطة وزر إعادة الضبط -->
    <div
      v-if="activeFiltersCount > 0"
      class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-surface-border/70"
    >
      <div class="flex items-center gap-2">
        <span
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/25"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-primary"></span>
          <span>فلاتر نشطة: {{ activeFiltersCount }}</span>
        </span>
        <span class="text-xs text-text-muted">
          يتم عرض النتائج المصفّاة والاحتفاظ بها تلقائياً أثناء التعديل
        </span>
      </div>

      <button
        type="button"
        @click="$emit('reset')"
        class="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-surface-card text-text-secondary hover:text-danger border border-surface-border hover:border-danger/40 transition-colors cursor-pointer"
      >
        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </svg>
        <span>إعادة ضبط الفلاتر</span>
      </button>
    </div>

    <!-- حقول الفلاتر -->
    <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
      <!-- 1. البحث السريع -->
      <div class="md:col-span-6 lg:col-span-3">
        <label
          for="journal-filter-search"
          class="block text-xs font-bold text-text-secondary mb-1.5"
        >
          البحث السريع
        </label>
        <AppInput
          id="journal-filter-search"
          :model-value="searchQuery"
          placeholder="رقم القيد، البيان، أو اسم/كود الحساب..."
          class="bg-surface-card"
          @update:model-value="$emit('update:searchQuery', $event ?? '')"
          clearable
        />
      </div>

      <!-- 2. مصدر القيد (سند صرف / سند قبض / يدوي / ...) -->
      <div class="md:col-span-3 lg:col-span-2">
        <label
          for="journal-filter-source"
          class="block text-xs font-bold text-text-secondary mb-1.5"
        >
          مصدر القيد
        </label>
        <AppDropdown
          id="journal-filter-source"
          :model-value="sourceFilter"
          :options="sourceOptions"
          :show-clear="Boolean(sourceFilter)"
          :filter="false"
          placeholder="كل المصادر"
          class="bg-surface-card"
          @update:model-value="$emit('update:sourceFilter', $event ?? '')"
        />
      </div>

      <!-- 3. حالة القيد -->
      <div class="md:col-span-3 lg:col-span-2">
        <label
          for="journal-filter-status"
          class="block text-xs font-bold text-text-secondary mb-1.5"
        >
          حالة القيد
        </label>
        <AppDropdown
          id="journal-filter-status"
          :model-value="statusFilter"
          :options="statusOptions"
          :show-clear="Boolean(statusFilter)"
          :filter="false"
          placeholder="كل الحالات"
          class="bg-surface-card"
          @update:model-value="$emit('update:statusFilter', $event ?? '')"
        />
      </div>

      <!-- 4. النطاق الزمني (من تاريخ / إلى تاريخ) -->
      <div class="md:col-span-12 lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            for="journal-filter-start-date"
            class="block text-xs font-bold text-text-secondary mb-1.5"
          >
            من تاريخ
          </label>
          <AppInput
            id="journal-filter-start-date"
            type="date"
            :model-value="startDate"
            class="bg-surface-card"
            @update:model-value="$emit('update:startDate', $event ?? '')"
            placeholder="من تاريخ"
          />
        </div>

        <div>
          <label
            for="journal-filter-end-date"
            class="block text-xs font-bold text-text-secondary mb-1.5"
          >
            إلى تاريخ
          </label>
          <AppInput
            id="journal-filter-end-date"
            type="date"
            :model-value="endDate"
            class="bg-surface-card"
            @update:model-value="$emit('update:endDate', $event ?? '')"
            placeholder="إلى تاريخ"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'

const props = defineProps({
  searchQuery: { type: String, default: '' },
  sourceFilter: { type: String, default: '' },
  statusFilter: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
})

defineEmits([
  'update:searchQuery',
  'update:sourceFilter',
  'update:statusFilter',
  'update:startDate',
  'update:endDate',
  'reset',
])

const sourceOptions = [
  { id: '', name: 'كل المصادر' },
  { id: 'payment', name: 'سند صرف' },
  { id: 'receipt', name: 'سند قبض' },
  { id: 'manual', name: 'قيد يدوي' },
  { id: 'sales', name: 'مبيعات' },
  { id: 'purchases', name: 'مشتريات' },
  { id: 'inventory', name: 'مخزون' },
  { id: 'payroll', name: 'رواتب' },
  { id: 'opening', name: 'رصيد افتتاحي' },
]

const statusOptions = [
  { id: '', name: 'كل الحالات' },
  { id: 'draft', name: 'مسودة' },
  { id: 'posted', name: 'مُرحل' },
]

const activeFiltersCount = computed(() => {
  let count = 0
  if (props.searchQuery && props.searchQuery.trim() !== '') count++
  if (props.sourceFilter) count++
  if (props.statusFilter) count++
  if (props.startDate) count++
  if (props.endDate) count++
  return count
})
</script>
