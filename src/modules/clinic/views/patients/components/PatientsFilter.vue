<!-- src/modules/clinic/views/patients/components/PatientsFilter.vue -->
<template>
  <div
    class="p-4 sm:p-5 bg-surface-header rounded-xl border border-surface-border border-t-4 border-t-primary shadow-sm text-right font-sans transition-colors duration-200 mb-4"
    dir="rtl"
  >
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
      <!-- 1. البحث السريع -->
      <div class="md:col-span-6 flex flex-col space-y-1">
        <label for="patients-search" class="text-[11px] font-bold text-text-secondary pr-1">
          البحث السريع (بالاسم، رقم الملف الطبي، أو رقم الهاتف)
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
            id="patients-search"
            type="text"
            :value="searchQuery"
            @input="$emit('update:searchQuery', $event.target.value)"
            placeholder="اكتب اسم المريض، رقم الملف (P-...)، أو رقم الهاتف..."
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

      <!-- 2. الجنس -->
      <div class="md:col-span-3 flex flex-col space-y-1.5">
        <label
          for="patients-gender-filter"
          class="text-xs font-semibold text-text-muted select-none"
        >
          الجنس
        </label>
        <div
          class="relative w-full h-[42px] bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <select
            id="patients-gender-filter"
            :value="genderFilter"
            @change="$emit('update:genderFilter', $event.target.value)"
            class="block w-full h-full pr-3 pl-7 bg-transparent text-text-primary focus:outline-none text-xs font-bold appearance-none cursor-pointer"
          >
            <option value="" class="bg-surface-section text-text-primary">الكل</option>
            <option value="male" class="bg-surface-section text-text-primary">ذكر</option>
            <option value="female" class="bg-surface-section text-text-primary">أنثى</option>
          </select>

          <span class="absolute left-2.5 text-text-muted pointer-events-none text-[10px]">▼</span>
        </div>
      </div>

      <!-- 3. فصيلة الدم -->
      <div class="md:col-span-3 flex flex-col space-y-1.5">
        <label
          for="patients-blood-filter"
          class="text-xs font-semibold text-text-muted select-none"
        >
          فصيلة الدم
        </label>
        <div
          class="relative w-full h-[42px] bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
        >
          <select
            id="patients-blood-filter"
            :value="bloodTypeFilter"
            @change="$emit('update:bloodTypeFilter', $event.target.value)"
            class="block w-full h-full pr-3 pl-7 bg-transparent text-text-primary focus:outline-none text-xs font-bold appearance-none cursor-pointer"
          >
            <option value="" class="bg-surface-section text-text-primary">كل الفصائل</option>
            <option
              v-for="bt in bloodTypes"
              :key="bt"
              :value="bt"
              class="bg-surface-section text-text-primary"
            >
              {{ bt }}
            </option>
          </select>

          <span class="absolute left-2.5 text-text-muted pointer-events-none text-[10px]">▼</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  searchQuery: { type: String, default: '' },
  genderFilter: { type: String, default: '' },
  bloodTypeFilter: { type: String, default: '' },
})

defineEmits(['update:searchQuery', 'update:genderFilter', 'update:bloodTypeFilter'])

const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
</script>
