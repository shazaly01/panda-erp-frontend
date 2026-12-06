<!--src\modules\inventory\views\products\components\ProductsTable.vue-->
<template>
  <AppCard class="overflow-hidden">
    <AppTable
      :headers="tableHeaders"
      :items="products"
      :is-loading="loading"
      :row-clickable="canQuickEdit"
      @row-click="handleRowClick"
    >
      <!-- الخلية الأولى: صورة الصنف وبياناته والـ SKU وطبيعته ونطاق تداوله -->
      <template #cell-product_info="{ item }">
        <div class="py-1 flex items-center gap-3">
          <!-- الصورة المصغرة للصنف -->
          <button
            v-if="item.image_url"
            type="button"
            @click.stop="openImagePreview(item.image_url)"
            class="w-11 h-11 rounded-lg overflow-hidden border border-surface-border bg-surface-card shrink-0 cursor-pointer hover:ring-2 hover:ring-primary/40 transition-all shadow-2xs"
            title="اضغط لمعاينة صورة الصنف"
          >
            <img
              :src="item.image_url"
              :alt="item.name"
              class="w-full h-full object-cover"
              loading="lazy"
            />
          </button>
          <div
            v-else
            class="w-11 h-11 rounded-lg border border-surface-border/80 bg-surface-ground/80 flex items-center justify-center text-text-muted/55 shrink-0"
            title="لا توجد صورة لهذا الصنف"
          >
            <svg
              class="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="1.75"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>

          <div class="min-w-0 flex-1 space-y-1">
            <div class="font-bold text-sm text-text-primary truncate">
              {{ item.name }}
            </div>

            <!-- عرض الأسماء البديلة إن وجدت -->
            <div v-if="item.aliases" class="text-xs text-text-muted flex items-center gap-1.5">
              <span
                class="px-1.5 py-0.5 rounded bg-surface-border/60 text-text-secondary font-medium text-[10px]"
              >
                بدائل:
              </span>
              <span class="truncate max-w-[240px]" :title="item.aliases">
                {{ item.aliases }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
              <span
                v-if="item.sku"
                class="text-[11px] font-mono font-semibold text-blue-600 dark:text-sky-400 bg-blue-50 dark:bg-sky-500/10 px-2 py-0.5 rounded"
              >
                {{ item.sku }}
              </span>

              <span
                class="text-[11px] font-semibold px-2 py-0.5 rounded border"
                :class="getTypeBadgeClass(item.type)"
              >
                {{ getTypeLabel(item.type) }}
              </span>

              <span
                v-if="getTradeScopeBadge(item)"
                class="text-[10px] font-semibold px-2 py-0.5 rounded border"
                :class="getTradeScopeBadge(item).class"
              >
                {{ getTradeScopeBadge(item).label }}
              </span>
            </div>
          </div>
        </div>
      </template>

      <!-- القسم / التصنيف -->
      <template #cell-category="{ item }">
        <span
          class="text-xs font-medium text-text-secondary bg-surface-ground px-2.5 py-1 rounded-lg border border-surface-border inline-block"
        >
          {{ item.category_name || item.category?.name || 'غير محدد' }}
        </span>
      </template>

      <!-- سعر البيع المباشر -->
      <template #cell-sale_price="{ item }">
        <div v-if="item.can_be_sold ?? item.type !== 'raw_material'">
          <span
            class="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-400 whitespace-nowrap"
          >
            {{ formatCurrency(getBaseSalePrice(item)) }}
          </span>
          <span v-if="getBaseUnitName(item)" class="block text-[11px] text-text-muted">
            لكل {{ getBaseUnitName(item) }}
          </span>
        </div>
        <span v-else class="text-xs text-text-muted italic"> غير مخصص للبيع </span>
      </template>

      <!-- التكلفة -->
      <template #cell-cost_price="{ item }">
        <span class="font-mono font-semibold text-sm text-text-primary whitespace-nowrap">
          {{ formatCurrency(item.cost_price ?? 0) }}
        </span>
      </template>

      <!-- الرصيد المتاح -->
      <template #cell-current_stock="{ item }">
        <span v-if="item.type === 'service'" class="text-xs text-text-muted italic"> خدمة </span>

        <span
          v-else-if="item.inventory_policy === 'auto_deduct_bom_on_sale'"
          class="text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-lg border border-indigo-200 dark:border-indigo-500/20 inline-block"
        >
          حسب المكونات
        </span>

        <div v-else class="space-y-0.5">
          <div class="flex items-baseline gap-1">
            <span
              class="font-mono font-bold text-sm"
              :class="
                getAvailableStock(item) > 0
                  ? 'text-text-primary'
                  : 'text-rose-600 dark:text-rose-400'
              "
            >
              {{ formatQuantity(getAvailableStock(item)) }}
            </span>
            <span v-if="getBaseUnitName(item)" class="text-[11px] text-text-muted">
              {{ getBaseUnitName(item) }}
            </span>
          </div>

          <div
            v-if="
              item.tracking_type === 'by_weight_serial' &&
              item.cylinders_count !== null &&
              item.cylinders_count !== undefined
            "
            class="text-[11px] text-sky-600 dark:text-sky-400 font-medium"
          >
            {{ item.cylinders_count }} أسطوانة
          </div>
        </div>
      </template>

      <!-- الحالة -->
      <template #cell-status="{ item }">
        <span
          class="px-2.5 py-0.5 text-[11px] font-bold rounded-full border flex items-center w-fit gap-1.5"
          :class="
            item.is_active
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400'
              : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400'
          "
        >
          <span
            class="w-1.5 h-1.5 rounded-full"
            :class="item.is_active ? 'bg-emerald-500' : 'bg-rose-500'"
          ></span>
          {{ item.is_active ? 'نشط' : 'موقوف' }}
        </span>
      </template>

      <!-- الإجراءات (مربوطة بأسماء صلاحيات Spatie المطابقة للـ Seeder) -->
      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end space-x-1 space-x-reverse">
          <button
            v-if="authStore.can('inventory.products.update')"
            @click.stop="$emit('edit-image', item)"
            class="p-1.5 text-amber-600 dark:text-amber-400 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-500/10 rounded-lg transition-colors"
            title="تعديل صورة الصنف"
            type="button"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </button>

          <button
            v-if="authStore.can('inventory.products.update')"
            @click.stop="$emit('edit', item)"
            class="p-1.5 text-blue-600 dark:text-sky-400 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-sky-500/10 rounded-lg transition-colors"
            title="تعديل كامل للصنف"
            type="button"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>

          <button
            v-if="authStore.can('inventory.products.delete')"
            @click.stop="$emit('delete', item)"
            class="p-1.5 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors"
            title="حذف الصنف"
            type="button"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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

    <ImagePreviewModal v-model="isPreviewOpen" :image-url="previewImageUrl" />
  </AppCard>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { formatCurrency } from '@/utils/formatters'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import ImagePreviewModal from '@/components/ui/ImagePreviewModal.vue'

defineProps({
  products: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['page-change', 'quick-edit', 'edit-image', 'edit', 'delete'])

const authStore = useAuthStore()

const isPreviewOpen = ref(false)
const previewImageUrl = ref(null)

const openImagePreview = (url) => {
  if (!url) return
  previewImageUrl.value = url
  isPreviewOpen.value = true
}

const canQuickEdit = computed(() => authStore.can('inventory.products.update'))

const handleRowClick = (item) => {
  if (!canQuickEdit.value) return
  emit('quick-edit', item)
}

const tableHeaders = computed(() => [
  { key: 'product_info', label: 'الصنف والطبيعة', class: 'min-w-[260px]' },
  { key: 'category', label: 'التصنيف', class: 'min-w-[130px]' },
  { key: 'sale_price', label: 'سعر البيع', class: 'min-w-[130px]' },
  { key: 'cost_price', label: 'التكلفة', class: 'min-w-[120px]' },
  { key: 'current_stock', label: 'الرصيد المتاح', class: 'min-w-[120px]' },
  { key: 'status', label: 'الحالة', class: 'min-w-[95px]' },
  { key: 'actions', label: 'إجراءات', class: 'text-left min-w-[125px]' },
])

const getBaseUnit = (item) => {
  if (!Array.isArray(item.units) || item.units.length === 0) return null
  return item.units.find((u) => u.is_base_unit) || item.units[0]
}

const getBaseUnitName = (item) => {
  const unit = getBaseUnit(item)
  return unit?.unit_name || unit?.unit?.name || ''
}

const getBaseSalePrice = (item) => {
  const unit = getBaseUnit(item)
  if (!unit || !Array.isArray(unit.prices) || unit.prices.length === 0) return 0
  return Number(unit.prices[0]?.price || 0)
}

const getAvailableStock = (item) => {
  return Number(item.current_stock ?? item.stock ?? 0)
}

const formatQuantity = (value) => {
  const num = Number(value || 0)
  return Number.isInteger(num) ? String(num) : Number(num.toFixed(2)).toString()
}

const getTypeLabel = (type) => {
  const map = {
    storable: 'صنف تجاري',
    raw_material: 'مادة خام',
    composite: 'صنف مُحضّر',
    service: 'خدمة',
  }
  return map[type] || type
}

const getTypeBadgeClass = (type) => {
  const map = {
    storable:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-500/10 dark:text-slate-300 dark:border-slate-500/20',
    composite:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-300 dark:border-purple-500/20',
    raw_material:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20',
    service:
      'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-500/10 dark:text-cyan-300 dark:border-cyan-500/20',
  }
  return map[type] || map.storable
}

const getTradeScopeBadge = (item) => {
  const canSell = item.can_be_sold ?? item.type !== 'raw_material'
  const canBuy = item.can_be_purchased ?? item.type !== 'composite'

  if (!canSell && canBuy) {
    return {
      label: 'للشراء والتشغيل فقط',
      class:
        'bg-amber-50/70 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20',
    }
  }

  if (canSell && !canBuy) {
    return {
      label: 'للبيع فقط',
      class:
        'bg-emerald-50/70 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20',
    }
  }

  if (!canSell && !canBuy) {
    return {
      label: 'موقوف التداول',
      class:
        'bg-rose-50/70 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20',
    }
  }

  return null
}
</script>
