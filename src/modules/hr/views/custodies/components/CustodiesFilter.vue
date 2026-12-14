<!-- src/modules/hr/views/custodies/components/CustodiesFilter.vue -->
<template>
  <div
    class="p-4 sm:p-5 bg-surface-header rounded-xl border border-surface-border border-t-4 border-t-primary shadow-sm text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
      <!-- 1. البحث السريع -->
      <div class="md:col-span-4 flex flex-col space-y-1">
        <label for="custody-search" class="text-[11px] font-bold text-text-secondary pr-1">
          البحث السريع
        </label>
        <div
          class="relative w-full h-[42px] bg-surface-section dark:bg-surface-ground/85 border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/70 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-2xs"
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
            id="custody-search"
            type="text"
            :value="searchQuery"
            @input="$emit('update:searchQuery', $event.target.value)"
            placeholder="كود العهدة، الاسم، الماركة، السيريال أو اللوحة..."
            class="block w-full h-full pr-9 pl-8 bg-transparent text-text-primary placeholder:text-text-muted/70 focus:outline-none text-xs font-semibold"
          />

          <button
            v-if="searchQuery"
            type="button"
            @click="$emit('update:searchQuery', '')"
            class="absolute left-2 p-1 text-text-muted hover:text-danger rounded-md transition-colors cursor-pointer"
            title="مسح البحث"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <!-- 2. التصنيف -->
      <div class="md:col-span-2">
        <AppDropdown
          id="custody-filter-category"
          label="التصنيف"
          :model-value="categoryFilter"
          @update:model-value="$emit('update:categoryFilter', $event)"
          :options="categoryOptions"
          option-label="name"
          option-value="id"
          placeholder="كل التصنيفات"
          :show-clear="true"
        />
      </div>

      <!-- 3. الحالة -->
      <div class="md:col-span-2">
        <AppDropdown
          id="custody-filter-status"
          label="الحالة التشغيلية"
          :model-value="statusFilter"
          @update:model-value="$emit('update:statusFilter', $event ?? '')"
          :options="CUSTODY_STATUS_OPTIONS"
          option-label="name"
          option-value="id"
          placeholder="كل الحالات"
        />
      </div>

      <!-- 4. الموظف -->
      <div class="md:col-span-2">
        <AppDropdown
          id="custody-filter-employee"
          label="الموظف المستلم"
          :model-value="employeeFilter"
          @update:model-value="$emit('update:employeeFilter', $event)"
          :options="employeeOptions"
          option-label="full_name"
          option-value="id"
          placeholder="جميع الموظفين"
          :filter="true"
          filter-placeholder="ابحث عن موظف..."
          :show-clear="true"
        />
      </div>

      <!-- 5. المصدر -->
      <div class="md:col-span-2">
        <AppDropdown
          id="custody-filter-source"
          label="مصدر العهدة"
          :model-value="sourceFilter"
          @update:model-value="$emit('update:sourceFilter', $event ?? '')"
          :options="CUSTODY_SOURCE_OPTIONS"
          option-label="name"
          option-value="id"
          placeholder="كل المصادر"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import { CUSTODY_STATUS_OPTIONS, CUSTODY_SOURCE_OPTIONS } from '../custodyConstants'

const props = defineProps({
  searchQuery: { type: String, default: '' },
  statusFilter: { type: String, default: '' },
  categoryFilter: { type: [Number, String, null], default: null },
  employeeFilter: { type: [Number, String, null], default: null },
  sourceFilter: { type: String, default: '' },
  categories: { type: Array, default: () => [] },
  employees: { type: Array, default: () => [] },
})

defineEmits([
  'update:searchQuery',
  'update:statusFilter',
  'update:categoryFilter',
  'update:employeeFilter',
  'update:sourceFilter',
])

const categoryOptions = computed(() => props.categories || [])
const employeeOptions = computed(() => props.employees || [])
</script>
