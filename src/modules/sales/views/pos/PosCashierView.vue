<!-- src/modules/sales/views/pos/PosCashierView.vue -->
<template>
  <div class="relative min-h-screen w-full" :inert="isShiftSummaryModalOpen">
    <!-- inert: ما خلف تقرير الإقفال معطّل حتى يُغلق، كي لا يفتح Enter وردية جديدة دون قصد -->
    <StartShiftGate ref="shiftGateRef" @shift-ready="handleShiftReady">
      <template #default="{ shift, terminal }">
        <div
          class="h-screen w-full bg-surface-ground flex flex-col overflow-hidden text-right font-sans select-none"
          dir="rtl"
        >
          <!-- 1. الشريط العلوي الموحد للكاشير -->
          <PosCashierTopBar
            ref="topBarRef"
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
            :loyalty-enabled="loyalty.isEnabled"
            @choose-member="loyalty.setMember($event)"
            @customer-dialog-closed="refocusBarcodeIfRetail"
            @update:auto-preview-after-save="autoPreviewAfterSave = $event"
            @update:partner-id="partnerId = $event"
            @update:customer-name-text="customerNameText = $event"
            @open-suspended="openSuspendedDrawer"
            @open-last-preview="openLastSavedPreview"
            @toggle-fullscreen="toggleFullscreen"
            @open-close-shift="handleOpenCloseShift(false)"
            @clear-draft="askResetCart"
            @exit="openExitChoiceModal"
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
            :active-table-id="activeTableId"
            :active-draft-id="activeDraftId"
            :pos-tables="posTables"
            :occupied-tables-count="occupiedTablesCount"
            :loading-tables="loadingTables"
            :is-assigning-table="isAssigningTable"
            :busy-table-id="busyTableId"
            :is-tables-view-open="isTablesViewOpen"
            :is-transfer-mode="isTransferMode"
            :can-manage-tables="authStore.can('sales.terminals.update')"
            :generating-quick-tables="generatingQuickTables"
            :auto-print-kitchen-ticket="autoPrintKitchenTicket"
            :discount-type="discountType"
            :discount-value="discountValue"
            :service-charge="serviceCharge"
            :delivery-fee="deliveryFee"
            :grand-total="grandTotal"
            :has-min-price-violation="hasMinPriceViolation"
            :is-suspending="isSuspending"
            :is-checking-out="isCheckingOut"
            :get-product-qty-in-cart="getProductQtyInCart"
            :loyalty="loyalty"
            @choose-customer="chooseCustomer"
            @select-category="selectCategory"
            @open-tables-view="openTablesView"
            @close-tables-view="closeTablesView"
            @select-table="handleTableTap"
            @quick-checkout-table="quickCheckoutTable"
            @refresh-tables="fetchTables"
            @quick-generate-tables="quickGenerateDefaultTables"
            @print-pre-check="printActiveTablePreCheck"
            @update:selected-category-id="selectedCategoryId = $event"
            @update:catalog-search-query="catalogSearchQuery = $event"
            @update:order-type="orderType = $event"
            @update:table-label="tableLabel = $event"
            @update:auto-print-kitchen-ticket="autoPrintKitchenTicket = $event"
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
            :valid-items-count="totalItemsCount"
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
            :parse-multiplier-query="parseMultiplierQuery"
            :search-products="searchTerminalProducts"
            :show-search-results="showSearchResults"
            :scan-or-add-by-query="scanOrAddByQuery"
            :find-scanned-product="findScannedProduct"
            :add-scanned-product="addScannedProduct"
            :select-product-in-row="selectProductInRow"
            :add-product-to-cart="addProductToCart"
            :append-empty-row="appendEmptyCartRow"
            :clear-line-product="clearLineProduct"
            :loyalty="loyalty"
            @choose-customer="chooseCustomer"
            @update:discount-type="discountType = $event"
            @update:discount-value="discountValue = $event"
            @update-qty="(idx, val) => updateLineQuantity(idx, val)"
            @increment-qty="incrementLineQuantity($event)"
            @decrement-qty="decrementLineQuantity($event)"
            @update-unit="(idx, unitId) => updateLineUnit(idx, unitId)"
            @update-price="(idx, price) => updateLinePrice(idx, price)"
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
            :loyalty="loyalty"
            @confirm="confirmCheckout"
          />

          <!-- 4. درج السلال المعلّقة والطاولات المفتوحة -->
          <SuspendedOrdersDrawer
            v-model="isSuspendedDrawerOpen"
            :orders="suspendedOrders"
            :loading="loadingSuspended"
            :active-draft-id="activeDraftId"
            :is-touch-menu="isTouchMenu"
            :before-offers="loyalty.isEnabled"
            @refresh="fetchSuspendedOrders"
            @resume="loadSuspendedOrderToCart($event, false)"
            @checkout="loadSuspendedOrderToCart($event, true)"
            @delete="deleteSuspendedOrder"
          />

          <!-- 5. نافذة معاينة الفاتورة السريعة (مُعاد استخدامها مع خيار التفعيل/الإلغاء) -->
          <SalesInvoicePreviewModal v-model="isPreviewModalOpen" :sale="previewSaleData" />

          <!-- 7. تأكيد تفريغ السلة الحالية -->
          <AppConfirmDialog
            v-model="isResetConfirmOpen"
            :title="activeDraftId ? 'البدء بطلب جديد' : 'تأكيد تفريغ السلة'"
            :message="
              activeDraftId
                ? 'سيتم إغلاق معاينة الطلب المعلّق والبدء بسلة جديدة فارغة (دون حذف طلب الطاولة المحفوظ). هل تريد المتابعة؟'
                : 'سيتم حذف جميع الأصناف الموجودة في السلة الحالية. هل تريد المتابعة؟'
            "
            :confirm-text="activeDraftId ? 'نعم، طلب جديد' : 'نعم، تفريغ السلة'"
            confirm-variant="danger"
            @confirmed="confirmResetCart"
          />

          <!-- 7.5 تأكيد نقل طلب الطاولة إلى طاولة أخرى -->
          <AppConfirmDialog
            :model-value="Boolean(pendingTransferTarget)"
            title="تأكيد نقل الطاولة"
            :message="`هل تريد نقل طلب (${tableLabel || 'الطاولة الحالية'}) إلى (${pendingTransferTarget?.name || ''})؟`"
            confirm-text="نعم، نقل الطلب"
            confirm-variant="primary"
            @update:model-value="onTransferDialogToggle"
            @confirmed="confirmTableTransfer"
          />

          <!-- 8. نافذة خيارات الخروج الذكي من شاشة البيع -->
          <AppDialog
            v-model="isExitChoiceModalOpen"
            title="الخروج من شاشة المبيعات"
            size="md"
            border-color="border-primary"
          >
            <div class="space-y-3 text-right" dir="rtl">
              <p class="text-xs text-text-secondary leading-relaxed">
                ورديتك الحالية (<strong class="font-mono text-primary">{{
                  shift?.shift_number || `#${shift?.id}`
                }}</strong
                >) ما زالت مفتوحة. كيف تود الخروج؟
              </p>

              <div class="space-y-2.5 pt-1">
                <button
                  type="button"
                  class="w-full text-right p-3.5 rounded-xl border border-surface-border bg-surface-card hover:border-primary hover:bg-primary/5 transition-all cursor-pointer flex items-start gap-3"
                  @click="confirmTemporaryExit"
                >
                  <div
                    class="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0"
                  >
                    <ArrowRightOnRectangleIcon class="w-5 h-5" />
                  </div>
                  <div class="min-w-0">
                    <div class="text-sm font-extrabold text-text-primary">
                      خروج مؤقت (إبقاء الوردية مفتوحة)
                    </div>
                    <p class="text-[11px] text-text-muted mt-0.5 leading-relaxed">
                      إغلاق الشاشة الآن والعودة لاحقاً لمتابعة البيع على نفس الوردية دون إعادة
                      فتحها.
                    </p>
                  </div>
                </button>

                <button
                  v-if="authStore.can('sales.shifts.close')"
                  type="button"
                  class="w-full text-right p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/5 hover:border-amber-500 hover:bg-amber-500/10 transition-all cursor-pointer flex items-start gap-3"
                  @click="confirmCloseShiftAndExit"
                >
                  <div
                    class="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0"
                  >
                    <LockClosedIcon class="w-5 h-5" />
                  </div>
                  <div class="min-w-0">
                    <div class="text-sm font-extrabold text-text-primary">
                      إقفال الوردية والخروج النهائي
                    </div>
                    <p class="text-[11px] text-text-muted mt-0.5 leading-relaxed">
                      مطابقة الدرج وإغلاق الوردية الحالية وطباعة تقرير الإقفال (Z-Report) ثم الخروج.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <template #footer>
              <AppButton variant="secondary" @click="isExitChoiceModalOpen = false">
                متابعة البيع
              </AppButton>
            </template>
          </AppDialog>
        </div>
      </template>
    </StartShiftGate>

    <!-- 6. نافذة إقفال الوردية خارج البوابة: البوابة تزيل محتواها فور الإقفال، فتضيع إشارة closed -->
    <CloseShiftModal
      v-model="isCloseShiftModalOpen"
      :shift="currentShift"
      @closed="handleShiftClosed"
    />

    <!-- 9. نافذة معاينة وطباعة تقرير إقفال الوردية (Z-Report) خارج البوابة لتبقى ظاهرة بعد الإقفال -->
    <ShiftSummaryModal
      v-model="isShiftSummaryModalOpen"
      :shift="closedShiftReport"
      :reconcile-data="closedShiftReconcileData"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { ArrowRightOnRectangleIcon, LockClosedIcon } from '@heroicons/vue/24/outline'

import { useAuthStore } from '@/stores/authStore'
import { usePosShiftStore } from '@/modules/sales/stores/posShiftStore'
import { usePosCashier } from './composables/usePosCashier'

import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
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
const topBarRef = ref(null)
const isResetConfirmOpen = ref(false)
const isCloseShiftModalOpen = ref(false)
const isExitChoiceModalOpen = ref(false)
const shouldExitAfterSummary = ref(false)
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
  parseMultiplierQuery,
  searchTerminalProducts,
  showSearchResults,
  scanOrAddByQuery,
  findScannedProduct,

  // السلة والطلب
  cartItems,
  activeDraftId,
  activeDraftNumber,
  activeTableId,
  orderType,
  tableLabel,
  discountType,
  discountValue,
  serviceCharge,
  deliveryFee,
  partnerId,
  customerNameText,
  selectedPartner,
  loyalty,

  // شبكة الطاولات التفاعلية وبون المطبخ
  posTables,
  occupiedTablesCount,
  loadingTables,
  isAssigningTable,
  busyTableId,
  isTablesViewOpen,
  isTransferMode,
  pendingTransferTarget,
  generatingQuickTables,
  autoPrintKitchenTicket,
  fetchTables,
  openTablesView,
  closeTablesView,
  selectCategory,
  quickGenerateDefaultTables,
  handleTableTap,
  quickCheckoutTable,
  confirmTableTransfer,
  printActiveTablePreCheck,

  // الحسابات المالية
  headerDiscountAmount,
  grandTotal,
  totalItemsCount,
  hasMinPriceViolation,
  getLineMinAllowedPrice,
  isLinePriceBelowMin,
  getLineAvailableStock,
  getProductQtyInCart,

  // إجراءات السلة والصفوف
  appendEmptyCartRow,
  clearLineProduct,
  selectProductInRow,
  addScannedProduct,
  addProductToCart,
  updateLineQuantity,
  incrementLineQuantity,
  decrementLineQuantity,
  updateLineUnit,
  updateLinePrice,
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

// رقم هاتف العميل: من بطاقة الولاء أو F8
const chooseCustomer = () => topBarRef.value?.openCustomerModal()

const handleCustomerKey = (event) => {
  if (event.key !== 'F8' || !loyalty.isEnabled) return
  event.preventDefault()
  const isBusy =
    isCheckoutModalOpen.value ||
    isSuspendedDrawerOpen.value ||
    isPreviewModalOpen.value ||
    isCloseShiftModalOpen.value ||
    isExitChoiceModalOpen.value ||
    isResetConfirmOpen.value
  if (!isBusy) chooseCustomer()
}

onMounted(() => window.addEventListener('keydown', handleCustomerKey))
onBeforeUnmount(() => window.removeEventListener('keydown', handleCustomerKey))

const handleShiftReady = () => {
  refocusBarcodeIfRetail()
}

const openSuspendedDrawer = () => {
  isSuspendedDrawerOpen.value = true
  fetchSuspendedOrders()
}

const askResetCart = () => {
  if (totalItemsCount.value === 0 && !activeDraftId.value && !activeTableId.value) return
  if (totalItemsCount.value === 0 && !activeDraftId.value && activeTableId.value) {
    resetCart(true)
    return
  }
  isResetConfirmOpen.value = true
}

const confirmResetCart = () => {
  resetCart(true)
  isResetConfirmOpen.value = false
  refocusBarcodeIfRetail()
}

const onTransferDialogToggle = (isOpen) => {
  if (!isOpen) {
    pendingTransferTarget.value = null
  }
}

const handleOpenCloseShift = (exitAfter = false) => {
  if (!currentShift.value) return
  if (!authStore.can('sales.shifts.close')) {
    toast.error('ليس لديك صلاحية إقفال الوردية.')
    return
  }
  shouldExitAfterSummary.value = Boolean(exitAfter)
  isCloseShiftModalOpen.value = true
}

const handleShiftClosed = ({ shift: closedShift, reconcileData }) => {
  resetCart(true)
  isCloseShiftModalOpen.value = false

  if (closedShift) {
    closedShiftReport.value = closedShift
    closedShiftReconcileData.value = reconcileData || null
    isShiftSummaryModalOpen.value = true
  } else if (shouldExitAfterSummary.value) {
    shouldExitAfterSummary.value = false
    exitPos()
  }
}

const openExitChoiceModal = () => {
  if (!currentShift.value) {
    exitPos()
    return
  }
  isExitChoiceModalOpen.value = true
}

const confirmTemporaryExit = () => {
  isExitChoiceModalOpen.value = false
  exitPos()
}

const confirmCloseShiftAndExit = () => {
  isExitChoiceModalOpen.value = false
  handleOpenCloseShift(true)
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

// الخروج التلقائي بعد إغلاق تقرير الإقفال إذا اختار المستخدم "إقفال الوردية والخروج"
watch(isShiftSummaryModalOpen, (isOpen, wasOpen) => {
  if (!isOpen && wasOpen && shouldExitAfterSummary.value) {
    shouldExitAfterSummary.value = false
    exitPos()
  }
})

// إعادة التركيز التلقائي على حقل الباركود فور إغلاق أي نافذة منبثقة
watch(
  [
    isCheckoutModalOpen,
    isSuspendedDrawerOpen,
    isPreviewModalOpen,
    isCloseShiftModalOpen,
    isExitChoiceModalOpen,
  ],
  ([c, s, p, cs, ex]) => {
    if (!c && !s && !p && !cs && !ex) {
      refocusBarcodeIfRetail()
    }
  },
)
</script>
