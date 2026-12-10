<!-- src/modules/clinic/views/doctors/components/DoctorsFilter.vue -->
<template>
  <div
    class="p-4 sm:p-5 bg-surface-header rounded-xl border border-surface-border border-t-4 border-t-primary shadow-sm text-right font-sans transition-colors duration-200 mb-4"
    dir="rtl"
  >
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
      <!-- 1. البحث السريع -->
      <div class="md:col-span-4 flex flex-col space-y-1">
        <label for="doctors-search" class="text-[11px] font-bold text-text-secondary pr-1">
          البحث السريع
        </label>
        <div
          class="relative w-full h-[42px] bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <span class="absolute right-3 text-text-muted pointer-events-none z-10">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </span>

          <input
            id="doctors-search"
            type="text"
            :value="searchQuery"
            @input="$emit('update:searchQuery', $event.target.value)"
            placeholder="ابحث باسم الطبيب، اللقب، أو رقم الترخيص..."
            class="block w-full h-full pr-9 pl-8 bg-transparent text-text-primary placeholder:text-text-muted focus:outline-none text-xs font-semibold"
          />

          <button
            v-if="searchQuery"
            type="button"
            @click="$emit('update:searchQuery', '')"
            class="absolute left-2 p-1 text-text-muted hover:text-danger rounded-md transition-colors cursor-pointer"
            title="مسح البحث"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>

      <!-- 2. التخصص الطبي -->
      <div class="md:col-span-3 flex flex-col">
        <AppDropdown
          id="doctors-specialty-filter"
          label="التخصص الطبي"
          :model-value="specialtyFilter"
          @update:model-value="$emit('update:specialtyFilter', $event)"
          :options="specialties"
          option-label="name"
          option-value="id"
          placeholder="كل التخصصات"
          filter-placeholder="بحث في التخصصات..."
        />
      </div>

      <!-- 3. المركز الصحي -->
      <div class="md:col-span-3 flex flex-col">
        <AppDropdown
          id="doctors-center-filter"
          label="المركز الصحي"
          :model-value="centerFilter"
          @update:model-value="$emit('update:centerFilter', $event)"
          :options="centers"
          option-label="name"
          option-value="id"
          placeholder="كل المراكز الصحية"
          filter-placeholder="بحث في المراكز..."
        />
      </div>

      <!-- 4. حالة التفعيل -->
      <div class="md:col-span-2 flex flex-col space-y-1.5">
        <label
          for="doctors-status-filter"
          class="text-xs font-semibold text-text-muted select-none"
        >
          حالة التفعيل
        </label>
        <div
          class="relative w-full h-[42px] bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <select
            id="doctors-status-filter"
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
  </div>
</template>

<script setup>
import AppDropdown from '@/components/ui/AppDropdown.vue'

defineProps({
  searchQuery: { type: String, default: '' },
  specialtyFilter: { type: [Number, String, null], default: null },
  centerFilter: { type: [Number, String, null], default: null },
  statusFilter: { type: String, default: '' },
  specialties: { type: Array, default: () => [] },
  centers: { type: Array, default: () => [] },
})

defineEmits([
  'update:searchQuery',
  'update:specialtyFilter',
  'update:centerFilter',
  'update:statusFilter',
])
</script>
