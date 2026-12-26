<!-- src/modules/clinic/views/medical-records/components/MedicalRecordsFilter.vue -->
<template>
  <div
    class="p-4 sm:p-5 bg-surface-header rounded-xl border border-surface-border border-t-4 border-t-primary shadow-sm text-right font-sans transition-colors duration-200 mb-4 space-y-3"
    dir="rtl"
  >
    <!-- الصف العلوي: تبويبات حالة الاعتماد السريعة + زر مسح الفلاتر -->
    <div
      class="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-surface-border/60"
    >
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-[11px] font-bold text-text-secondary ml-1">حالة الاعتماد:</span>

        <button
          v-for="tab in verificationTabs"
          :key="tab.value"
          type="button"
          :aria-pressed="statusFilter === tab.value"
          @click="$emit('update:statusFilter', tab.value)"
          class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
          :class="
            statusFilter === tab.value
              ? 'bg-primary text-white border-primary shadow-xs'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50 hover:text-text-primary'
          "
        >
          {{ tab.label }}
        </button>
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

    <!-- الصف السفلي: البحث النصي + التصنيف + المركز الصحي + الطبيب -->
    <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
      <!-- 1. البحث السريع -->
      <div class="md:col-span-4 flex flex-col space-y-1">
        <label for="records-search" class="text-[11px] font-bold text-text-secondary pr-1">
          البحث السريع (عنوان المستند، اسم المريض، أو رقم الملف)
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
            id="records-search"
            type="text"
            :value="searchQuery"
            @input="$emit('update:searchQuery', $event.target.value)"
            placeholder="ابحث بعنوان التحليل، اسم المريض، أو رقم الملف..."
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

      <!-- 2. نوع المستند الطبي -->
      <div class="md:col-span-2 flex flex-col space-y-1.5">
        <label
          for="records-category-filter"
          class="text-xs font-semibold text-text-muted select-none"
        >
          نوع المستند
        </label>
        <div
          class="relative w-full h-[42px] bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <select
            id="records-category-filter"
            :value="categoryFilter"
            @change="$emit('update:categoryFilter', $event.target.value)"
            class="block w-full h-full pr-3 pl-7 bg-transparent text-text-primary focus:outline-none text-xs font-bold appearance-none cursor-pointer"
          >
            <option value="" class="bg-surface-section text-text-primary">كل الأنواع</option>
            <option
              v-for="cat in categoryOptions"
              :key="cat.value"
              :value="cat.value"
              class="bg-surface-section text-text-primary"
            >
              {{ cat.label }}
            </option>
          </select>

          <span class="absolute left-2.5 text-text-muted pointer-events-none text-[10px]">▼</span>
        </div>
      </div>

      <!-- 3. المركز الصحي -->
      <div class="md:col-span-3 flex flex-col">
        <AppDropdown
          id="records-center-filter"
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

      <!-- 4. الطبيب المعالج -->
      <div class="md:col-span-3 flex flex-col">
        <AppDropdown
          id="records-doctor-filter"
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
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'

const props = defineProps({
  searchQuery: { type: String, default: '' },
  categoryFilter: { type: String, default: '' },
  statusFilter: { type: String, default: '' },
  centerFilter: { type: [Number, String, null], default: null },
  doctorFilter: { type: [Number, String, null], default: null },
  centers: { type: Array, default: () => [] },
  doctors: { type: Array, default: () => [] },
})

defineEmits([
  'update:searchQuery',
  'update:categoryFilter',
  'update:statusFilter',
  'update:centerFilter',
  'update:doctorFilter',
  'reset-filters',
])

const verificationTabs = [
  { value: '', label: 'كل المستندات' },
  { value: 'pending', label: 'بانتظار المراجعة' },
  { value: 'approved', label: 'معتمد' },
  { value: 'rejected', label: 'مرفوض' },
]

const categoryOptions = [
  { value: 'lab', label: 'تحليل مخبري' },
  { value: 'radiology', label: 'أشعة / تصوير طبي' },
  { value: 'prescription', label: 'روشتة / وصفة طبية' },
  { value: 'report', label: 'تقرير طبي' },
  { value: 'visit_card', label: 'كرت الزيارة' },
  { value: 'other', label: 'مرفق آخر' },
]

const hasActiveFilters = computed(() =>
  Boolean(
    props.searchQuery.trim() !== '' ||
      props.categoryFilter !== '' ||
      props.statusFilter !== '' ||
      props.centerFilter ||
      props.doctorFilter,
  ),
)
</script>
