<!-- src/modules/sales/views/pos/PosCashierView.vue -->
<template>
  <div class="relative min-h-screen w-full">
    <StartShiftGate ref="shiftGateRef" @shift-ready="handleShiftReady">
      <template #default="{ shift, terminal }">
        <div
          class="h-screen w-full bg-surface-ground flex flex-col overflow-hidden text-right font-sans select-none"
          dir="rtl"
        >
          <!-- 1. الشريط العلوي الموحد للكاشير -->
          <PosCashierTopBar
            :shift="shift"
            :terminal="terminal"
            :active-draft-id="activeDraftId"
            :active-draft-number="activeDraftNumber"
            :table-label="tableLabel"
            :selected-partner="selectedPartner"
            :partner-id="partnerId"
            :customer-name-text="customerNameText"
            :suspended-count="suspendedOrders.length"
            :last-saved-sale="lastSavedSale"
            :auto-preview-after-save="autoPreviewAfterSave"
            :is-fullscreen="isFullscreen"
            @update:auto-preview-after-save="autoPreviewAfterSave = $event"
            @update:partner-id="partnerId = $event"
            @update:customer-name-text="customerNameText = $event"
            @open-suspended="openSuspendedDrawer"
            @open-last-preview="openLastSavedPreview"
            @toggle-fullscreen="toggleFullscreen"
            @open-close-shift="handleOpenCloseShift"
            @clear-draft="askResetCart"
            @exit="exitPos"
          />

          <!-- 2. مساحة العمل المتكيفة تلقائياً حسب وضع نقطة البيع -->
          <PosTouchMenuWorkspace
            v-if="isTouchMenu"
            :cart-items="cartItems"
            :effective-settings="effectiveSettings"
            :categories="categories"
            :catalog-products="catalogProducts"
            :filtered-catalog-products="filteredCatalogProducts"
            :selected-category-id="selectedCategoryId"
            :catalog-search-query="catalogSearchQuery"
            :loading-catalog="loadingCatalog"
            :order-type="orderType"
            :table-label="tableLabel"
            :discount-type="discountType"
            :discount-value="discountValue"
            :service-charge="serviceCharge"
            :delivery-fee="deliveryFee"
            :grand-total="grandTotal"
            :has-min-price-violation="hasMinPriceViolation"
            :is-suspending="isSuspending"
            :is-checking-out="isCheckingOut"
            :get-product-qty-in-cart="getProductQtyInCart"
            @update:selected-category-id="selectedCategoryId = $event"
            @update:catalog-search-query="catalogSearchQuery = $event"
            @update:order-type="orderType = $event"
            @update:table-label="tableLabel = $event"
            @update:discount-type="discountType = $event"
            @update:discount-value="discountValue = $event"
            @update:service-charge="serviceCharge = $event"
            @update:delivery-fee="deliveryFee = $event"
            @add-product="addProductToCart($event)"
            @increment-qty="incrementLineQuantity($event)"
            @decrement-qty="decrementLineQuantity($event)"
            @update-unit="(idx, unitId) => updateLineUnit(idx, unitId)"
            @remove-item="removeCartItem($event)"
            @reset-cart="askResetCart"
            @suspend-cart="suspendCurrentCart()"
            @open-checkout="openCheckoutModal"
            @reload-catalog="loadCatalog()"
          />

          <PosRetailWorkspace
            v-else
            :cart-items="cartItems"
            :effective-settings="effectiveSettings"
            :catalog-products="catalogProducts"
            :loading-catalog="loadingCatalog"
            :search-results="searchResults"
            :searching-products="searchingProducts"
            :discount-type="discountType"
            :discount-value="discountValue"
            :header-discount-amount="headerDiscountAmount"
            :grand-total="grandTotal"
            :has-min-price-violation="hasMinPriceViolation"
            :is-suspending="isSuspending"
            :is-checking-out="isCheckingOut"
            :is-line-price-below-min="isLinePriceBelowMin"
            :get-line-min-allowed-price="getLineMinAllowedPrice"
            :get-line-available-stock="getLineAvailableStock"
            :get-product-qty-in-cart="getProductQtyInCart"
            :search-products="searchTerminalProducts"
            :scan-or-add-by-query="scanOrAddByQuery"
            @update:discount-type="discountType = $event"
            @update:discount-value="discountValue = $event"
            @add-product="addProductToCart($event)"
            @update-qty="(idx, val) => updateLineQuantity(idx, val)"
            @increment-qty="incrementLineQuantity($event)"
            @decrement-qty="decrementLineQuantity($event)"
            @update-unit="(idx, unitId) => updateLineUnit(idx, unitId)"
            @update-price="(idx, price) => updateLinePrice(idx, price)"
            @update-discount="(idx, val) => updateLineDiscount(idx, val)"
            @remove-item="removeCartItem($event)"
            @reset-cart="askResetCart"
            @suspend-cart="suspendCurrentCart()"
            @open-checkout="openCheckoutModal"
          />

          <!-- 3. نافذة التحصيل السريع -->
          <CheckoutModal
            v-model="isCheckoutModalOpen"
            :grand-total="grandTotal"
            :items-count="totalItemsCount"
            :table-label="tableLabel"
            :customer-label="checkoutCustomerLabel"
            :is-submitting="isCheckingOut"
            @confirm="confirmCheckout"
          />

          <!-- 4. درج السلال المعلّقة والطاولات المفتوحة -->
          <SuspendedOrdersDrawer
            v-model="isSuspendedDrawerOpen"
            :orders="suspendedOrders"
            :loading="loadingSuspended"
            :active-draft-id="activeDraftId"
            :is-touch-menu="isTouchMenu"
            @refresh="fetchSuspendedOrders"
            @resume="loadSuspendedOrderToCart($event, false)"
            @checkout="loadSuspendedOrderToCart($event, true)"
            @delete="deleteSuspendedOrder"
          />

          <!-- 5. نافذة معاينة الفاتورة السريعة -->
          <SalesInvoicePreviewModal v-model="isPreviewModalOpen" :sale="previewSaleData" />

          <!-- 6. نافذة مطابقة وإقفال الوردية الحالية -->
          <CloseShiftModal
            v-model="isCloseShiftModalOpen"
            :shift="shift"
            @closed="handleShiftClosed"
          />

          <!-- 7. تأكيد تفريغ السلة الحالية -->
          <AppConfirmDialog
            v-model="isResetConfirmOpen"
            title="تأكيد تفريغ السلة"
            :message="
              activeDraftId
                ? 'سيتم إلغاء تعديل الطلب المعلّق والبدء بسلة جديدة فارغة (دون حذف المسودة المحفوظة). هل تريد المتابعة؟'
                : 'سيتم حذف جميع الأصناف الموجودة في السلة الحالية. هل تريد المتابعة؟'
            "
            confirm-text="نعم، تفريغ السلة"
            confirm-variant="danger"
            @confirmed="confirmResetCart"
          />
        </div>
      </template>
    </StartShiftGate>

    <!-- 8. نافذة معاينة وطباعة تقرير إقفال الوردية (Z-Report) خارج البوابة لتبقى ظاهرة بعد الإقفال -->
    <ShiftSummaryModal
      v-model="isShiftSummaryModalOpen"
      :shift="closedShiftReport"
      :reconcile-data="closedShiftReconcileData"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'

import { useAuthStore } from '@/stores/authStore'
import { usePosShiftStore } from '@/modules/sales/stores/posShiftStore'
import { usePosCashier } from './composables/usePosCashier'

import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import SalesInvoicePreviewModal from '@/modules/sales/views/invoices/components/SalesInvoicePreviewModal.vue'
import StartShiftGate from './components/StartShiftGate.vue'
import PosCashierTopBar from './components/PosCashierTopBar.vue'
import PosRetailWorkspace from './components/PosRetailWorkspace.vue'
import PosTouchMenuWorkspace from './components/PosTouchMenuWorkspace.vue'
import CheckoutModal from './components/CheckoutModal.vue'
import SuspendedOrdersDrawer from './components/SuspendedOrdersDrawer.vue'
import CloseShiftModal from './components/CloseShiftModal.vue'
import ShiftSummaryModal from '@/modules/sales/views/shifts/components/ShiftSummaryModal.vue'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const posShiftStore = usePosShiftStore()
const { currentShift, activeTerminal } = storeToRefs(posShiftStore)

const shiftGateRef = ref(null)
const isResetConfirmOpen = ref(false)
const isCloseShiftModalOpen = ref(false)
const isShiftSummaryModalOpen = ref(false)
const closedShiftReport = ref(null)
const closedShiftReconcileData = ref(null)

const {
  isTouchMenu,
  effectiveSettings,

  // الكتالوج والبحث
  categories,
  catalogProducts,
  filteredCatalogProducts,
  selectedCategoryId,
  catalogSearchQuery,
  loadingCatalog,
  loadCatalog,
  searchResults,
  searchingProducts,
  searchTerminalProducts,
  scanOrAddByQuery,

  // السلة والطلب
  cartItems,
  activeDraftId,
  activeDraftNumber,
  orderType,
  tableLabel,
  discountType,
  discountValue,
  serviceCharge,
  deliveryFee,
  partnerId,
  customerNameText,
  selectedPartner,

  // الحسابات المالية
  headerDiscountAmount,
  grandTotal,
  totalItemsCount,
  hasMinPriceViolation,
  getLineMinAllowedPrice,
  isLinePriceBelowMin,
  getLineAvailableStock,
  getProductQtyInCart,

  // إجراءات السلة
  addProductToCart,
  updateLineQuantity,
  incrementLineQuantity,
  decrementLineQuantity,
  updateLineUnit,
  updateLinePrice,
  updateLineDiscount,
  removeCartItem,
  resetCart,

  // السلال المعلّقة
  suspendedOrders,
  loadingSuspended,
  isSuspending,
  isSuspendedDrawerOpen,
  fetchSuspendedOrders,
  suspendCurrentCart,
  loadSuspendedOrderToCart,
  deleteSuspendedOrder,

  // التحصيل والمعاينة وملء الشاشة
  isCheckingOut,
  isCheckoutModalOpen,
  openCheckoutModal,
  confirmCheckout,
  autoPreviewAfterSave,
  isPreviewModalOpen,
  previewSaleData,
  lastSavedSale,
  openLastSavedPreview,
  isFullscreen,
  toggleFullscreen,
} = usePosCashier(currentShift, activeTerminal)

const checkoutCustomerLabel = computed(() => {
  if (customerNameText.value?.trim()) return customerNameText.value.trim()
  if (selectedPartner.value?.name) return selectedPartner.value.name
  return 'عميل نقدي'
})

const refocusBarcodeIfRetail = async () => {
  if (isTouchMenu.value) return
  await nextTick()
  window.dispatchEvent(new CustomEvent('pos:focus-barcode'))
}

const handleShiftReady = () => {
  refocusBarcodeIfRetail()
}

const openSuspendedDrawer = () => {
  isSuspendedDrawerOpen.value = true
  fetchSuspendedOrders()
}

const askResetCart = () => {
  if (cartItems.value.length === 0 && !activeDraftId.value) return
  isResetConfirmOpen.value = true
}

const confirmResetCart = () => {
  resetCart(true)
  isResetConfirmOpen.value = false
  refocusBarcodeIfRetail()
}

const handleOpenCloseShift = () => {
  if (!currentShift.value) return
  if (!authStore.can('sales.shifts.close')) {
    toast.error('ليس لديك صلاحية إقفال الوردية.')
    return
  }
  isCloseShiftModalOpen.value = true
}

const handleShiftClosed = ({ shift: closedShift, reconcileData }) => {
  resetCart(true)
  isCloseShiftModalOpen.value = false

  if (closedShift) {
    closedShiftReport.value = closedShift
    closedShiftReconcileData.value = reconcileData || null
    isShiftSummaryModalOpen.value = true
  }
}

const exitPos = async () => {
  if (isFullscreen.value) {
    try {
      if (document.exitFullscreen) await document.exitFullscreen()
      else if (document.webkitExitFullscreen) await document.webkitExitFullscreen()
    } catch {
      // تجاهل
    }
  }

  if (window.opener) {
    window.close()
  } else {
    router.push({ name: 'sales.invoices.index' })
  }
}

// إعادة التركيز التلقائي على حقل الباركود فور إغلاق أي نافذة منبثقة
watch(
  [isCheckoutModalOpen, isSuspendedDrawerOpen, isPreviewModalOpen, isCloseShiftModalOpen],
  ([c, s, p, cs]) => {
    if (!c && !s && !p && !cs) {
      refocusBarcodeIfRetail()
    }
  },
)
</script>
