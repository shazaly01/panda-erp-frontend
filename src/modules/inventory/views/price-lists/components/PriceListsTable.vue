<!-- src/modules/inventory/views/price-lists/components/PriceListsTable.vue -->
<template>
  <AppCard>
    <AppTable :headers="tableHeaders" :items="priceLists" :is-loading="loading">
      <!-- 1. اسم قائمة الأسعار والرمز والشارة الافتراضية -->
      <template #cell-price_list_info="{ item }">
        <div class="flex flex-wrap items-center gap-2 py-1 text-right" dir="rtl">
          <span class="font-bold text-xs sm:text-sm text-text-primary">
            {{ item.name }}
          </span>
          <AppBadge v-if="item.code" variant="primary" size="sm" class="font-mono tracking-wider">
            {{ item.code }}
          </AppBadge>
          <span
            v-if="item.is_default"
            class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30"
          >
            افتراضية
          </span>
        </div>
      </template>

      <!-- 2. العملة -->
      <template #cell-currency="{ item }">
        <div class="flex items-center justify-center gap-1.5 text-right" dir="rtl">
          <span class="text-xs font-bold text-text-primary">
            {{ item.currency?.name || '—' }}
          </span>
          <span
            v-if="item.currency?.symbol || item.currency?.code"
            class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-surface-header text-text-secondary border border-surface-border"
          >
            {{ item.currency?.symbol || item.currency?.code }}
          </span>
        </div>
      </template>

      <!-- 3. حالة قائمة الأسعار -->
      <template #cell-status="{ item }">
        <div class="flex justify-center items-center" dir="rtl">
          <AppBadge :variant="item.is_active ? 'success' : 'danger'" size="xs" pill>
            {{ item.is_active ? 'نشط' : 'موقوف' }}
          </AppBadge>
        </div>
      </template>

      <!-- 4. الإجراءات -->
      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end space-x-1 space-x-reverse" @click.stop>
          <button
            v-if="authStore.can('inventory.price_lists.update')"
            @click="$emit('edit', item)"
            class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
            title="تعديل قائمة الأسعار"
            type="button"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>

          <button
            v-if="authStore.can('inventory.price_lists.delete')"
            @click="$emit('delete', item)"
            class="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
            title="حذف قائمة الأسعار"
            type="button"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </template>
    </AppTable>

    <AppPagination :meta="pagination" @page-change="$emit('page-change', $event)" />
  </AppCard>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

defineProps({
  priceLists: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
})

defineEmits(['page-change', 'edit', 'delete'])

const authStore = useAuthStore()

const tableHeaders = computed(() => [
  { key: 'price_list_info', label: 'قائمة الأسعار والرمز', class: 'min-w-[220px]' },
  { key: 'currency', label: 'العملة', class: 'min-w-[140px] text-center' },
  { key: 'status', label: 'الحالة', class: 'min-w-[120px] text-center' },
  { key: 'actions', label: 'إجراءات', class: 'text-left min-w-[110px]' },
])
</script>
