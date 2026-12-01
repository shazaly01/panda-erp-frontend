<!-- src/modules/sales/views/pos/components/PosTouchMenuWorkspace.vue -->
<template>
  <div class="flex-1 flex flex-col lg:flex-row min-h-0 p-3 gap-3 overflow-hidden" dir="rtl">
    <!-- =================================================== -->
    <!-- 1. المنطقة الرئيسية (يمين): خيارات الطلب + التصنيفات + شبكة الأصناف -->
    <!-- =================================================== -->
    <div class="flex-1 min-w-0 flex flex-col gap-3 min-h-0 overflow-hidden">
      <!-- شريط خيارات الطلب والبحث السريع -->
      <div
        class="bg-surface-section rounded-2xl border border-surface-border p-3 shadow-sm space-y-2.5 shrink-0"
      >
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <!-- أزرار نوع الطلب (تظهر فقط عند تفعيل enable_order_types) -->
          <div
            v-if="effectiveSettings.enable_order_types"
            class="flex items-center gap-1.5 flex-wrap"
          >
            <button
              v-for="opt in orderTypeOptions"
              :key="opt.value"
              type="button"
              :aria-pressed="orderType === opt.value"
              class="h-10 px-3.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer inline-flex items-center gap-1.5"
              :class="
                orderType === opt.value
                  ? 'border-primary bg-primary text-white shadow-sm'
                  : 'border-surface-border bg-surface-card text-text-secondary hover:border-primary/60 hover:text-text-primary'
              "
              @click="$emit('update:orderType', opt.value)"
            >
              <span>{{ opt.label }}</span>
            </button>
          </div>

          <!-- حقل رقم/اسم الطاولة (يظهر فقط عند تفعيل enable_tables) -->
          <div
            v-if="effectiveSettings.enable_tables"
            class="flex items-center gap-2 bg-surface-card border border-surface-border rounded-xl px-3 h-10 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
          >
            <span class="text-xs font-bold text-text-muted whitespace-nowrap">الطاولة:</span>
            <input
              type="text"
              :value="tableLabel"
              maxlength="50"
              placeholder="مثال: T-04 أو صالة 2"
              class="w-32 sm:w-36 bg-transparent text-xs font-black text-text-primary placeholder:text-text-muted placeholder:font-normal outline-none"
              @input="$emit('update:tableLabel', $event.target.value)"
            />
          </div>

          <!-- البحث السريع داخل المنيو + زر تحديث الكتالوج -->
          <div class="flex items-center gap-2 flex-1 min-w-[200px]">
            <div class="relative flex-1">
              <span
                class="absolute right-3 inset-y-0 flex items-center text-text-muted pointer-events-none"
              >
                <MagnifyingGlassIcon class="w-4 h-4" />
              </span>
              <input
                type="text"
                :value="catalogSearchQuery"
                placeholder="ابحث باسم الصنف في المنيو..."
                class="w-full h-10 pr-9 pl-8 rounded-xl bg-surface-card border border-surface-border text-xs font-bold text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                @input="$emit('update:catalogSearchQuery', $event.target.value)"
              />
              <button
                v-if="catalogSearchQuery"
                type="button"
                class="absolute left-2.5 inset-y-0 flex items-center text-text-muted hover:text-danger text-xs font-bold cursor-pointer"
                @click="$emit('update:catalogSearchQuery', '')"
              >
                ✕
              </button>
            </div>

            <button
              type="button"
              class="h-10 w-10 rounded-xl border border-surface-border bg-surface-card hover:border-primary text-text-secondary hover:text-primary flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="تحديث أصناف وأرصدة المنيو"
              :disabled="loadingCatalog"
              @click="$emit('reload-catalog')"
            >
              <ArrowPathIcon class="w-4 h-4" :class="{ 'animate-spin': loadingCatalog }" />
            </button>
          </div>
        </div>

        <!-- شريط تبويبات التصنيفات المعزولة -->
        <div class="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
          <button
            type="button"
            :aria-pressed="selectedCategoryId === null"
            class="h-9 px-4 rounded-xl border text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer shrink-0"
            :class="
              selectedCategoryId === null
                ? 'border-primary bg-primary/15 text-primary shadow-2xs'
                : 'border-surface-border bg-surface-ground text-text-secondary hover:border-primary/50 hover:text-text-primary'
            "
            @click="$emit('update:selectedCategoryId', null)"
          >
            الكل ({{ catalogProducts.length }})
          </button>

          <button
            v-for="cat in categories"
            :key="cat.id"
            type="button"
            :aria-pressed="selectedCategoryId === cat.id"
            class="h-9 px-4 rounded-xl border text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer shrink-0"
            :class="
              selectedCategoryId === cat.id
                ? 'border-primary bg-primary/15 text-primary shadow-2xs'
                : 'border-surface-border bg-surface-ground text-text-secondary hover:border-primary/50 hover:text-text-primary'
            "
            @click="$emit('update:selectedCategoryId', cat.id)"
          >
            {{ cat.name }}
          </button>
        </div>
      </div>

      <!-- شبكة بطاقات الأصناف اللمسية -->
      <div
        class="flex-1 min-h-0 overflow-y-auto bg-surface-section/60 rounded-2xl border border-surface-border p-3 custom-scrollbar"
      >
        <div
          v-if="loadingCatalog && filteredCatalogProducts.length === 0"
          class="h-full flex flex-col items-center justify-center gap-2 text-text-muted py-12"
        >
          <ArrowPathIcon class="w-8 h-8 text-primary animate-spin" />
          <p class="text-sm font-bold">جاري تحميل قائمة الأصناف...</p>
        </div>

        <div
          v-else-if="filteredCatalogProducts.length === 0"
          class="h-full flex flex-col items-center justify-center gap-2 text-text-muted py-12"
        >
          <Squares2X2Icon class="w-10 h-10 opacity-40" />
          <p class="text-sm font-bold text-text-secondary">لا توجد أصناف مطابقة في هذا التصنيف.</p>
        </div>

        <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
          <button
            v-for="product in filteredCatalogProducts"
            :key="product.id"
            type="button"
            class="group relative rounded-2xl border p-3.5 text-right transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] active:scale-[0.98]"
            :class="
              getProductQtyInCart(product.id) > 0
                ? 'bg-primary/5 border-primary ring-1 ring-primary/25 shadow-sm'
                : 'bg-surface-card border-surface-border hover:border-primary/70 hover:shadow-sm'
            "
            @click="$emit('add-product', product)"
          >
            <!-- شارة الكمية المضافة حالياً بالسلة -->
            <span
              v-if="getProductQtyInCart(product.id) > 0"
              class="absolute top-2 left-2 min-w-[24px] h-6 px-1.5 rounded-full bg-primary text-white text-xs font-mono font-black flex items-center justify-center shadow-sm"
            >
              {{ getProductQtyInCart(product.id) }}
            </span>

            <!-- اسم الصنف -->
            <div class="pl-6">
              <div class="text-sm font-extrabold text-text-primary line-clamp-2 leading-snug">
                {{ product.name }}
              </div>
              <div
                v-if="product.units?.[0]?.unit_name"
                class="text-[11px] text-text-muted mt-0.5 truncate"
              >
                {{ product.units[0].unit_name }}
              </div>
            </div>

            <!-- السعر والرصيد -->
            <div
              class="flex items-end justify-between gap-2 pt-2 border-t border-surface-border/60"
            >
              <span class="text-sm font-mono font-black text-primary">
                {{ formatCurrency(product.resolved_price ?? 0) }}
              </span>
              <span
                v-if="
                  product.available_quantity !== undefined && product.available_quantity !== null
                "
                class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-surface-ground text-text-muted"
              >
                {{ product.available_quantity }}
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- =================================================== -->
    <!-- 2. لوحة السلة الجانبية (يسار)                       -->
    <!-- =================================================== -->
    <aside
      class="w-full lg:w-[370px] xl:w-[400px] shrink-0 bg-surface-section rounded-2xl border border-surface-border shadow-sm flex flex-col overflow-hidden"
    >
      <!-- رأس السلة -->
      <div
        class="px-3.5 py-2.5 border-b border-surface-border bg-surface-header/60 flex items-center justify-between gap-2 shrink-0"
      >
        <div class="flex items-center gap-2">
          <ShoppingCartIcon class="w-4 h-4 text-primary" />
          <h2 class="text-sm font-black text-text-primary">الطلب الحالي</h2>
          <span
            class="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-mono font-black"
          >
            {{ cartItems.length }}
          </span>
        </div>

        <button
          v-if="cartItems.length > 0"
          type="button"
          class="text-xs font-bold text-text-muted hover:text-danger transition-colors cursor-pointer"
          @click="$emit('reset-cart')"
        >
          تفريغ السلة
        </button>
      </div>

      <!-- قائمة الأصناف في السلة -->
      <div
        class="flex-1 overflow-y-auto divide-y divide-surface-border/70 p-2.5 space-y-2 custom-scrollbar"
      >
        <div
          v-if="cartItems.length === 0"
          class="h-full flex flex-col items-center justify-center gap-2 text-text-muted py-12 text-center"
        >
          <ShoppingCartIcon class="w-10 h-10 opacity-35" />
          <p class="text-xs font-bold text-text-secondary">
            اضغط على أي صنف من المنيو لإضافته للطلب
          </p>
        </div>

        <div
          v-for="(item, index) in cartItems"
          :key="item.uid"
          class="p-2.5 rounded-xl bg-surface-card border border-surface-border/80 space-y-2 transition-all"
          :class="{ 'animate-flash-merge border-primary': item._flashing }"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-extrabold text-text-primary leading-snug">
                {{ item.product_name }}
              </div>
              <div class="text-[11px] text-text-muted font-mono mt-0.5">
                {{ formatCurrency(item.unit_price) }} × {{ item.quantity }}
              </div>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <span class="text-sm font-mono font-black text-primary">
                {{ formatCurrency(item.total_amount) }}
              </span>
              <button
                type="button"
                class="p-1 text-text-muted hover:text-danger rounded-lg transition-colors cursor-pointer"
                title="حذف الصنف"
                @click="$emit('remove-item', index)"
              >
                <TrashIcon class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2">
            <!-- تبديل الوحدة السريع إن تعددت الوحدات -->
            <select
              v-if="item.available_units && item.available_units.length > 1"
              :value="item.unit_id"
              class="h-8 px-2 rounded-lg bg-surface-ground border border-surface-border text-[11px] font-bold text-text-primary outline-none cursor-pointer max-w-[130px]"
              @change="$emit('update-unit', index, Number($event.target.value))"
            >
              <option
                v-for="u in item.available_units"
                :key="u.unit_id"
                :value="u.unit_id"
                class="bg-surface-section text-text-primary"
              >
                {{ u.unit_name }}
              </option>
            </select>
            <span v-else class="text-[11px] font-bold text-text-muted">
              {{ item.unit_name || 'وحدة' }}
            </span>

            <!-- أزرار التحكم بالكمية باللمس -->
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                class="w-8 h-8 rounded-lg border border-surface-border bg-surface-ground hover:border-primary text-text-primary font-black text-base flex items-center justify-center cursor-pointer active:scale-95"
                @click="$emit('decrement-qty', index)"
              >
                −
              </button>
              <span
                class="min-w-[32px] text-center font-mono font-black text-sm text-text-primary"
                :class="{ 'animate-qty-pop text-primary': item._popping }"
              >
                {{ item.quantity }}
              </span>
              <button
                type="button"
                class="w-8 h-8 rounded-lg border border-primary/40 bg-primary/10 hover:bg-primary hover:text-white text-primary font-black text-base flex items-center justify-center cursor-pointer active:scale-95 transition-colors"
                @click="$emit('increment-qty', index)"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- التسويات المالية (الخصم + الخدمة + التوصيل حسب الإعدادات) -->
      <div class="p-3 border-t border-surface-border bg-surface-ground/60 space-y-2.5 shrink-0">
        <div class="grid grid-cols-2 gap-2">
          <!-- الخصم -->
          <div
            class="flex items-center gap-1 bg-surface-card border border-surface-border rounded-lg px-2 h-8"
          >
            <span class="text-[11px] font-bold text-text-muted shrink-0">خصم:</span>
            <select
              :value="discountType"
              class="bg-transparent text-[11px] font-bold text-text-primary outline-none cursor-pointer"
              @change="$emit('update:discountType', $event.target.value)"
            >
              <option value="fixed" class="bg-surface-section">مبلغ</option>
              <option value="percentage" class="bg-surface-section">%</option>
            </select>
            <input
              type="number"
              min="0"
              step="0.01"
              :value="discountValue"
              class="w-full min-w-0 bg-transparent text-left font-mono font-bold text-xs text-danger outline-none"
              @input="$emit('update:discountValue', Number($event.target.value) || 0)"
            />
          </div>

          <!-- رسوم الخدمة (عند تفعيل enable_service_charge) -->
          <div
            v-if="effectiveSettings.enable_service_charge"
            class="flex items-center gap-1.5 bg-surface-card border border-surface-border rounded-lg px-2 h-8"
          >
            <span class="text-[11px] font-bold text-text-muted shrink-0">خدمة:</span>
            <input
              type="number"
              min="0"
              step="0.01"
              :value="serviceCharge"
              class="w-full min-w-0 bg-transparent text-left font-mono font-bold text-xs text-info outline-none"
              @input="$emit('update:serviceCharge', Number($event.target.value) || 0)"
            />
          </div>

          <!-- رسوم التوصيل (عند تفعيل enable_delivery_fee) -->
          <div
            v-if="effectiveSettings.enable_delivery_fee"
            class="flex items-center gap-1.5 bg-surface-card border border-surface-border rounded-lg px-2 h-8"
          >
            <span class="text-[11px] font-bold text-text-muted shrink-0">توصيل:</span>
            <input
              type="number"
              min="0"
              step="0.01"
              :value="deliveryFee"
              class="w-full min-w-0 bg-transparent text-left font-mono font-bold text-xs text-info outline-none"
              @input="$emit('update:deliveryFee', Number($event.target.value) || 0)"
            />
          </div>
        </div>

        <!-- الإجمالي النهائي -->
        <div
          class="px-3.5 py-2.5 rounded-xl bg-primary/10 border border-primary/35 flex items-center justify-between"
        >
          <span class="text-xs font-black text-primary">الإجمالي المستحق</span>
          <span class="text-xl font-mono font-black text-primary">
            {{ formatCurrency(grandTotal) }}
          </span>
        </div>

        <!-- أزرار التعليق والتحصيل -->
        <div class="grid grid-cols-12 gap-2">
          <AppButton
            variant="secondary"
            class="col-span-5"
            :disabled="cartItems.length === 0 || isSuspending || isCheckingOut"
            @click="$emit('suspend-cart')"
          >
            {{
              isSuspending
                ? 'جاري الحفظ...'
                : effectiveSettings.enable_tables
                  ? 'حفظ الطاولة'
                  : 'تعليق الطلب'
            }}
          </AppButton>

          <AppButton
            class="col-span-7"
            :disabled="cartItems.length === 0 || hasMinPriceViolation || isCheckingOut"
            @click="$emit('open-checkout')"
          >
            تحصيل وإغلاق (F9)
          </AppButton>
        </div>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import {
  ArrowPathIcon,
  MagnifyingGlassIcon,
  ShoppingCartIcon,
  Squares2X2Icon,
  TrashIcon,
} from '@heroicons/vue/24/outline'
import { formatCurrency } from '@/utils/formatters'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps({
  cartItems: { type: Array, required: true },
  effectiveSettings: { type: Object, required: true },
  categories: { type: Array, default: () => [] },
  catalogProducts: { type: Array, default: () => [] },
  filteredCatalogProducts: { type: Array, default: () => [] },
  selectedCategoryId: { type: [Number, String, null], default: null },
  catalogSearchQuery: { type: String, default: '' },
  loadingCatalog: { type: Boolean, default: false },
  orderType: { type: String, default: 'dine_in' },
  tableLabel: { type: String, default: '' },
  discountType: { type: String, default: 'fixed' },
  discountValue: { type: Number, default: 0 },
  serviceCharge: { type: Number, default: 0 },
  deliveryFee: { type: Number, default: 0 },
  grandTotal: { type: Number, default: 0 },
  hasMinPriceViolation: { type: Boolean, default: false },
  isSuspending: { type: Boolean, default: false },
  isCheckingOut: { type: Boolean, default: false },
  getProductQtyInCart: { type: Function, required: true },
})

const emit = defineEmits([
  'add-product',
  'increment-qty',
  'decrement-qty',
  'update-unit',
  'remove-item',
  'reset-cart',
  'suspend-cart',
  'open-checkout',
  'reload-catalog',
  'update:selectedCategoryId',
  'update:catalogSearchQuery',
  'update:orderType',
  'update:tableLabel',
  'update:discountType',
  'update:discountValue',
  'update:serviceCharge',
  'update:deliveryFee',
])

const orderTypeOptions = [
  { value: 'dine_in', label: 'صالة / محلي' },
  { value: 'takeaway', label: 'سفري' },
  { value: 'delivery', label: 'توصيل' },
]

const handleGlobalKeydown = (event) => {
  if (event.key === 'F9') {
    event.preventDefault()
    if (props.cartItems.length > 0 && !props.hasMinPriceViolation && !props.isCheckingOut) {
      emit('open-checkout')
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: rgb(var(--color-surface-border));
  border-radius: 20px;
}
</style>
