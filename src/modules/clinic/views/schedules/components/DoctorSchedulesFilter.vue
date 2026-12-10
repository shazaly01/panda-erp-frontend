<!-- src/modules/clinic/views/schedules/components/DoctorSchedulesFilter.vue -->
<template>
  <div
    class="p-4 sm:p-5 bg-surface-header rounded-xl border border-surface-border border-t-4 border-t-primary shadow-sm text-right font-sans transition-colors duration-200 mb-4 space-y-3"
    dir="rtl"
  >
    <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5">
      <!-- 1. المركز الصحي -->
      <div class="md:col-span-4 flex flex-col">
        <AppDropdown
          id="schedules-center-filter"
          label="المركز الصحي"
          :model-value="centerFilter"
          @update:model-value="$emit('update:centerFilter', $event)"
          :options="centers"
          option-label="name"
          option-value="id"
          placeholder="كل المراكز الصحية"
          filter-placeholder="ابحث باسم المركز..."
        />
      </div>

      <!-- 2. الطبيب -->
      <div class="md:col-span-4 flex flex-col">
        <AppDropdown
          id="schedules-doctor-filter"
          label="الطبيب"
          :model-value="doctorFilter"
          @update:model-value="$emit('update:doctorFilter', $event)"
          :options="doctors"
          option-label="full_name"
          option-value="id"
          placeholder="كل الأطباء"
          filter-placeholder="ابحث باسم الطبيب..."
        />
      </div>

      <!-- 3. يوم الأسبوع -->
      <div class="md:col-span-2 flex flex-col space-y-1.5">
        <label for="schedules-day-filter" class="text-xs font-semibold text-text-muted select-none">
          يوم الأسبوع
        </label>
        <div
          class="relative w-full h-[42px] bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <select
            id="schedules-day-filter"
            :value="dayFilter"
            @change="$emit('update:dayFilter', $event.target.value)"
            class="block w-full h-full pr-3 pl-7 bg-transparent text-text-primary focus:outline-none text-xs font-bold appearance-none cursor-pointer"
          >
            <option value="" class="bg-surface-section text-text-primary">كل الأيام</option>
            <option
              v-for="day in weekDays"
              :key="day.value"
              :value="String(day.value)"
              class="bg-surface-section text-text-primary"
            >
              {{ day.label }}
            </option>
          </select>

          <span class="absolute left-2.5 text-text-muted pointer-events-none text-[10px]">▼</span>
        </div>
      </div>

      <!-- 4. حالة التفعيل -->
      <div class="md:col-span-2 flex flex-col space-y-1.5">
        <label
          for="schedules-status-filter"
          class="text-xs font-semibold text-text-muted select-none"
        >
          الحالة
        </label>
        <div
          class="relative w-full h-[42px] bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <select
            id="schedules-status-filter"
            :value="statusFilter"
            @change="$emit('update:statusFilter', $event.target.value)"
            class="block w-full h-full pr-3 pl-7 bg-transparent text-text-primary focus:outline-none text-xs font-bold appearance-none cursor-pointer"
          >
            <option value="" class="bg-surface-section text-text-primary">الكل</option>
            <option value="1" class="bg-surface-section text-text-primary">نشط</option>
            <option value="0" class="bg-surface-section text-text-primary">موقوف</option>
          </select>

          <span class="absolute left-2.5 text-text-muted pointer-events-none text-[10px]">▼</span>
        </div>
      </div>
    </div>

    <!-- الشريط السفلي: مبدل طريقة العرض + مسح الفلاتر -->
    <div
      class="pt-2.5 border-t border-surface-border/60 flex flex-wrap items-center justify-between gap-3"
    >
      <div class="flex items-center gap-2">
        <span class="text-[11px] font-bold text-text-secondary">طريقة العرض:</span>
        <div class="inline-flex p-1 rounded-lg bg-surface-card border border-surface-border gap-1">
          <button
            type="button"
            :aria-pressed="viewMode === 'weekly'"
            @click="$emit('update:viewMode', 'weekly')"
            class="px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer"
            :class="
              viewMode === 'weekly'
                ? 'bg-primary text-white shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            "
          >
            الجدول الأسبوعي
          </button>

          <button
            type="button"
            :aria-pressed="viewMode === 'table'"
            @click="$emit('update:viewMode', 'table')"
            class="px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer"
            :class="
              viewMode === 'table'
                ? 'bg-primary text-white shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            "
          >
            قائمة جدولية
          </button>
        </div>
      </div>

      <button
        v-if="hasActiveFilters"
        type="button"
        @click="$emit('reset-filters')"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-danger bg-danger/10 hover:bg-danger/15 border border-danger/25 transition-colors cursor-pointer"
      >
        <span>✕ مسح الفلاتر</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'

const props = defineProps({
  centerFilter: { type: [Number, String, null], default: null },
  doctorFilter: { type: [Number, String, null], default: null },
  dayFilter: { type: String, default: '' },
  statusFilter: { type: String, default: '' },
  viewMode: { type: String, default: 'weekly' },
  centers: { type: Array, default: () => [] },
  doctors: { type: Array, default: () => [] },
})

defineEmits([
  'update:centerFilter',
  'update:doctorFilter',
  'update:dayFilter',
  'update:statusFilter',
  'update:viewMode',
  'reset-filters',
])

const weekDays = [
  { value: 6, label: 'السبت' },
  { value: 0, label: 'الأحد' },
  { value: 1, label: 'الإثنين' },
  { value: 2, label: 'الثلاثاء' },
  { value: 3, label: 'الأربعاء' },
  { value: 4, label: 'الخميس' },
  { value: 5, label: 'الجمعة' },
]

const hasActiveFilters = computed(() =>
  Boolean(
    props.centerFilter || props.doctorFilter || props.dayFilter !== '' || props.statusFilter !== '',
  ),
)
</script>
