<!-- src/modules/clinic/views/shifts/components/ClinicShiftsFilter.vue -->
<template>
  <div
    class="p-4 sm:p-5 bg-surface-header rounded-xl border border-surface-border border-t-4 border-t-primary shadow-sm text-right font-sans transition-colors duration-200 mb-4 space-y-3"
    dir="rtl"
  >
    <!-- الصف العلوي: اختصارات التاريخ السريعة + مبدل طريقة العرض -->
    <div
      class="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-surface-border/60"
    >
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-[11px] font-bold text-text-secondary ml-1">التاريخ السريع:</span>

        <button
          type="button"
          @click="$emit('update:shiftDate', todayDate)"
          class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
          :class="
            shiftDate === todayDate
              ? 'bg-primary text-white border-primary shadow-xs'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50'
          "
        >
          اليوم
        </button>

        <button
          type="button"
          @click="$emit('update:shiftDate', tomorrowDate)"
          class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
          :class="
            shiftDate === tomorrowDate
              ? 'bg-primary text-white border-primary shadow-xs'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50'
          "
        >
          غداً
        </button>

        <button
          type="button"
          @click="$emit('update:shiftDate', yesterdayDate)"
          class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
          :class="
            shiftDate === yesterdayDate
              ? 'bg-primary text-white border-primary shadow-xs'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50'
          "
        >
          أمس
        </button>

        <button
          type="button"
          @click="$emit('update:shiftDate', '')"
          class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
          :class="
            shiftDate === ''
              ? 'bg-primary text-white border-primary shadow-xs'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50'
          "
        >
          كل التواريخ
        </button>
      </div>

      <!-- مبدل طريقة العرض -->
      <div class="flex items-center gap-2">
        <span class="text-[11px] font-bold text-text-secondary">العرض:</span>
        <div class="inline-flex p-1 rounded-lg bg-surface-card border border-surface-border gap-1">
          <button
            type="button"
            :aria-pressed="viewMode === 'cards'"
            @click="$emit('update:viewMode', 'cards')"
            class="px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer"
            :class="
              viewMode === 'cards'
                ? 'bg-primary text-white shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            "
          >
            بطاقات التشغيل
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
    </div>

    <!-- الصف السفلي: حقول التصفية التفصيلية -->
    <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
      <!-- 1. التاريخ المحدد -->
      <div class="md:col-span-3 flex flex-col space-y-1.5">
        <label for="shifts-date-filter" class="text-xs font-semibold text-text-muted select-none">
          تاريخ الوردية
        </label>
        <input
          id="shifts-date-filter"
          type="date"
          :value="shiftDate"
          @input="$emit('update:shiftDate', $event.target.value)"
          dir="ltr"
          class="block w-full h-[42px] rounded-lg px-3 bg-surface-card border border-surface-border text-text-primary text-xs font-bold font-mono text-center shadow-2xs hover:border-primary/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
        />
      </div>

      <!-- 2. المركز الصحي -->
      <div class="md:col-span-3 flex flex-col">
        <AppDropdown
          id="shifts-center-filter"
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

      <!-- 3. الطبيب -->
      <div class="md:col-span-3 flex flex-col">
        <AppDropdown
          id="shifts-doctor-filter"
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

      <!-- 4. حالة الوردية -->
      <div class="md:col-span-3 flex flex-col space-y-1.5">
        <label for="shifts-status-filter" class="text-xs font-semibold text-text-muted select-none">
          حالة الوردية
        </label>
        <div
          class="relative w-full h-[42px] bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <select
            id="shifts-status-filter"
            :value="statusFilter"
            @change="$emit('update:statusFilter', $event.target.value)"
            class="block w-full h-full pr-3 pl-7 bg-transparent text-text-primary focus:outline-none text-xs font-bold appearance-none cursor-pointer"
          >
            <option value="" class="bg-surface-section text-text-primary">كل الحالات</option>
            <option value="active" class="bg-surface-section text-text-primary">نشطة الآن</option>
            <option value="scheduled" class="bg-surface-section text-text-primary">مجدولة</option>
            <option value="paused" class="bg-surface-section text-text-primary">
              متوقفة مؤقتاً
            </option>
            <option value="closed" class="bg-surface-section text-text-primary">مغلقة</option>
          </select>

          <span class="absolute left-2.5 text-text-muted pointer-events-none text-[10px]">▼</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'

defineProps({
  shiftDate: { type: String, default: '' },
  centerFilter: { type: [Number, String, null], default: null },
  doctorFilter: { type: [Number, String, null], default: null },
  statusFilter: { type: String, default: '' },
  viewMode: { type: String, default: 'cards' },
  centers: { type: Array, default: () => [] },
  doctors: { type: Array, default: () => [] },
})

defineEmits([
  'update:shiftDate',
  'update:centerFilter',
  'update:doctorFilter',
  'update:statusFilter',
  'update:viewMode',
])

const formatLocalDate = (dateObj) => {
  const year = dateObj.getFullYear()
  const month = String(dateObj.getMonth() + 1).padStart(2, '0')
  const day = String(dateObj.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const todayDate = computed(() => formatLocalDate(new Date()))

const tomorrowDate = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return formatLocalDate(d)
})

const yesterdayDate = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return formatLocalDate(d)
})
</script>
