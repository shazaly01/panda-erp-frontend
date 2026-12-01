<!-- src/modules/sales/views/terminals/components/PosTerminalsFilter.vue -->
<template>
  <div class="bg-surface-section p-4 rounded-xl border border-surface-border">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
      <!-- البحث بالاسم أو الكود -->
      <div class="md:col-span-4">
        <AppInput
          id="pos-terminal-search"
          label="بحث سريع"
          :model-value="searchQuery"
          placeholder="ابحث باسم نقطة البيع أو الكود..."
          @update:model-value="$emit('update:searchQuery', $event)"
        />
      </div>

      <!-- فلتر المستودع -->
      <div class="md:col-span-3">
        <AppDropdown
          id="pos-terminal-warehouse-filter"
          label="المستودع"
          :model-value="warehouseFilter"
          :options="warehouseOptions"
          option-label="name"
          option-value="id"
          placeholder="كل المستودعات"
          :loading="warehouseLoading"
          @update:model-value="$emit('update:warehouseFilter', $event ?? '')"
        />
      </div>

      <!-- فلتر وضع الكاشير -->
      <div class="md:col-span-3">
        <AppDropdown
          id="pos-terminal-ui-mode-filter"
          label="وضع الكاشير"
          :model-value="uiModeFilter"
          :options="uiModeOptions"
          option-label="name"
          option-value="id"
          placeholder="كل الأوضاع"
          :filter="false"
          @update:model-value="$emit('update:uiModeFilter', $event ?? '')"
        />
      </div>

      <!-- فلتر الحالة -->
      <div class="md:col-span-2">
        <AppDropdown
          id="pos-terminal-status-filter"
          label="الحالة"
          :model-value="statusFilter"
          :options="statusOptions"
          option-label="name"
          option-value="id"
          placeholder="كل الحالات"
          :filter="false"
          @update:model-value="$emit('update:statusFilter', $event ?? '')"
        />
      </div>
    </div>

    <!-- شريط مسح الفلاتر يظهر فقط عند وجود فلتر نشط -->
    <div
      v-if="hasActiveFilters"
      class="mt-3 pt-3 border-t border-surface-border/70 flex justify-end"
    >
      <button
        type="button"
        class="text-xs font-bold text-text-muted hover:text-primary transition-colors cursor-pointer"
        @click="$emit('reset')"
      >
        مسح الفلاتر وإظهار الكل
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useWarehouseStore } from '@/modules/inventory/stores/warehouseStore'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'

const props = defineProps({
  searchQuery: { type: String, default: '' },
  warehouseFilter: { type: [String, Number], default: '' },
  uiModeFilter: { type: String, default: '' },
  statusFilter: { type: [String, Number], default: '' },
})

defineEmits([
  'update:searchQuery',
  'update:warehouseFilter',
  'update:uiModeFilter',
  'update:statusFilter',
  'reset',
])

const warehouseStore = useWarehouseStore()
const { warehouses, loading: warehouseLoading } = storeToRefs(warehouseStore)

const warehouseOptions = computed(() => [
  { id: '', name: 'كل المستودعات' },
  ...(warehouses.value || []),
])

const uiModeOptions = [
  { id: '', name: 'كل الأوضاع' },
  { id: 'retail_barcode', name: 'سوبرماركت / باركود' },
  { id: 'touch_menu', name: 'مطعم / منيو لمس' },
]

const statusOptions = [
  { id: '', name: 'كل الحالات' },
  { id: '1', name: 'نشطة' },
  { id: '0', name: 'معطّلة' },
]

const hasActiveFilters = computed(() => {
  return Boolean(
    (props.searchQuery && props.searchQuery.trim() !== '') ||
      props.warehouseFilter !== '' ||
      props.uiModeFilter !== '' ||
      props.statusFilter !== '',
  )
})

onMounted(() => {
  if (!warehouses.value || warehouses.value.length === 0) {
    warehouseStore.fetchWarehouses({ per_page: 100 })
  }
})
</script>
س
