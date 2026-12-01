<!-- src/modules/sales/views/pos/components/PosRetailWorkspace.vue -->
<template>
  <div class="flex-1 flex flex-col min-h-0 p-3 gap-3 overflow-hidden" dir="rtl">
    <!-- 1. شريط مسح الباركود والبحث الفوري الدائم -->
    <div
      class="bg-surface-section rounded-xl border border-primary/40 p-2.5 shadow-sm flex flex-wrap items-center gap-2.5 shrink-0"
    >
      <div class="relative flex-1 min-w-[260px]">
        <span class="absolute right-3 inset-y-0 flex items-center text-primary pointer-events-none">
          <QrCodeIcon class="w-5 h-5" />
        </span>

        <input
          ref="barcodeInputRef"
          v-model="scanQuery"
          type="text"
          autocomplete="off"
          placeholder="امسح الباركود أو اكتب اسم الصنف (مثال: 3*باركود) ثم اضغط Enter..."
          class="w-full h-11 pr-10 pl-24 rounded-xl bg-surface-card border border-surface-border text-text-primary text-sm font-bold placeholder:text-text-muted placeholder:font-normal focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25 transition-all"
          @input="handleSearchInput"
          @keydown="handleSearchKeydown"
          @blur="closeDropdownDelayed"
        />

        <div class="absolute left-2.5 inset-y-0 flex items-center gap-1.5">
          <span v-if="searchingProducts" class="text-[11px] font-bold text-primary animate-pulse">
            بحث...
          </span>
          <kbd
            class="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-surface-ground border border-surface-border text-text-muted"
          >
            F2
          </kbd>
        </div>

        <!-- قائمة نتائج البحث السريع -->
        <div
          v-if="isDropdownOpen && searchResults.length > 0"
          class="absolute right-0 left-0 top-full mt-1.5 bg-surface-section border border-surface-border rounded-xl shadow-2xl z-50 max-h-72 overflow-y-auto divide-y divide-surface-border/60"
        >
          <button
            v-for="(product, idx) in searchResults"
            :key="product.id"
            type="button"
            class="w-full px-3.5 py-2.5 text-right flex items-center justify-between gap-3 transition-colors cursor-pointer"
            :class="
              highlightedIndex === idx
                ? 'bg-primary/10 border-r-4 border-primary'
                : 'hover:bg-surface-ground'
            "
            @mousedown.prevent="selectSearchProduct(product)"
            @mouseenter="highlightedIndex = idx"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-sm font-bold text-text-primary truncate">{{ product.name }}</span>
                <span
                  v-if="product.matched_barcode"
                  class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20"
                >
                  {{ product.matched_barcode }}
                </span>
              </div>
              <div class="flex items-center gap-3 mt-0.5 text-[11px] text-text-muted">
                <span v-if="product.sku" class="font-mono">{{ product.sku }}</span>
                <span
                  >الرصيد:
                  <strong class="font-mono text-info">{{
                    product.available_quantity ?? 0
                  }}</strong></span
                >
              </div>
            </div>

            <div class="flex items-center gap-2.5 shrink-0">
              <span class="font-mono font-black text-sm text-success">
                {{
                  formatCurrency(
                    product.matched_unit?.resolved_price ?? product.resolved_price ?? 0,
                  )
                }}
              </span>
              <span class="text-[11px] font-bold px-2 py-1 rounded-lg bg-primary text-white">
                إضافة ↵
              </span>
            </div>
          </button>
        </div>
      </div>

      <!-- زر طي/إظهار لوحة الأصناف السريعة (يظهر فقط عند تفعيل enable_quick_items) -->
      <button
        v-if="effectiveSettings.enable_quick_items"
        type="button"
        class="h-11 px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        :class="
          isQuickPanelOpen
            ? 'border-primary bg-primary/10 text-primary'
            : 'border-surface-border bg-surface-card text-text-secondary hover:text-text-primary'
        "
        @click="isQuickPanelOpen = !isQuickPanelOpen"
      >
        <BoltIcon class="w-4 h-4 shrink-0" />
        <span>الأصناف السريعة</span>
      </button>
    </div>

    <!-- 2. المنطقة الوسطى: جدول السلة (المساحة الأكبر) + لوحة الأصناف السريعة القابلة للطي -->
    <div class="flex-1 min-h-0 flex gap-3 overflow-hidden">
      <!-- جدول السلة الرئيسي -->
      <div class="flex-1 min-w-0 invoice-stage-3d rounded-2xl flex flex-col overflow-hidden">
        <div class="flex-1 overflow-auto">
          <table class="w-full border-collapse text-right text-xs">
            <thead class="invoice-thead-3d sticky top-0 z-10 h-11 select-none">
              <tr>
                <th class="px-2.5 py-2 w-10 text-center font-mono">#</th>
                <th class="px-3 py-2 min-w-[200px] text-right font-black">الصنف</th>
                <th class="px-2.5 py-2 w-32 text-center font-bold">الوحدة</th>
                <th class="px-2.5 py-2 w-36 text-center font-bold">الكمية</th>
                <th class="px-2.5 py-2 w-32 text-center font-bold">السعر</th>
                <th class="px-2.5 py-2 w-28 text-center font-bold">الخصم</th>
                <th class="px-3 py-2 w-32 text-center font-black">الإجمالي</th>
                <th class="px-2 py-2 w-12 text-center font-bold">حذف</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-surface-border/70">
              <tr
                v-for="(item, index) in cartItems"
                :key="item.uid"
                class="invoice-row-3d invoice-row-filled animate-row-enter"
                :class="{ 'animate-flash-merge': item._flashing }"
              >
                <!-- التسلسل -->
                <td class="px-2.5 py-2.5 text-center font-mono font-bold text-text-muted">
                  {{ index + 1 }}
                </td>

                <!-- الصنف والمخزون -->
                <td class="px-3 py-2.5">
                  <div class="font-extrabold text-sm text-text-primary leading-snug">
                    {{ item.product_name }}
                  </div>
                  <div class="flex items-center gap-2 mt-0.5 text-[11px] text-text-muted">
                    <span v-if="item.sku" class="font-mono">{{ item.sku }}</span>
                    <span v-if="getLineAvailableStock(item) !== null">
                      المتاح:
                      <strong
                        class="font-mono"
                        :class="
                          getLineAvailableStock(item) < item.quantity ? 'text-danger' : 'text-info'
                        "
                      >
                        {{ getLineAvailableStock(item) }}
                      </strong>
                    </span>
                  </div>
                </td>

                <!-- الوحدة -->
                <td class="px-2.5 py-2.5 text-center">
                  <select
                    v-if="item.available_units && item.available_units.length > 1"
                    :value="item.unit_id"
                    class="invoice-pill-editable h-9 w-full px-2 rounded-xl border text-xs font-bold text-text-primary outline-none cursor-pointer"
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
                  <span v-else class="text-xs font-bold text-text-secondary">
                    {{ item.unit_name || 'وحدة' }}
                  </span>
                </td>

                <!-- الكمية -->
                <td class="px-2.5 py-2.5">
                  <div class="flex items-center justify-center gap-1">
                    <button
                      type="button"
                      class="w-7 h-8 rounded-lg border border-surface-border bg-surface-card hover:border-primary text-text-primary font-black cursor-pointer"
                      @click="$emit('decrement-qty', index)"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      :value="item.quantity"
                      class="invoice-pill-editable w-16 h-8 px-1.5 text-center font-mono font-black text-sm border rounded-lg text-text-primary outline-none"
                      :class="{ 'animate-qty-pop !border-primary !text-primary': item._popping }"
                      @change="$emit('update-qty', index, $event.target.value)"
                      @keydown.enter.prevent="focusBarcode"
                    />
                    <button
                      type="button"
                      class="w-7 h-8 rounded-lg border border-surface-border bg-surface-card hover:border-primary text-text-primary font-black cursor-pointer"
                      @click="$emit('increment-qty', index)"
                    >
                      +
                    </button>
                  </div>
                </td>

                <!-- السعر مع منع النزول تحت min_allowed_price -->
                <td class="px-2.5 py-2.5 text-center">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    :value="item.unit_price"
                    class="w-24 h-8 px-2 text-center font-mono font-bold text-xs rounded-lg outline-none border transition-all"
                    :class="
                      isLinePriceBelowMin(item)
                        ? 'bg-danger/10 text-danger border-danger animate-pulse'
                        : 'invoice-pill-editable text-text-primary'
                    "
                    @change="$emit('update-price', index, $event.target.value)"
                    @keydown.enter.prevent="focusBarcode"
                  />
                  <div
                    v-if="isLinePriceBelowMin(item)"
                    class="text-[10px] font-bold text-danger mt-0.5 whitespace-nowrap"
                  >
                    الأدنى: {{ getLineMinAllowedPrice(item) }}
                  </div>
                </td>

                <!-- الخصم السطري -->
                <td class="px-2.5 py-2.5 text-center">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    :value="item.discount_value"
                    placeholder="0"
                    class="invoice-pill-editable w-20 h-8 px-2 text-center font-mono font-bold text-xs border rounded-lg text-danger outline-none"
                    @change="$emit('update-discount', index, $event.target.value)"
                    @keydown.enter.prevent="focusBarcode"
                  />
                </td>

                <!-- الإجمالي -->
                <td class="px-3 py-2.5 text-center">
                  <span
                    class="inline-flex items-center justify-center min-w-[82px] h-8 px-2.5 rounded-lg bg-primary/10 border border-primary/30 text-primary font-mono font-black text-sm"
                  >
                    {{ formatCurrency(item.total_amount) }}
                  </span>
                </td>

                <!-- الحذف -->
                <td class="px-2 py-2.5 text-center">
                  <button
                    type="button"
                    class="p-1.5 text-text-muted hover:text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
                    title="حذف الصنف من السلة"
                    @click="$emit('remove-item', index)"
                  >
                    <TrashIcon class="w-4 h-4" />
                  </button>
                </td>
              </tr>

              <!-- حالة السلة الفارغة -->
              <tr v-if="cartItems.length === 0">
                <td colspan="8" class="py-16 text-center">
                  <div class="flex flex-col items-center justify-center gap-2 text-text-muted">
                    <QrCodeIcon class="w-10 h-10 opacity-40" />
                    <p class="text-sm font-bold text-text-secondary">
                      السلة فارغة — ابدأ بمسح الباركود أو البحث عن صنف أعلاه
                    </p>
                    <p class="text-xs">
                      يمكنك استخدام <span class="font-mono font-bold text-primary">2*</span> قبل
                      الباركود لمضاعفة الكمية فوراً
                    </p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- لوحة الأصناف السريعة القابلة للطي (فقط عند enable_quick_items = true) -->
      <aside
        v-if="effectiveSettings.enable_quick_items && isQuickPanelOpen"
        class="w-72 xl:w-80 shrink-0 bg-surface-section rounded-2xl border border-surface-border flex flex-col overflow-hidden"
      >
        <div class="p-3 border-b border-surface-border space-y-2">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-black text-text-primary flex items-center gap-1.5">
              <BoltIcon class="w-4 h-4 text-primary" />
              <span>الأصناف السريعة</span>
            </h3>
            <button
              type="button"
              class="text-xs text-text-muted hover:text-text-primary cursor-pointer"
              @click="isQuickPanelOpen = false"
            >
              طي ✕
            </button>
          </div>

          <input
            v-model="quickFilter"
            type="text"
            placeholder="تصفية سريعة..."
            class="w-full h-8 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
          />
        </div>

        <div class="flex-1 overflow-y-auto p-2.5">
          <div v-if="loadingCatalog" class="py-10 text-center text-xs text-text-muted">
            جاري تحميل الأصناف السريعة...
          </div>

          <div
            v-else-if="quickItemsList.length === 0"
            class="py-10 text-center text-xs text-text-muted"
          >
            لا توجد أصناف مطابقة.
          </div>

          <div v-else class="grid grid-cols-2 gap-2">
            <button
              v-for="prod in quickItemsList"
              :key="prod.id"
              type="button"
              class="p-2.5 rounded-xl border border-surface-border bg-surface-card hover:border-primary text-right transition-all cursor-pointer flex flex-col justify-between gap-1.5 min-h-[78px]"
              @click="onQuickItemClick(prod)"
            >
              <span class="text-xs font-bold text-text-primary line-clamp-2 leading-snug">
                {{ prod.name }}
              </span>
              <div class="flex items-center justify-between gap-1">
                <span class="text-xs font-mono font-black text-primary">
                  {{ formatCurrency(prod.resolved_price ?? 0) }}
                </span>
                <span
                  v-if="getProductQtyInCart(prod.id) > 0"
                  class="px-1.5 py-0.2 rounded-full bg-primary text-white text-[10px] font-mono font-bold"
                >
                  {{ getProductQtyInCart(prod.id) }}
                </span>
              </div>
            </button>
          </div>
        </div>
      </aside>
    </div>

    <!-- 3. شريط الإجماليات والتحصيل السفلي -->
    <div
      class="bg-surface-section rounded-2xl border border-surface-border p-3 shadow-sm flex flex-wrap items-center justify-between gap-3 shrink-0"
    >
      <!-- خصم الفاتورة ومعلومات السلة -->
      <div class="flex flex-wrap items-center gap-3">
        <div
          class="flex items-center gap-1.5 bg-surface-ground px-2.5 py-1.5 rounded-xl border border-surface-border"
        >
          <span class="text-xs font-bold text-text-secondary">خصم إضافي:</span>
          <select
            :value="discountType"
            class="bg-transparent text-xs font-bold text-text-primary outline-none cursor-pointer"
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
            class="w-20 h-7 px-2 rounded-lg bg-surface-card border border-surface-border text-xs font-mono font-bold text-danger text-center outline-none focus:border-primary"
            @input="$emit('update:discountValue', Number($event.target.value) || 0)"
          />
        </div>

        <div class="text-xs text-text-secondary flex items-center gap-3">
          <span>
            الأصناف: <strong class="font-mono text-text-primary">{{ cartItems.length }}</strong>
          </span>
          <span v-if="headerDiscountAmount > 0" class="text-danger font-bold">
            الخصم: -{{ formatCurrency(headerDiscountAmount) }}
          </span>
        </div>
      </div>

      <!-- الإجمالي النهائي وأزرار الإجراء -->
      <div class="flex flex-wrap items-center gap-2.5">
        <div
          class="px-4 py-2 rounded-xl bg-primary/10 border border-primary/35 flex items-center gap-3"
        >
          <span class="text-xs font-black text-primary">الإجمالي:</span>
          <span class="text-xl sm:text-2xl font-mono font-black text-primary">
            {{ formatCurrency(grandTotal) }}
          </span>
        </div>

        <AppButton
          variant="secondary"
          :disabled="cartItems.length === 0 || isSuspending || isCheckingOut"
          @click="$emit('reset-cart')"
        >
          تفريغ
        </AppButton>

        <AppButton
          variant="secondary"
          :disabled="cartItems.length === 0 || isSuspending || isCheckingOut"
          @click="$emit('suspend-cart')"
        >
          {{ isSuspending ? 'جاري التعليق...' : 'تعليق السلة' }}
        </AppButton>

        <AppButton
          :disabled="cartItems.length === 0 || hasMinPriceViolation || isCheckingOut"
          class="min-w-[165px]"
          @click="$emit('open-checkout')"
        >
          تحصيل وإغلاق (F9)
        </AppButton>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { BoltIcon, QrCodeIcon, TrashIcon } from '@heroicons/vue/24/outline'
import { formatCurrency } from '@/utils/formatters'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps({
  cartItems: { type: Array, required: true },
  effectiveSettings: { type: Object, required: true },
  catalogProducts: { type: Array, default: () => [] },
  loadingCatalog: { type: Boolean, default: false },
  searchResults: { type: Array, default: () => [] },
  searchingProducts: { type: Boolean, default: false },
  discountType: { type: String, default: 'fixed' },
  discountValue: { type: Number, default: 0 },
  headerDiscountAmount: { type: Number, default: 0 },
  grandTotal: { type: Number, default: 0 },
  hasMinPriceViolation: { type: Boolean, default: false },
  isSuspending: { type: Boolean, default: false },
  isCheckingOut: { type: Boolean, default: false },
  isLinePriceBelowMin: { type: Function, required: true },
  getLineMinAllowedPrice: { type: Function, required: true },
  getLineAvailableStock: { type: Function, required: true },
  getProductQtyInCart: { type: Function, required: true },
  searchProducts: { type: Function, required: true },
  scanOrAddByQuery: { type: Function, required: true },
})

const emit = defineEmits([
  'add-product',
  'update-qty',
  'increment-qty',
  'decrement-qty',
  'update-unit',
  'update-price',
  'update-discount',
  'remove-item',
  'reset-cart',
  'suspend-cart',
  'open-checkout',
  'update:discountType',
  'update:discountValue',
])

const barcodeInputRef = ref(null)
const scanQuery = ref('')
const isDropdownOpen = ref(false)
const highlightedIndex = ref(0)
const isQuickPanelOpen = ref(false)
const quickFilter = ref('')
let searchTimer = null

const quickItemsList = computed(() => {
  const q = quickFilter.value.trim().toLowerCase()
  if (!q) return props.catalogProducts.slice(0, 60)
  return props.catalogProducts
    .filter(
      (p) => (p.name || '').toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q),
    )
    .slice(0, 60)
})

const focusBarcode = () => {
  nextTick(() => {
    if (barcodeInputRef.value) {
      barcodeInputRef.value.focus()
      barcodeInputRef.value.select()
    }
  })
}

const handleSearchInput = () => {
  clearTimeout(searchTimer)
  const val = scanQuery.value.trim()
  if (!val) {
    isDropdownOpen.value = false
    return
  }

  searchTimer = setTimeout(async () => {
    await props.searchProducts(val)
    highlightedIndex.value = 0
    isDropdownOpen.value = props.searchResults.length > 0
  }, 180)
}

const selectSearchProduct = (product) => {
  emit('add-product', product)
  scanQuery.value = ''
  isDropdownOpen.value = false
  focusBarcode()
}

const onQuickItemClick = (product) => {
  emit('add-product', product)
  focusBarcode()
}

const handleSearchKeydown = async (event) => {
  if (isDropdownOpen.value && props.searchResults.length > 0) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      highlightedIndex.value = (highlightedIndex.value + 1) % props.searchResults.length
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      highlightedIndex.value =
        (highlightedIndex.value - 1 + props.searchResults.length) % props.searchResults.length
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      isDropdownOpen.value = false
      return
    }
  }

  if (event.key === 'Enter') {
    event.preventDefault()
    clearTimeout(searchTimer)

    if (isDropdownOpen.value && props.searchResults[highlightedIndex.value]) {
      selectSearchProduct(props.searchResults[highlightedIndex.value])
      return
    }

    const q = scanQuery.value.trim()
    if (!q) return

    const res = await props.scanOrAddByQuery(q)
    if (res?.added) {
      scanQuery.value = ''
      isDropdownOpen.value = false
      focusBarcode()
    } else if (res?.results?.length > 0) {
      highlightedIndex.value = 0
      isDropdownOpen.value = true
    }
  }
}

const closeDropdownDelayed = () => {
  setTimeout(() => {
    isDropdownOpen.value = false
  }, 180)
}

const handleGlobalKeydown = (event) => {
  if (event.key === 'F2') {
    event.preventDefault()
    focusBarcode()
  } else if (event.key === 'F9') {
    event.preventDefault()
    if (props.cartItems.length > 0 && !props.hasMinPriceViolation && !props.isCheckingOut) {
      emit('open-checkout')
    }
  }
}

onMounted(() => {
  window.addEventListener('pos:focus-barcode', focusBarcode)
  window.addEventListener('keydown', handleGlobalKeydown)
  focusBarcode()
})

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  window.removeEventListener('pos:focus-barcode', focusBarcode)
  window.removeEventListener('keydown', handleGlobalKeydown)
})
</script>
