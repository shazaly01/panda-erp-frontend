<!-- src/modules/sales/views/pos/components/SuspendedOrdersDrawer.vue -->
<template>
  <Teleport to="body">
    <Transition name="drawer-fade">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
        dir="rtl"
        @click.self="close"
      >
        <div
          class="w-full max-w-md h-full bg-surface-section border-r border-surface-border shadow-2xl flex flex-col overflow-hidden"
        >
          <!-- رأس الدرج -->
          <div
            class="px-4 py-3.5 bg-surface-header border-b border-surface-border flex items-center justify-between gap-2 shrink-0"
          >
            <div class="flex items-center gap-2">
              <InboxStackIcon class="w-5 h-5 text-primary" />
              <div>
                <h2 class="text-sm font-black text-text-primary">
                  {{ isTouchMenu ? 'الطاولات المفتوحة والطلبات المعلّقة' : 'السلال المعلّقة' }}
                </h2>
                <p class="text-[11px] text-text-muted">
                  مسودات الوردية الحالية ({{ orders.length }})<template v-if="beforeOffers">
                    · المبالغ قبل العروض</template
                  >
                </p>
              </div>
            </div>

            <div class="flex items-center gap-1.5">
              <button
                type="button"
                class="p-1.5 rounded-lg border border-surface-border bg-surface-card hover:border-primary text-text-secondary hover:text-primary transition-colors cursor-pointer"
                title="تحديث القائمة"
                :disabled="loading"
                @click="$emit('refresh')"
              >
                <ArrowPathIcon class="w-4 h-4" :class="{ 'animate-spin': loading }" />
              </button>

              <button
                type="button"
                class="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-ground transition-colors cursor-pointer"
                title="إغلاق (Esc)"
                @click="close"
              >
                <XMarkIcon class="w-5 h-5" />
              </button>
            </div>
          </div>

          <!-- شريط البحث داخل الطلبات المعلّقة -->
          <div
            v-if="orders.length > 0"
            class="p-3 border-b border-surface-border bg-surface-ground/50 shrink-0"
          >
            <input
              v-model="filterQuery"
              type="text"
              placeholder="بحث برقم الطاولة، رقم الفاتورة، أو العميل..."
              class="w-full h-9 px-3 rounded-xl bg-surface-card border border-surface-border text-xs font-bold text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
            />
          </div>

          <!-- محتوى القائمة -->
          <div class="flex-1 overflow-y-auto p-3 space-y-2.5">
            <div
              v-if="loading && orders.length === 0"
              class="py-16 text-center text-xs text-text-muted space-y-2"
            >
              <ArrowPathIcon class="w-7 h-7 text-primary mx-auto animate-spin" />
              <p class="font-bold">جاري تحميل الطلبات المعلّقة...</p>
            </div>

            <div
              v-else-if="filteredOrders.length === 0"
              class="py-16 text-center text-text-muted space-y-2"
            >
              <InboxStackIcon class="w-10 h-10 mx-auto opacity-35" />
              <p class="text-sm font-bold text-text-secondary">
                {{
                  orders.length === 0
                    ? 'لا توجد سلال معلّقة أو طاولات مفتوحة حالياً'
                    : 'لا توجد نتائج مطابقة للبحث'
                }}
              </p>
            </div>

            <div
              v-for="order in filteredOrders"
              :key="order.id"
              class="rounded-2xl border p-3.5 transition-all space-y-3"
              :class="
                order.id === activeDraftId
                  ? 'bg-primary/5 border-primary ring-1 ring-primary/25'
                  : 'bg-surface-card border-surface-border hover:border-primary/50'
              "
            >
              <!-- الصف العلوي: الطاولة / رقم المسودة + الإجمالي -->
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0 space-y-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span
                      v-if="order.table_label"
                      class="px-2 py-0.5 rounded-lg bg-primary text-white text-xs font-black"
                    >
                      طاولة {{ order.table_label }}
                    </span>
                    <span class="font-mono font-extrabold text-xs text-text-primary">
                      {{ order.invoice_number || `#${order.id}` }}
                    </span>
                    <AppBadge v-if="order.id === activeDraftId" variant="warning" size="xs" pill>
                      قيد التعديل الآن
                    </AppBadge>
                  </div>

                  <div class="flex items-center gap-2 flex-wrap text-[11px] text-text-muted">
                    <AppBadge :variant="getOrderTypeVariant(order.order_type)" size="xs" pill>
                      {{ getOrderTypeLabel(order.order_type) }}
                    </AppBadge>
                    <span v-if="order.created_at" class="font-mono">
                      {{ formatTime(order.created_at) }}
                    </span>
                    <span v-if="Array.isArray(order.items) && order.items.length > 0">
                      • {{ order.items.length }} صنف
                    </span>
                  </div>
                </div>

                <div class="text-left shrink-0">
                  <div class="text-base font-mono font-black text-primary">
                    {{ formatCurrency(order.total_amount || 0) }}
                  </div>
                </div>
              </div>

              <!-- بيانات العميل والملاحظات إن وجدت -->
              <div
                v-if="order.customer_name_text || order.partner?.name || order.notes"
                class="text-[11px] text-text-secondary bg-surface-ground/70 rounded-lg px-2.5 py-1.5 space-y-0.5"
              >
                <div v-if="order.customer_name_text || order.partner?.name" class="font-bold">
                  العميل: {{ order.customer_name_text || order.partner?.name }}
                </div>
                <div v-if="order.notes" class="text-text-muted truncate">
                  ملاحظة: {{ order.notes }}
                </div>
              </div>

              <!-- أزرار الإجراءات -->
              <div class="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  class="flex-1 h-9 px-3 rounded-xl border border-surface-border bg-surface-ground hover:border-primary hover:text-primary text-xs font-extrabold text-text-primary transition-colors cursor-pointer"
                  @click="$emit('resume', order)"
                >
                  استدعاء للتعديل
                </button>

                <button
                  type="button"
                  class="flex-1 h-9 px-3 rounded-xl bg-primary hover:bg-primary-dark text-white text-xs font-extrabold transition-colors cursor-pointer shadow-2xs"
                  @click="$emit('checkout', order)"
                >
                  تحصيل الآن
                </button>

                <button
                  type="button"
                  class="h-9 w-9 rounded-xl border border-danger/30 bg-danger/10 text-danger hover:bg-danger hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="حذف الطلب المعلّق"
                  @click="askDelete(order)"
                >
                  <TrashIcon class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- نافذة تأكيد حذف الطلب المعلّق -->
    <AppConfirmDialog
      v-model="isDeleteConfirmOpen"
      title="تأكيد حذف الطلب المعلّق"
      :message="`هل أنت متأكد من حذف ${orderToDelete?.table_label ? 'طاولة ' + orderToDelete.table_label : 'السلة المعلّقة ' + (orderToDelete?.invoice_number || '')}؟`"
      confirm-text="نعم، حذف"
      confirm-variant="danger"
      @confirmed="confirmDelete"
    />
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { ArrowPathIcon, InboxStackIcon, TrashIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { formatCurrency } from '@/utils/formatters'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  orders: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  activeDraftId: { type: [Number, String], default: null },
  isTouchMenu: { type: Boolean, default: false },
  beforeOffers: { type: Boolean, default: false }, // تُحفظ بسعرها الأصلي، ويُحسب العرض عند التحصيل
})

const emit = defineEmits(['update:modelValue', 'refresh', 'resume', 'checkout', 'delete'])

const filterQuery = ref('')
const isDeleteConfirmOpen = ref(false)
const orderToDelete = ref(null)

const filteredOrders = computed(() => {
  const q = filterQuery.value.trim().toLowerCase()
  if (!q) return props.orders
  return props.orders.filter((order) => {
    const table = (order.table_label || '').toLowerCase()
    const num = (order.invoice_number || '').toLowerCase()
    const custText = (order.customer_name_text || '').toLowerCase()
    const partnerName = (order.partner?.name || '').toLowerCase()
    return table.includes(q) || num.includes(q) || custText.includes(q) || partnerName.includes(q)
  })
})

const orderTypeLabels = {
  standard: 'بيع مباشر',
  dine_in: 'صالة / محلي',
  takeaway: 'سفري',
  delivery: 'توصيل',
}

const getOrderTypeLabel = (type) => orderTypeLabels[type] || 'طلب'

const getOrderTypeVariant = (type) => {
  if (type === 'dine_in') return 'primary'
  if (type === 'delivery') return 'info'
  if (type === 'takeaway') return 'warning'
  return 'neutral'
}

const formatTime = (isoString) => {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

const close = () => {
  emit('update:modelValue', false)
}

const askDelete = (order) => {
  orderToDelete.value = order
  isDeleteConfirmOpen.value = true
}

const confirmDelete = () => {
  if (orderToDelete.value) {
    emit('delete', orderToDelete.value)
  }
  isDeleteConfirmOpen.value = false
  orderToDelete.value = null
}

const handleKeydown = (event) => {
  if (event.key === 'Escape' && props.modelValue && !isDeleteConfirmOpen.value) {
    close()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 0.2s ease;
}
.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}
</style>
