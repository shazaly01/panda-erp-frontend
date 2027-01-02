<!-- src/modules/studies/views/prices/PriceHistoryDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    :title="`سجل أسعار ${item.name}`"
    size="2xl"
    @update:model-value="$emit('close')"
  >
    <div dir="rtl">
      <p v-if="!loading && !items.length" class="py-8 text-center text-sm text-text-muted">
        لا توجد أسعار مسجلة.
      </p>
      <ul v-else class="divide-y divide-surface-border rounded-lg border border-surface-border">
        <li
          v-for="price in items"
          :key="price.id"
          class="flex items-center justify-between gap-4 px-4 py-2.5"
        >
          <div>
            <p class="text-sm font-bold text-text-primary">
              {{ formatCurrency(price.recorded_price) }}
              <AppBadge v-if="price.recorded_status === 'trial'" variant="warning" size="xs">
                تجريبي
              </AppBadge>
            </p>
            <p class="text-xs text-text-muted">
              {{ price.type_label }} · {{ price.region_name }}
              <template v-if="price.supplier_name"> · {{ price.supplier_name }}</template>
            </p>
            <p v-if="price.note" class="text-xs text-text-secondary">{{ price.note }}</p>
          </div>
          <div class="flex items-center gap-4">
            <span class="text-xs text-text-secondary">{{ formatDate(price.price_date) }}</span>
            <button
              v-if="canManage"
              type="button"
              class="text-xs font-bold text-danger hover:underline"
              @click="deleting = price"
            >
              حذف
            </button>
          </div>
        </li>
      </ul>
      <AppPagination :meta="meta" @page-change="load" />
    </div>
  </AppDialog>

  <ConfirmDialog
    v-if="deleting"
    title="حذف السعر"
    :message="`حذف ${formatCurrency(deleting.recorded_price)}؟ يعود السعر السابق له سارياً.`"
    :action="() => service.remove(deleting.id)"
    @close="deleting = null"
    @done="finishDelete"
  />
</template>

<script setup>
import { onMounted, ref } from 'vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import ConfirmDialog from '@/modules/studies/components/ConfirmDialog.vue'
import { usePagedList } from '@/composables/usePagedList'
import { formatCurrency, formatDate } from '@/utils/formatters'
import service from '@/modules/studies/services/prices.service'

const props = defineProps({
  item: { type: Object, required: true }, // { id, name }
  canManage: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'changed'])

const deleting = ref(null)
const { items, meta, loading, load, reload } = usePagedList(({ page }) =>
  service.history(props.item.id, page),
)
onMounted(() => load())

const finishDelete = () => {
  deleting.value = null
  emit('changed')
  reload()
}
</script>
