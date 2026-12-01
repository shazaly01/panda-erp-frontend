<!--src\modules\inventory\views\products\components\ProductsFilter.vue-->
<template>
  <div
    class="bg-surface-section p-4 rounded-2xl border border-surface-border mb-6 shadow-sm space-y-4"
  >
    <!-- شريط التبويبات السريعة للفرز حسب دور/طبيعة الصنف -->
    <div class="flex flex-wrap items-center gap-2 pb-3 border-b border-surface-border/60">
      <button
        v-for="tab in typeTabs"
        :key="tab.id"
        type="button"
        @click="$emit('update:typeFilter', tab.id)"
        class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-150 border"
        :class="
          typeFilter === tab.id
            ? 'bg-blue-600 dark:bg-sky-500 text-white border-blue-600 dark:border-sky-500 shadow-xs'
            : 'bg-surface-ground text-text-secondary border-surface-border hover:text-text-primary hover:bg-surface-border/40'
        "
      >
        {{ tab.name }}
      </button>
    </div>

    <!-- صف البحث النصي والتصنيف الشجري والحالة -->
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
      <!-- حقل البحث بالاسم أو SKU أو الباركود -->
      <div class="md:col-span-5">
        <AppInput
          id="products-search"
          :model-value="searchQuery"
          placeholder="ابحث باسم الصنف، كود SKU، أو الباركود..."
          @update:model-value="$emit('update:searchQuery', $event)"
          clearable
        />
      </div>

      <!-- فلتر التصنيف بالمسار الشجري الكامل -->
      <div class="md:col-span-5">
        <AppDropdown
          id="products-category-filter"
          :model-value="categoryFilter"
          :options="categoryOptions"
          option-label="label"
          option-value="id"
          placeholder="كل التصنيفات والأقسام"
          @update:model-value="$emit('update:categoryFilter', $event)"
        />
      </div>

      <!-- فلتر الحالة -->
      <div class="md:col-span-2">
        <AppDropdown
          id="products-status-filter"
          :model-value="statusFilter"
          :options="[
            { id: '', name: 'كل الحالات' },
            { id: '1', name: 'نشط' },
            { id: '0', name: 'موقوف' },
          ]"
          placeholder="كل الحالات"
          @update:model-value="$emit('update:statusFilter', $event)"
        />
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
  categoryFilter: { type: [String, Number], default: '' },
  typeFilter: { type: String, default: '' },
  statusFilter: { type: String, default: '' },
  categories: { type: Array, default: () => [] },
})

defineEmits([
  'update:searchQuery',
  'update:categoryFilter',
  'update:typeFilter',
  'update:statusFilter',
])

const typeTabs = [
  { id: '', name: 'الكل' },
  { id: 'storable', name: 'أصناف تجارية' },
  { id: 'composite', name: 'أصناف مُحضّرة / وجبات' },
  { id: 'raw_material', name: 'مواد خام ومستلزمات' },
  { id: 'service', name: 'خدمات' },
]

// تجهيز خيارات التصنيفات بالمسار الشجري الكامل لتسهيل اختيار القسم الرئيسي أو الفرعي
const categoryOptions = computed(() => [
  { id: '', label: 'كل التصنيفات والأقسام' },
  ...(props.categories || []).map((category) => ({
    ...category,
    label: category.full_path || category.name,
  })),
])
</script>
