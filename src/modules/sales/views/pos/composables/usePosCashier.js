// src/modules/sales/views/pos/composables/usePosCashier.js
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useToast } from 'vue-toastification'
import posTerminalService from '@/modules/sales/services/posTerminal.service'
import posTableService from '@/modules/sales/services/posTable.service'
import salesInvoiceService from '@/modules/sales/services/salesInvoice.service'
import { useSalesInvoiceStore } from '@/modules/sales/stores/salesInvoiceStore'
import { useCustomerStore } from '@/modules/sales/stores/customerStore'
import { useCashierLoyalty } from '@/modules/loyalty/composables/useCashierLoyalty'
import { formatCurrency } from '@/utils/formatters'
import {
  buildKitchenTicketHtml,
  buildTablePreCheckHtml,
  openThermalReceiptWindow,
} from '@/modules/sales/views/pos/utils/posTablePrintBuilder'

const STORAGE_KEY_AUTO_PREVIEW = 'erp_pos_auto_preview'
const STORAGE_KEY_AUTO_KITCHEN = 'erp_pos_auto_kitchen_ticket'
const BROADCAST_CHANNEL_NAME = 'erp_pos_sales_channel'

// رمز لم يصل رده خلال هذه المهلة يُعرض للكاشير ليعيد المحاولة، فلا يوقف ما بعده
const SCAN_TIMEOUT = 10000

const roundMoney = (value) => {
  const num = Number(value)
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0
}

export function usePosCashier(shiftRef, terminalRef) {
  const toast = useToast()
  const salesInvoiceStore = useSalesInvoiceStore()
  const customerStore = useCustomerStore()

  // =========================================================
  // 1. خصائص نقطة البيع والوردية وإعداداتها الفعلية
  // =========================================================
  const shiftId = computed(() => shiftRef.value?.id || null)
  const terminalId = computed(
    () => terminalRef.value?.id || shiftRef.value?.pos_terminal_id || null,
  )

  const uiMode = computed(() => terminalRef.value?.ui_mode || 'retail_barcode')
  const isTouchMenu = computed(() => uiMode.value === 'touch_menu')
  const isRetailBarcode = computed(() => !isTouchMenu.value)

  const effectiveSettings = computed(() => {
    const fallbackTouch = isTouchMenu.value
    const defaults = {
      enable_order_types: fallbackTouch,
      enable_tables: fallbackTouch,
      enable_service_charge: fallbackTouch,
      enable_delivery_fee: fallbackTouch,
      enable_quick_items: !fallbackTouch,
      auto_print_receipt: true,
    }
    return {
      ...defaults,
      ...(terminalRef.value?.effective_settings || terminalRef.value?.settings || {}),
    }
  })

  const shouldLoadCatalog = computed(
    () => isTouchMenu.value || Boolean(effectiveSettings.value.enable_quick_items),
  )

  // =========================================================
  // 2. حالة الكتالوج والبحث المعزول
  // =========================================================
  const categories = ref([])
  const catalogProducts = ref([])
  const selectedCategoryId = ref(null)
  const catalogSearchQuery = ref('')
  const loadingCatalog = ref(false)

  const searchResults = ref([])
  const searchingProducts = ref(false)

  // =========================================================
  // 3. حالة السلة والطلب النشط والمسودة المعلّقة
  // =========================================================
  const cartItems = ref([])
  const activeDraftId = ref(null)
  const activeDraftNumber = ref('')
  const activeTableId = ref(null)

  const orderType = ref('standard')
  const tableLabel = ref('')
  const discountType = ref('fixed')
  const discountValue = ref(0)
  const serviceCharge = ref(0)
  const deliveryFee = ref(0)
  const notes = ref('')
  const partnerId = ref(null)
  const customerNameText = ref('')

  // =========================================================
  // 3.5 حالة شبكة الطاولات التفاعلية وبون المطبخ
  // =========================================================
  const posTables = ref([])
  const loadingTables = ref(false)
  const isAssigningTable = ref(false)
  const busyTableId = ref(null)
  const isTablesViewOpen = ref(false)
  const isTransferMode = ref(false)
  const pendingTransferTarget = ref(null)
  const generatingQuickTables = ref(false)

  const readInitialAutoKitchen = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AUTO_KITCHEN)
      if (saved !== null) return saved === 'true'
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
    return false
  }

  const autoPrintKitchenTicket = ref(readInitialAutoKitchen())

  watch(autoPrintKitchenTicket, (val) => {
    try {
      localStorage.setItem(STORAGE_KEY_AUTO_KITCHEN, String(Boolean(val)))
    } catch {
      // تجاهل
    }
  })

  const occupiedTablesCount = computed(() => posTables.value.filter((t) => t.is_occupied).length)
  const activeTable = computed(
    () => posTables.value.find((t) => Number(t.id) === Number(activeTableId.value)) || null,
  )

  // =========================================================
  // 4. السلال المعلّقة، التحصيل، المعاينة، ووضع ملء الشاشة
  // =========================================================
  const suspendedOrders = ref([])
  const loadingSuspended = ref(false)
  const isSuspending = ref(false)
  const isCheckingOut = ref(false)

  const isCheckoutModalOpen = ref(false)
  const isSuspendedDrawerOpen = ref(false)
  const isPreviewModalOpen = ref(false)
  const previewSaleData = ref(null)
  const lastSavedSale = ref(null)
  const isFullscreen = ref(false)

  // تفضيل المعاينة التلقائية محفوظ في ذاكرة المتصفح
  const readInitialAutoPreview = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AUTO_PREVIEW)
      if (saved !== null) return saved === 'true'
    } catch {
      // تجاهل أخطاء الوصول للتخزين المحلي
    }
    return Boolean(effectiveSettings.value.auto_print_receipt ?? true)
  }

  const autoPreviewAfterSave = ref(readInitialAutoPreview())

  watch(autoPreviewAfterSave, (val) => {
    try {
      localStorage.setItem(STORAGE_KEY_AUTO_PREVIEW, String(Boolean(val)))
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  })

  // قناة البث لمزامنة قائمة الفواتير تلقائياً عند الترحيل
  const posChannel =
    typeof window !== 'undefined' && 'BroadcastChannel' in window
      ? new BroadcastChannel(BROADCAST_CHANNEL_NAME)
      : null

  // =========================================================
  // 5. إدارة الصفوف الفارغة النشطة والبنود الفعلية في السلة
  // =========================================================
  const createEmptyCartRow = () => ({
    uid: `empty_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    id: null,
    product_id: null,
    product_name: '',
    sku: '',
    product_unit_id: null,
    unit_id: null,
    unit_name: '',
    quantity: 1,
    unit_price: 0,
    min_allowed_price: 0,
    discount_type: 'fixed',
    discount_value: 0,
    discount_amount: 0,
    tax_rate: 0,
    tax_amount: 0,
    subtotal: 0,
    total_amount: 0,
    base_stock: null,
    inventory_policy: 'direct_deduction',
    available_units: [],
    is_price_overridden: false,
    notes: '',
    _flashing: false,
    _popping: false,
    _flashTimer: null,
    _popTimer: null,
  })

  const ensureTrailingEmptyRow = () => {
    if (!isRetailBarcode.value) return
    const lastRow = cartItems.value[cartItems.value.length - 1]
    if (!lastRow || lastRow.product_id) {
      cartItems.value.push(createEmptyCartRow())
    }
  }

  const appendEmptyCartRow = () => {
    const row = createEmptyCartRow()
    cartItems.value.push(row)
    return row
  }

  const clearLineOffer = (line) => {
    line.loyalty_offer_id = null
    line.loyalty_offer_name = ''
  }

  const clearLineProduct = (index) => {
    const line = cartItems.value[index]
    if (!line) return
    clearLineOffer(line)
    line.id = null
    line.product_id = null
    line.sku = ''
    line.product_unit_id = null
    line.unit_id = null
    line.unit_name = ''
    line.unit_price = 0
    line.min_allowed_price = 0
    line.discount_value = 0
    line.discount_amount = 0
    line.tax_rate = 0
    line.tax_amount = 0
    line.subtotal = 0
    line.total_amount = 0
    line.base_stock = null
    line.inventory_policy = 'direct_deduction'
    line.available_units = []
    line.is_price_overridden = false
  }

  // البنود الفعلية فقط (التي تم اختيار صنف لها)
  const validCartItems = computed(() => cartItems.value.filter((item) => Boolean(item.product_id)))

  watch(isRetailBarcode, (retail) => {
    if (retail) {
      ensureTrailingEmptyRow()
    } else {
      cartItems.value = cartItems.value.filter((item) => Boolean(item.product_id))
    }
  })

  // =========================================================
  // 6. الحسابات المالية (مطابقة لـ StoreSalesInvoiceRequest)
  // =========================================================
  const recalculateLine = (line) => {
    const qty = Number(line.quantity) || 0
    const price = Number(line.unit_price) || 0
    const gross = roundMoney(qty * price)

    const discVal = Number(line.discount_value) || 0
    const discAmount =
      line.discount_type === 'percentage'
        ? roundMoney(gross * (discVal / 100))
        : Math.min(gross, roundMoney(discVal))

    const lineSubtotal = roundMoney(gross - discAmount)
    const taxRate = Number(line.tax_rate) || 0
    const taxAmount = roundMoney(lineSubtotal * (taxRate / 100))

    line.discount_amount = discAmount
    line.subtotal = lineSubtotal
    line.tax_amount = taxAmount
    line.total_amount = roundMoney(lineSubtotal + taxAmount)
  }

  const subtotal = computed(() =>
    roundMoney(validCartItems.value.reduce((sum, item) => sum + (Number(item.subtotal) || 0), 0)),
  )

  const itemsTaxAmount = computed(() =>
    roundMoney(validCartItems.value.reduce((sum, item) => sum + (Number(item.tax_amount) || 0), 0)),
  )

  const headerDiscountAmount = computed(() => {
    const val = Number(discountValue.value) || 0
    if (val <= 0) return 0
    if (discountType.value === 'percentage') {
      return roundMoney(subtotal.value * (val / 100))
    }
    return Math.min(subtotal.value, roundMoney(val))
  })

  const effectiveServiceCharge = computed(() =>
    effectiveSettings.value.enable_service_charge
      ? Math.max(0, roundMoney(serviceCharge.value))
      : 0,
  )

  const effectiveDeliveryFee = computed(() =>
    effectiveSettings.value.enable_delivery_fee ? Math.max(0, roundMoney(deliveryFee.value)) : 0,
  )

  const grandTotal = computed(() => {
    const taxable = roundMoney(subtotal.value - headerDiscountAmount.value)
    return Math.max(
      0,
      roundMoney(
        taxable + itemsTaxAmount.value + effectiveServiceCharge.value + effectiveDeliveryFee.value,
      ),
    )
  })

  const totalItemsCount = computed(() => validCartItems.value.length)

  const totalQuantityCount = computed(() =>
    roundMoney(validCartItems.value.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)),
  )

  const hasMinPriceViolation = computed(() =>
    validCartItems.value.some((item) => isLinePriceBelowMin(item)),
  )

  // =========================================================
  // 6.5 ولاء العميل (لا يفعل شيئاً إذا كان الموديول مقفلاً)
  // =========================================================
  const findCashCustomer = () =>
    (customerStore.selectorCustomers || []).find((c) => {
      const name = (c.name || '').trim()
      return name.includes('عميل عام') || name.includes('عميل مباشر') || name.includes('نقدي')
    })

  // العميل الذي ستُسجَّل عليه الفاتورة، ومنه تُحسب العروض والنقاط
  const salePartnerId = computed(() => {
    const id =
      partnerId.value || terminalRef.value?.default_partner_id || findCashCustomer()?.id || null
    return id ? Number(id) : null
  })

  const loyalty = useCashierLoyalty({
    terminalId,
    lines: validCartItems,
    salePartnerId,
    invoiceId: activeDraftId,
    discountType,
    discountValue,
    serviceCharge: effectiveServiceCharge,
    deliveryFee: effectiveDeliveryFee,
    grandTotal,
    recalculateLine,
    addProduct: (...args) => addProductToCart(...args),
  })

  // =========================================================
  // 7. أدوات الوحدات والحد الأدنى للسعر والمخزون والأنيميشن
  // =========================================================
  const normalizeProductUnits = (units = []) => {
    if (!Array.isArray(units)) return []
    return units.map((u) => {
      const resolved =
        u.resolved_price !== undefined && u.resolved_price !== null
          ? Number(u.resolved_price)
          : Number(u.price ?? 0)
      return {
        id: u.id,
        unit_id: u.unit_id ?? u.id,
        unit_name: u.unit_name || u.unit?.name || 'وحدة',
        conversion_factor: Number(u.conversion_factor) || 1,
        is_base_unit: Boolean(u.is_base_unit),
        is_sale_unit: Boolean(u.is_sale_unit),
        resolved_price: Number.isFinite(resolved) ? resolved : 0,
        min_allowed_price: Number(u.min_allowed_price) || 0,
        barcodes: Array.isArray(u.barcodes) ? u.barcodes : [],
      }
    })
  }

  const findMatchedUnit = (units, unitId, productUnitId = null) => {
    if (!Array.isArray(units) || units.length === 0) return null
    if (productUnitId) {
      const byRowId = units.find((u) => Number(u.id) === Number(productUnitId))
      if (byRowId) return byRowId
    }
    if (unitId) {
      const byUnitId = units.find(
        (u) => Number(u.unit_id) === Number(unitId) || Number(u.id) === Number(unitId),
      )
      if (byUnitId) return byUnitId
    }
    return units.find((u) => u.is_sale_unit) || units[0]
  }

  const getLineMinAllowedPrice = (line) => {
    const unit = findMatchedUnit(line.available_units, line.unit_id, line.product_unit_id)
    if (unit && Number(unit.min_allowed_price) > 0) {
      return Number(unit.min_allowed_price)
    }
    return Number(line.min_allowed_price) || 0
  }

  const isLinePriceBelowMin = (line) => {
    if (!line?.product_id) return false
    const minPrice = getLineMinAllowedPrice(line)
    if (minPrice <= 0) return false
    return (Number(line.unit_price) || 0) < minPrice
  }

  const resolveProductEffectivePolicy = (product) => {
    if (!product) return 'direct_deduction'
    if (product.effective_inventory_policy) return product.effective_inventory_policy
    if (product.type === 'service') return 'no_stock_deduction'
    return product.inventory_policy || 'direct_deduction'
  }

  const getLineAvailableStock = (line) => {
    if (!line?.product_id || line.inventory_policy === 'no_stock_deduction') return null
    if (line.base_stock === null || line.base_stock === undefined) return null
    const unit = findMatchedUnit(line.available_units, line.unit_id, line.product_unit_id)
    const factor = unit?.conversion_factor > 0 ? unit.conversion_factor : 1
    return roundMoney(Number(line.base_stock) / factor)
  }

  const triggerLineFeedback = (line, withFlash = true) => {
    if (!line) return

    if (withFlash) {
      if (line._flashTimer) clearTimeout(line._flashTimer)
      line._flashing = false
      requestAnimationFrame(() => {
        line._flashing = true
        line._flashTimer = setTimeout(() => {
          line._flashing = false
          line._flashTimer = null
        }, 1150)
      })
    }

    if (line._popTimer) clearTimeout(line._popTimer)
    line._popping = false
    requestAnimationFrame(() => {
      line._popping = true
      line._popTimer = setTimeout(() => {
        line._popping = false
        line._popTimer = null
      }, 480)
    })
  }

  // =========================================================
  // 8. الحماية المحلية للسلة في localStorage مرتبطة بـ shift.id
  // =========================================================
  const getCartStorageKey = () => (shiftId.value ? `erp_pos_cart_shift_${shiftId.value}` : null)

  const saveCartToStorage = () => {
    const key = getCartStorageKey()
    if (!key) return

    try {
      const serializedItems = validCartItems.value.map((item) => ({
        uid: item.uid,
        id: item.id || null,
        product_id: item.product_id,
        product_name: item.product_name,
        sku: item.sku || '',
        product_unit_id: item.product_unit_id || null,
        unit_id: item.unit_id,
        unit_name: item.unit_name,
        quantity: Number(item.quantity) || 1,
        unit_price: Number(item.unit_price) || 0,
        min_allowed_price: Number(item.min_allowed_price) || 0,
        // خصم العرض يُحسب من جديد عند الاستعادة
        discount_type: item.loyalty_offer_id ? 'fixed' : item.discount_type || 'fixed',
        discount_value: item.loyalty_offer_id ? 0 : Number(item.discount_value) || 0,
        tax_rate: Number(item.tax_rate) || 0,
        base_stock: item.base_stock ?? null,
        inventory_policy: item.inventory_policy || 'direct_deduction',
        available_units: item.available_units || [],
        is_price_overridden: Boolean(item.is_price_overridden),
        notes: item.notes || '',
      }))

      const snapshot = {
        shift_id: shiftId.value,
        activeDraftId: activeDraftId.value,
        activeDraftNumber: activeDraftNumber.value,
        activeTableId: activeTableId.value,
        orderType: orderType.value,
        tableLabel: tableLabel.value,
        discountType: discountType.value,
        discountValue: discountValue.value,
        serviceCharge: serviceCharge.value,
        deliveryFee: deliveryFee.value,
        notes: notes.value,
        partnerId: partnerId.value,
        customerNameText: customerNameText.value,
        offerCode: loyalty.offerCode,
        items: serializedItems,
        updated_at: Date.now(),
      }

      localStorage.setItem(key, JSON.stringify(snapshot))
    } catch (err) {
      console.warn('تعذر حفظ السلة المؤقتة في الذاكرة المحلية:', err)
    }
  }

  const clearCartStorage = () => {
    const key = getCartStorageKey()
    if (!key) return
    try {
      localStorage.removeItem(key)
    } catch {
      // تجاهل
    }
  }

  const restoreCartFromStorage = () => {
    const key = getCartStorageKey()
    if (!key) return false

    try {
      const raw = localStorage.getItem(key)
      if (!raw) return false
      const parsed = JSON.parse(raw)
      if (!parsed || parsed.shift_id !== shiftId.value) return false

      activeDraftId.value = parsed.activeDraftId || null
      activeDraftNumber.value = parsed.activeDraftNumber || ''
      activeTableId.value = parsed.activeTableId || null
      orderType.value =
        parsed.orderType || (effectiveSettings.value.enable_order_types ? 'dine_in' : 'standard')
      tableLabel.value = parsed.tableLabel || ''
      discountType.value = parsed.discountType || 'fixed'
      discountValue.value = Number(parsed.discountValue) || 0
      serviceCharge.value = Number(parsed.serviceCharge) || 0
      deliveryFee.value = Number(parsed.deliveryFee) || 0
      notes.value = parsed.notes || ''
      partnerId.value = parsed.partnerId || null
      customerNameText.value = parsed.customerNameText || ''
      loyalty.setCode(parsed.offerCode)

      cartItems.value = (Array.isArray(parsed.items) ? parsed.items : [])
        .filter((it) => Boolean(it.product_id))
        .map((it) => {
          const line = {
            ...it,
            uid: it.uid || `${it.product_id}_${it.unit_id}_${Date.now()}_${Math.random()}`,
            is_price_overridden: Boolean(it.is_price_overridden),
            _flashing: false,
            _popping: false,
            _flashTimer: null,
            _popTimer: null,
          }
          recalculateLine(line)
          return line
        })

      ensureTrailingEmptyRow()
      return true
    } catch (err) {
      console.warn('تعذر استعادة السلة المؤقتة من الذاكرة المحلية:', err)
      return false
    }
  }

  // حفظ تلقائي عند أي تغيير في السلة أو بيانات الطلب
  watch(
    [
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
      notes,
      partnerId,
      customerNameText,
      () => loyalty.offerCode,
    ],
    () => {
      if (shiftId.value) {
        saveCartToStorage()
      }
    },
    { deep: true },
  )

  // =========================================================
  // 9. عمليات تسكين وإضافة وتعديل وحذف أصناف السلة
  // =========================================================
  const resolveProductSelectionDetails = (product, quantityToAdd = null, preferredUnit = null) => {
    const normalizedUnits = normalizeProductUnits(product.units)
    const matchedFromProduct = preferredUnit
      ? findMatchedUnit(normalizedUnits, preferredUnit.unit_id, preferredUnit.id)
      : product.matched_unit
        ? findMatchedUnit(normalizedUnits, product.matched_unit.unit_id, product.matched_unit.id)
        : findMatchedUnit(normalizedUnits, null, null)

    const resolvedUnitId = matchedFromProduct?.unit_id ?? product.matched_unit?.unit_id ?? null
    const resolvedProductUnitId = matchedFromProduct?.id ?? product.matched_unit?.id ?? null
    const resolvedUnitName =
      matchedFromProduct?.unit_name || product.matched_unit?.unit_name || 'وحدة'
    const resolvedPrice =
      matchedFromProduct?.resolved_price ??
      product.matched_unit?.resolved_price ??
      Number(product.resolved_price ?? 0)
    const minAllowed =
      matchedFromProduct?.min_allowed_price ?? product.matched_unit?.min_allowed_price ?? 0

    const qty =
      quantityToAdd !== null && Number(quantityToAdd) > 0
        ? Number(quantityToAdd)
        : Number(product.scanned_quantity) > 0
          ? Number(product.scanned_quantity)
          : 1

    return {
      normalizedUnits,
      resolvedUnitId,
      resolvedProductUnitId,
      resolvedUnitName,
      resolvedPrice: Number(resolvedPrice) || 0,
      minAllowed: Number(minAllowed) || 0,
      qty,
    }
  }

  /**
   * تسكين صنف داخل صف محدد في الجدول مع دمج التكرار التلقائي وإبقاء صف فارغ نشط
   */
  const selectProductInRow = (rowIndex, product, quantityToAdd = null, preferredUnit = null) => {
    const row = cartItems.value[rowIndex]
    if (!row || !product || !product.id) return null

    const {
      normalizedUnits,
      resolvedUnitId,
      resolvedProductUnitId,
      resolvedUnitName,
      resolvedPrice,
      minAllowed,
      qty,
    } = resolveProductSelectionDetails(product, quantityToAdd, preferredUnit)

    // 1. فحص التكرار التلقائي في أي صف آخر بنفس الصنف ونفس الوحدة
    const existingIndex = cartItems.value.findIndex(
      (item, idx) =>
        idx !== rowIndex &&
        Number(item.product_id) === Number(product.id) &&
        String(item.unit_id ?? '') === String(resolvedUnitId ?? ''),
    )

    if (existingIndex !== -1) {
      const existingRow = cartItems.value[existingIndex]
      existingRow.quantity = roundMoney((Number(existingRow.quantity) || 0) + qty)
      if (product.available_quantity !== undefined && product.available_quantity !== null) {
        existingRow.base_stock = Number(product.available_quantity)
      }
      recalculateLine(existingRow)
      triggerLineFeedback(existingRow, true)

      // تصفير صف البحث الحالي ليبقى فارغاً وجاهزاً لقراءة الصنف التالي فوراً
      clearLineProduct(rowIndex)
      row.product_name = ''
      row.quantity = 1
      ensureTrailingEmptyRow()

      return {
        merged: true,
        targetIndex: existingIndex,
        focusIndex: rowIndex,
        line: existingRow,
      }
    }

    // 2. تسكين الصنف الجديد في الصف المحدد
    row.id = null
    row.product_id = Number(product.id)
    row.product_name = product.name || ''
    row.sku = product.sku || ''
    row.product_unit_id = resolvedProductUnitId
    row.unit_id = resolvedUnitId
    row.unit_name = resolvedUnitName
    row.quantity = qty
    row.unit_price = resolvedPrice
    row.min_allowed_price = minAllowed
    row.discount_type = 'fixed'
    row.discount_value = 0
    clearLineOffer(row)
    row.tax_rate = 0
    row.base_stock =
      product.available_quantity !== undefined && product.available_quantity !== null
        ? Number(product.available_quantity)
        : null
    row.inventory_policy = resolveProductEffectivePolicy(product)
    row.available_units = normalizedUnits
    row.is_price_overridden = false

    recalculateLine(row)
    triggerLineFeedback(row, false)
    ensureTrailingEmptyRow()

    return {
      merged: false,
      targetIndex: rowIndex,
      focusIndex: rowIndex,
      line: row,
    }
  }

  /**
   * إضافة صنف ممسوح في سطر جديد قبل السطر المحدد، فيبقى السطر الذي يكتب فيه الكاشير كما هو
   */
  const addScannedProduct = (product, quantity, beforeUid) => {
    ensureTrailingEmptyRow()
    const beforeIndex = cartItems.value.findIndex((row) => row.uid === beforeUid)
    const index = beforeIndex !== -1 ? beforeIndex : cartItems.value.length - 1

    cartItems.value.splice(index, 0, createEmptyCartRow())
    const result = selectProductInRow(index, product, quantity)
    if (result && !result.merged) return result

    // زاد الكمية في سطر موجود، فلا حاجة إلى السطر الجديد
    removeCartItem(index)
    if (!result) return null
    const targetIndex = result.targetIndex > index ? result.targetIndex - 1 : result.targetIndex
    return { ...result, targetIndex }
  }

  /**
   * إضافة صنف من لوحة الأصناف السريعة أو قائمة اللمس
   */
  const addProductToCart = (product, quantityToAdd = null, preferredUnit = null) => {
    if (!product || !product.id) return null

    if (isRetailBarcode.value) {
      const { resolvedUnitId, qty } = resolveProductSelectionDetails(
        product,
        quantityToAdd,
        preferredUnit,
      )

      // فحص التكرار التلقائي أولاً
      const existingIndex = cartItems.value.findIndex(
        (item) =>
          Number(item.product_id) === Number(product.id) &&
          String(item.unit_id ?? '') === String(resolvedUnitId ?? ''),
      )

      if (existingIndex !== -1) {
        const existingRow = cartItems.value[existingIndex]
        existingRow.quantity = roundMoney((Number(existingRow.quantity) || 0) + qty)
        if (product.available_quantity !== undefined && product.available_quantity !== null) {
          existingRow.base_stock = Number(product.available_quantity)
        }
        recalculateLine(existingRow)
        triggerLineFeedback(existingRow, true)
        ensureTrailingEmptyRow()

        const emptyIdx = cartItems.value.findIndex((it) => !it.product_id)
        return {
          merged: true,
          targetIndex: existingIndex,
          focusIndex: emptyIdx !== -1 ? emptyIdx : cartItems.value.length - 1,
          line: existingRow,
        }
      }

      // تسكين في أول صف فارغ نشط
      ensureTrailingEmptyRow()
      const targetEmptyIndex = cartItems.value.findIndex((it) => !it.product_id)
      if (targetEmptyIndex !== -1) {
        return selectProductInRow(targetEmptyIndex, product, quantityToAdd, preferredUnit)
      }
    }

    // وضع شاشة اللمس (touch_menu)
    const {
      normalizedUnits,
      resolvedUnitId,
      resolvedProductUnitId,
      resolvedUnitName,
      resolvedPrice,
      minAllowed,
      qty,
    } = resolveProductSelectionDetails(product, quantityToAdd, preferredUnit)

    const existing = cartItems.value.find(
      (item) =>
        Number(item.product_id) === Number(product.id) &&
        String(item.unit_id ?? '') === String(resolvedUnitId ?? ''),
    )

    if (existing) {
      existing.quantity = roundMoney((Number(existing.quantity) || 0) + qty)
      if (product.available_quantity !== undefined && product.available_quantity !== null) {
        existing.base_stock = Number(product.available_quantity)
      }
      recalculateLine(existing)
      triggerLineFeedback(existing, true)
      return existing
    }

    const newLine = {
      uid: `${product.id}_${resolvedUnitId || 'base'}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      id: null,
      product_id: Number(product.id),
      product_name: product.name || '',
      sku: product.sku || '',
      product_unit_id: resolvedProductUnitId,
      unit_id: resolvedUnitId,
      unit_name: resolvedUnitName,
      quantity: qty,
      unit_price: resolvedPrice,
      min_allowed_price: minAllowed,
      discount_type: 'fixed',
      discount_value: 0,
      discount_amount: 0,
      tax_rate: 0,
      tax_amount: 0,
      subtotal: 0,
      total_amount: 0,
      base_stock:
        product.available_quantity !== undefined && product.available_quantity !== null
          ? Number(product.available_quantity)
          : null,
      inventory_policy: resolveProductEffectivePolicy(product),
      available_units: normalizedUnits,
      is_price_overridden: false,
      notes: '',
      _flashing: false,
      _popping: false,
      _flashTimer: null,
      _popTimer: null,
    }

    recalculateLine(newLine)
    cartItems.value.push(newLine)
    triggerLineFeedback(newLine, false)
    return newLine
  }

  const updateLineQuantity = (index, newQuantity) => {
    const line = cartItems.value[index]
    if (!line || !line.product_id) return
    const parsed = Number(newQuantity)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      removeCartItem(index)
      return
    }
    line.quantity = parsed
    recalculateLine(line)
  }

  const incrementLineQuantity = (index, step = 1) => {
    const line = cartItems.value[index]
    if (!line || !line.product_id) return
    line.quantity = roundMoney((Number(line.quantity) || 0) + step)
    recalculateLine(line)
    triggerLineFeedback(line, false)
  }

  const decrementLineQuantity = (index, step = 1) => {
    const line = cartItems.value[index]
    if (!line || !line.product_id) return
    const nextQty = roundMoney((Number(line.quantity) || 0) - step)
    if (nextQty <= 0) {
      removeCartItem(index)
      return
    }
    line.quantity = nextQty
    recalculateLine(line)
    triggerLineFeedback(line, false)
  }

  const updateLineUnit = (index, targetUnitId) => {
    const line = cartItems.value[index]
    if (!line || !line.product_id) return
    const matched = findMatchedUnit(line.available_units, targetUnitId, null)
    if (!matched) return

    // التحقق من عدم وجود سطر آخر لنفس الصنف بهذه الوحدة لدمجهما
    const duplicateIndex = cartItems.value.findIndex(
      (item, idx) =>
        idx !== index &&
        Number(item.product_id) === Number(line.product_id) &&
        Number(item.unit_id) === Number(matched.unit_id),
    )

    if (duplicateIndex !== -1) {
      const target = cartItems.value[duplicateIndex]
      target.quantity = roundMoney((Number(target.quantity) || 0) + (Number(line.quantity) || 1))
      recalculateLine(target)
      triggerLineFeedback(target, true)
      if (line._flashTimer) clearTimeout(line._flashTimer)
      if (line._popTimer) clearTimeout(line._popTimer)
      cartItems.value.splice(index, 1)
      ensureTrailingEmptyRow()
      return
    }

    line.product_unit_id = matched.id
    line.unit_id = matched.unit_id
    line.unit_name = matched.unit_name
    line.unit_price = Number(matched.resolved_price) || 0
    line.min_allowed_price = Number(matched.min_allowed_price) || 0
    line.is_price_overridden = false
    recalculateLine(line)
  }

  const updateLinePrice = (index, newPrice) => {
    const line = cartItems.value[index]
    if (!line || !line.product_id) return
    const parsed = Number(newPrice)
    line.unit_price = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
    line.is_price_overridden = true
    recalculateLine(line)
  }

  const updateLineDiscount = (index, value, type = null) => {
    const line = cartItems.value[index]
    if (!line || !line.product_id) return
    if (type) line.discount_type = type
    clearLineOffer(line)
    const parsed = Number(value)
    line.discount_value = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
    recalculateLine(line)
  }

  const removeCartItem = (index) => {
    if (index < 0 || index >= cartItems.value.length) return
    const target = cartItems.value[index]
    if (target?._flashTimer) clearTimeout(target._flashTimer)
    if (target?._popTimer) clearTimeout(target._popTimer)

    cartItems.value.splice(index, 1)
    ensureTrailingEmptyRow()
  }

  const getProductQtyInCart = (productId) => {
    return roundMoney(
      validCartItems.value
        .filter((item) => Number(item.product_id) === Number(productId))
        .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    )
  }

  const resetCart = (keepDraftCleared = true) => {
    cartItems.value.forEach((item) => {
      if (item._flashTimer) clearTimeout(item._flashTimer)
      if (item._popTimer) clearTimeout(item._popTimer)
    })
    cartItems.value = []

    if (keepDraftCleared) {
      activeDraftId.value = null
      activeDraftNumber.value = ''
      activeTableId.value = null
    }
    isTransferMode.value = false
    pendingTransferTarget.value = null
    orderType.value = effectiveSettings.value.enable_order_types ? 'dine_in' : 'standard'
    tableLabel.value = ''
    discountType.value = 'fixed'
    discountValue.value = 0
    serviceCharge.value = 0
    deliveryFee.value = 0
    notes.value = ''
    partnerId.value = null
    customerNameText.value = ''
    loyalty.reset()
    clearCartStorage()
    ensureTrailingEmptyRow()
  }

  // =========================================================
  // 10. الكتالوج والبحث الفوري الهجين المعزول بنقطة البيع
  // =========================================================
  const loadCatalog = async (params = {}) => {
    if (!terminalId.value) return
    loadingCatalog.value = true
    try {
      const response = await posTerminalService.getCatalog(terminalId.value, {
        limit: 200,
        ...params,
      })
      const data = response.data?.data || {}
      categories.value = Array.isArray(data.categories) ? data.categories : []
      catalogProducts.value = Array.isArray(data.products) ? data.products : []
    } catch (err) {
      toast.error(err.response?.data?.message || 'تعذر تحميل كتالوج الأصناف لنقطة البيع.')
      console.error(err)
    } finally {
      loadingCatalog.value = false
    }
  }

  // تصفية أصناف الكتالوج محلياً حسب التصنيف المختار والبحث السريع
  const filteredCatalogProducts = computed(() => {
    let list = catalogProducts.value || []

    if (selectedCategoryId.value) {
      list = list.filter((p) => Number(p.category_id) === Number(selectedCategoryId.value))
    }

    const q = catalogSearchQuery.value.trim().toLowerCase()
    if (q) {
      list = list.filter((p) => {
        const nameMatch = (p.name || '').toLowerCase().includes(q)
        const skuMatch = (p.sku || '').toLowerCase().includes(q)
        const aliasMatch = Array.isArray(p.aliases)
          ? p.aliases.some((a) => String(a).toLowerCase().includes(q))
          : String(p.aliases || '')
              .toLowerCase()
              .includes(q)
        const barcodeMatch = Array.isArray(p.units)
          ? p.units.some(
              (u) =>
                Array.isArray(u.barcodes) &&
                u.barcodes.some((b) => String(b).toLowerCase().includes(q)),
            )
          : false
        return nameMatch || skuMatch || aliasMatch || barcodeMatch
      })
    }

    return list
  })

  // دعم معامل الضرب مثل "3*628100..." قبل الباركود أو اسم الصنف
  const parseMultiplierQuery = (rawInput) => {
    const trimmed = String(rawInput || '').trim()
    const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*[*xX×]\s*(.*)$/)
    if (match) {
      const multiplier = parseFloat(match[1])
      return {
        multiplier: Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1,
        cleanQuery: (match[2] || '').trim(),
      }
    }
    return { multiplier: 1, cleanQuery: trimmed }
  }

  // بحث فوري محلي داخل الكتالوج المحمّل لتقليل زمن الاستجابة إلى صفر
  const searchLocalCatalogProducts = (cleanQuery, limit = 15) => {
    if (!Array.isArray(catalogProducts.value) || catalogProducts.value.length === 0) {
      return []
    }

    const q = cleanQuery.toLowerCase()
    const localMatches = []

    for (const product of catalogProducts.value) {
      let matchedBarcode = null
      let matchedUnit = null

      if (Array.isArray(product.units)) {
        for (const u of product.units) {
          if (Array.isArray(u.barcodes)) {
            const foundB = u.barcodes.find((b) => b && String(b).toLowerCase() === q)
            if (foundB) {
              matchedBarcode = String(foundB)
              matchedUnit = u
              break
            }
          }
        }
      }

      if (matchedBarcode) {
        localMatches.unshift({
          ...product,
          matched_barcode: matchedBarcode,
          matched_unit: matchedUnit,
        })
      } else {
        const nameMatch = (product.name || '').toLowerCase().includes(q)
        const skuMatch = (product.sku || '').toLowerCase().includes(q)
        const idMatch = `prd-${product.id}` === q || String(product.id) === q
        const aliasMatch = Array.isArray(product.aliases)
          ? product.aliases.some((a) => String(a).toLowerCase().includes(q))
          : String(product.aliases || '')
              .toLowerCase()
              .includes(q)

        if (nameMatch || skuMatch || idMatch || aliasMatch) {
          localMatches.push(product)
        }
      }

      if (localMatches.length >= limit) break
    }

    return localMatches
  }

  let searchSequence = 0 // نتائج آخر بحث وحدها تُعرض، مهما تأخر رد سابق
  const showSearchResults = (results) => {
    searchSequence++
    searchResults.value = results
  }

  const searchTerminalProducts = async (rawQuery, limit = 15) => {
    const { multiplier, cleanQuery } = parseMultiplierQuery(rawQuery)
    const sequence = ++searchSequence
    if (!terminalId.value || !cleanQuery) {
      searchResults.value = []
      return { results: [], multiplier }
    }

    // 1. فحص المطابقة المحلية الفورية أولاً
    const localMatches = searchLocalCatalogProducts(cleanQuery, limit)
    if (localMatches.length > 0) {
      searchResults.value = localMatches
      // إذا طابق باركود صريح محلياً نعيده فوراً دون تأخير الشبكة
      if (localMatches.some((p) => Boolean(p.matched_barcode))) {
        return { results: localMatches, multiplier }
      }
    }

    // 2. الاستعلام من الخادم المعزول بنقطة البيع لجلب أحدث الأرصدة أو الأصناف خارج الكتالوج
    searchingProducts.value = true
    try {
      const response = await posTerminalService.searchProducts(terminalId.value, {
        q: cleanQuery,
        limit,
      })
      const results = Array.isArray(response.data?.data) ? response.data.data : []
      const found = results.length > 0 ? results : localMatches
      if (sequence === searchSequence) searchResults.value = found
      return { results: found, multiplier }
    } catch (err) {
      console.error('فشل البحث الفوري المعزول:', err)
      if (sequence === searchSequence) searchResults.value = localMatches
      return { results: localMatches, multiplier }
    } finally {
      searchingProducts.value = false
    }
  }

  /**
   * البحث عن رمز ممسوح دون لمس قائمة المقترحات التي قد تكون مفتوحة لبحث آخر.
   * انقطاع الاتصال يُرمى خطأً، فلا يُقال للكاشير إن الصنف غير موجود
   */
  const findScannedProduct = async (code) => {
    const localMatches = searchLocalCatalogProducts(code)
    const localBarcode = localMatches.find((p) => Boolean(p.matched_barcode))
    if (localBarcode) return { product: localBarcode, isBarcode: true, results: [] }

    let results = localMatches
    try {
      const response = await posTerminalService.searchProducts(
        terminalId.value,
        { q: code, limit: 15 },
        { timeout: SCAN_TIMEOUT },
      )
      if (response.data?.data?.length > 0) results = response.data.data
    } catch (err) {
      if (localMatches.length === 0) throw err
    }

    const exactBarcode = results.find((p) => Boolean(p.matched_barcode))
    return {
      product: exactBarcode || (results.length === 1 ? results[0] : null),
      isBarcode: Boolean(exactBarcode),
      results,
    }
  }

  // تنفيذ مسح باركود أو Enter فوري وإرجاع النتيجة
  const scanOrAddByQuery = async (rawQuery) => {
    const { results, multiplier } = await searchTerminalProducts(rawQuery, 15)

    if (results.length === 0) {
      toast.warning('لم يتم العثور على صنف مطابق ضمن أصناف نقطة البيع.')
      return { added: false, results: [], multiplier }
    }

    const exactBarcode = results.find((p) => Boolean(p.matched_barcode))
    const chosen = exactBarcode || (results.length === 1 ? results[0] : null)

    if (chosen) {
      if (!isRetailBarcode.value) {
        addProductToCart(chosen, multiplier)
        searchResults.value = []
      }
      return {
        added: true,
        product: chosen,
        isBarcode: Boolean(exactBarcode),
        multiplier,
        results: [],
      }
    }

    return { added: false, results, multiplier }
  }

  // =========================================================
  // 11. السلال المعلّقة والطاولات المفتوحة (Drafts)
  // =========================================================
  const fetchSuspendedOrders = async () => {
    if (!shiftId.value) {
      suspendedOrders.value = []
      return []
    }
    loadingSuspended.value = true
    try {
      const response = await salesInvoiceService.get({
        shift_id: shiftId.value,
        status: 'draft',
        per_page: 50,
      })
      suspendedOrders.value = response.data?.data || []
      return suspendedOrders.value
    } catch (err) {
      console.error('فشل جلب السلال والطاولات المعلّقة:', err)
      return []
    } finally {
      loadingSuspended.value = false
    }
  }

  const resolveFallbackPartnerId = () => {
    // النقاط والعروض لصاحب الفاتورة، فلا تُسجَّل على أول عميل في القائمة
    if (loyalty.isEnabled) return salePartnerId.value
    if (partnerId.value) return Number(partnerId.value)
    if (terminalRef.value?.default_partner_id) return null

    const list = customerStore.selectorCustomers || []
    return findCashCustomer()?.id || list[0]?.id || null
  }

  const validateCartBeforeSubmit = () => {
    if (!shiftId.value) {
      toast.error('لا توجد وردية مفتوحة حالياً.')
      return false
    }

    if (validCartItems.value.length === 0) {
      toast.warning('السلة فارغة — أضف صنفاً واحداً على الأقل أولاً.')
      return false
    }

    if (loyalty.isEnabled && !salePartnerId.value) {
      toast.warning('اختر العميل أولاً: لا يوجد عميل افتراضي لنقطة البيع هذه.')
      return false
    }

    for (let i = 0; i < cartItems.value.length; i++) {
      const item = cartItems.value[i]
      if (!item.product_id) continue

      if (Number(item.quantity) <= 0) {
        toast.error(`السطر رقم (${i + 1}) يحتوي على كمية غير صالحة.`)
        return false
      }
      if (isLinePriceBelowMin(item)) {
        const minPrice = getLineMinAllowedPrice(item)
        toast.error(
          `سعر [${item.product_name}] (${item.unit_price}) أقل من السعر الأدنى المسموح (${minPrice}).`,
        )
        return false
      }
    }

    return true
  }

  const buildBaseInvoicePayload = (payments = [], autoPost = undefined) => {
    const fallbackPartner = resolveFallbackPartnerId()

    const payload = {
      shift_id: Number(shiftId.value),
      pos_table_id:
        effectiveSettings.value.enable_tables && activeTableId.value
          ? Number(activeTableId.value)
          : null,
      channel: 'pos',
      order_type: effectiveSettings.value.enable_order_types ? orderType.value : 'standard',
      table_label:
        effectiveSettings.value.enable_tables && tableLabel.value.trim()
          ? tableLabel.value.trim()
          : null,
      customer_name_text: customerNameText.value.trim() ? customerNameText.value.trim() : null,
      discount_type: discountType.value || 'fixed',
      discount_value: Math.max(0, roundMoney(discountValue.value)),
      service_charge: effectiveServiceCharge.value,
      delivery_fee: effectiveDeliveryFee.value,
      notes: notes.value.trim() ? notes.value.trim() : null,
      items: validCartItems.value.map((item) => ({
        id: item.id || undefined,
        product_id: Number(item.product_id),
        unit_id: item.unit_id ? Number(item.unit_id) : null,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        discount_type: item.discount_type || 'fixed',
        discount_value: Math.max(0, roundMoney(item.discount_value)),
        tax_rate: Math.max(0, Number(item.tax_rate) || 0),
        notes: item.notes?.trim() ? item.notes.trim() : null,
        ...(item.loyalty_offer_id ? { loyalty_offer_id: item.loyalty_offer_id } : {}),
      })),
      payments,
    }

    if (loyalty.offerCode) {
      payload.offer_code = loyalty.offerCode
    }

    if (fallbackPartner) {
      payload.partner_id = Number(fallbackPartner)
    }

    if (autoPost !== undefined) {
      payload.auto_post = Boolean(autoPost)
    }

    return payload
  }

  /**
   * جلب خريطة الطاولات الحية لنقطة البيع الحالية
   */
  const fetchTables = async () => {
    if (!terminalId.value || !effectiveSettings.value.enable_tables) {
      posTables.value = []
      return []
    }
    loadingTables.value = true
    try {
      const response = await posTableService.getByTerminal(terminalId.value, { only_active: 1 })
      posTables.value = Array.isArray(response.data?.data) ? response.data.data : []
      return posTables.value
    } catch (err) {
      console.error('فشل جلب طاولات نقطة البيع:', err)
      return []
    } finally {
      loadingTables.value = false
    }
  }

  const openTablesView = (transfer = false) => {
    isTransferMode.value = Boolean(transfer)
    isTablesViewOpen.value = true
    fetchTables()
  }

  const closeTablesView = () => {
    isTablesViewOpen.value = false
    isTransferMode.value = false
  }

  const selectCategory = (categoryId) => {
    selectedCategoryId.value = categoryId
    isTablesViewOpen.value = false
    isTransferMode.value = false
  }

  const quickGenerateDefaultTables = async (count = 15) => {
    if (!terminalId.value || generatingQuickTables.value) return
    generatingQuickTables.value = true
    try {
      const res = await posTableService.bulkGenerate(terminalId.value, {
        count,
        prefix: 'طاولة',
        start_number: 1,
        capacity: 4,
      })
      toast.success(res.data?.message || `تم توليد (${count}) طاولة بنجاح.`)
      await fetchTables()
    } catch (err) {
      toast.error(err.response?.data?.message || 'تعذر توليد الطاولات تلقائياً.')
    } finally {
      generatingQuickTables.value = false
    }
  }

  /**
   * تسكين السلة على طاولة فارغة أو دمج إضافات على طاولة مشغولة بعملية ذرية
   */
  const assignCartToTable = async (table) => {
    if (!table?.id || isAssigningTable.value || isCheckingOut.value) return null
    if (!validateCartBeforeSubmit()) return null

    isAssigningTable.value = true
    busyTableId.value = table.id

    try {
      const base = buildBaseInvoicePayload([], false)
      const response = await posTableService.assignOrder(table.id, {
        shift_id: base.shift_id,
        partner_id: base.partner_id ?? null,
        customer_name_text: base.customer_name_text,
        discount_type: base.discount_type,
        discount_value: base.discount_value,
        service_charge: base.service_charge,
        delivery_fee: base.delivery_fee,
        notes: base.notes,
        items: base.items,
      })

      const data = response.data?.data || {}
      const action = data.action || 'opened'
      const savedInvoice = data.invoice || null
      const addedItems = Array.isArray(data.added_items) ? data.added_items : []
      const updatedTable = data.table || table

      const totalFormatted = formatCurrency(savedInvoice?.total_amount || 0)
      if (action === 'appended') {
        toast.success(
          `تمت إضافة (${addedItems.length} صنف) إلى (${updatedTable.name}) — الإجمالي: ${totalFormatted}`,
        )
      } else {
        toast.success(`تم فتح (${updatedTable.name}) وحفظ الطلب — الإجمالي: ${totalFormatted}`)
      }

      if (autoPrintKitchenTicket.value && addedItems.length > 0) {
        const ticketHtml = buildKitchenTicketHtml({
          tableName: updatedTable.name,
          section: updatedTable.section,
          invoiceNumber: savedInvoice?.invoice_number || '',
          action,
          cashierName: shiftRef.value?.user?.name || '',
          items: addedItems,
          notes: base.notes || '',
        })
        openThermalReceiptWindow(ticketHtml)
      }

      loyalty.remindCode()
      resetCart(true)
      isTablesViewOpen.value = false
      isTransferMode.value = false
      Promise.allSettled([fetchTables(), fetchSuspendedOrders()])
      return data
    } catch (err) {
      const validationErrs = err.response?.data?.errors
      if (validationErrs && typeof validationErrs === 'object') {
        const firstKey = Object.keys(validationErrs)[0]
        const firstMsg = Array.isArray(validationErrs[firstKey])
          ? validationErrs[firstKey][0]
          : validationErrs[firstKey]
        toast.error(firstMsg || err.response?.data?.message || 'تعذر حفظ طلب الطاولة.')
      } else {
        toast.error(err.response?.data?.message || 'تعذر حفظ أو إضافة الطلب على الطاولة.')
      }
      throw err
    } finally {
      isAssigningTable.value = false
      busyTableId.value = null
    }
  }

  /**
   * السلوك الذكي عند النقر على أي طاولة في شبكة الطاولات حسب سياق السلة الحالي
   */
  const handleTableTap = async (table) => {
    if (!table?.id || isAssigningTable.value || isSuspending.value || isCheckingOut.value) return

    // 1. وضع نقل الطاولة
    if (isTransferMode.value) {
      if (!activeTableId.value || !activeDraftId.value) {
        isTransferMode.value = false
        return
      }
      if (Number(table.id) === Number(activeTableId.value)) {
        toast.info('هذه هي الطاولة الحالية نفسها.')
        return
      }
      if (table.is_occupied) {
        toast.warning(`(${table.name}) مشغولة حالياً — يرجى اختيار طاولة متاحة.`)
        return
      }
      pendingTransferTarget.value = table
      return
    }

    // 2. السلة تحتوي على أصناف جديدة ولم تكن طاولة قيد التعديل => فتح أو إضافة فورية بضغطة واحدة
    if (validCartItems.value.length > 0 && !activeDraftId.value) {
      await assignCartToTable(table)
      return
    }

    // 3. السلة تعرض حالياً طاولة مفتوحة قيد التعديل
    if (activeDraftId.value) {
      if (Number(table.id) === Number(activeTableId.value)) {
        await suspendCurrentCart()
        isTablesViewOpen.value = false
        return
      }
      if (!table.is_occupied && activeTableId.value) {
        pendingTransferTarget.value = table
        return
      }
      if (table.is_occupied && table.active_order?.id) {
        await loadSuspendedOrderToCart(table.active_order, false)
        return
      }
    }

    // 4. السلة فارغة تماماً
    if (table.is_occupied && table.active_order?.id) {
      await loadSuspendedOrderToCart(table.active_order, false)
      return
    }

    // طاولة متاحة والسلة فارغة => تحديدها كطاولة نشطة والانتقال للمنيو
    orderType.value = 'dine_in'
    activeTableId.value = table.id
    tableLabel.value = table.name
    isTablesViewOpen.value = false
    toast.info(`تم اختيار (${table.name}) — اختر الأصناف من المنيو ثم احفظها أو حصّلها.`)
  }

  /**
   * تحصيل فوري لطاولة مشغولة بضغطة واحدة من بطاقتها
   */
  const quickCheckoutTable = async (table) => {
    if (!table?.active_order?.id || isAssigningTable.value || isCheckingOut.value) return
    busyTableId.value = table.id
    try {
      await loadSuspendedOrderToCart(table.active_order, true)
    } finally {
      busyTableId.value = null
    }
  }

  /**
   * تنفيذ نقل الطلب بعد التأكيد
   */
  const confirmTableTransfer = async () => {
    const target = pendingTransferTarget.value
    if (!target?.id || !activeTableId.value || isAssigningTable.value) {
      pendingTransferTarget.value = null
      return
    }

    isAssigningTable.value = true
    busyTableId.value = target.id
    try {
      const res = await posTableService.transfer(activeTableId.value, target.id)
      const data = res.data?.data || {}
      const newTable = data.to_table || target

      activeTableId.value = newTable.id
      tableLabel.value = newTable.name
      pendingTransferTarget.value = null
      isTransferMode.value = false
      isTablesViewOpen.value = false

      toast.success(res.data?.message || `تم نقل الطلب إلى (${newTable.name}) بنجاح.`)
      Promise.allSettled([fetchTables(), fetchSuspendedOrders()])
    } catch (err) {
      toast.error(err.response?.data?.message || 'تعذر نقل الطلب إلى الطاولة المحددة.')
    } finally {
      isAssigningTable.value = false
      busyTableId.value = null
    }
  }

  /**
   * طباعة فاتورة مبدئية (شيك طاولة) حرارية 80mm قبل السداد
   */
  const printActiveTablePreCheck = async () => {
    if (validCartItems.value.length === 0) {
      toast.warning('لا توجد أصناف في السلة لطباعة الفاتورة المبدئية.')
      return
    }
    if (!(await loyalty.ensureFresh())) return
    const html = buildTablePreCheckHtml({
      companyName: import.meta.env.VITE_COMPANY_NAME || '',
      tableName: tableLabel.value || activeTable.value?.name || 'طلب صالة',
      section: activeTable.value?.section || '',
      invoiceNumber: activeDraftNumber.value || '',
      cashierName: shiftRef.value?.user?.name || '',
      customerName: customerNameText.value?.trim() || selectedPartner.value?.name || '',
      items: validCartItems.value,
      subtotal: subtotal.value,
      discountAmount: headerDiscountAmount.value,
      serviceCharge: effectiveServiceCharge.value,
      deliveryFee: effectiveDeliveryFee.value,
      vatAmount: itemsTaxAmount.value,
      grandTotal: grandTotal.value,
      notes: notes.value || '',
    })
    openThermalReceiptWindow(html)
  }

  /**
   * تعليق السلة الحالية أو حفظ/تحديث طاولة مفتوحة كمسودة (draft)
   */
  const suspendCurrentCart = async (customLabel = null) => {
    if (isSuspending.value || isCheckingOut.value || isAssigningTable.value) return null
    if (!validateCartBeforeSubmit()) return null

    // إذا تم تحديد طاولة من الشبكة ولم تكن مسودة قيد التعديل، نستخدم المسار الذري المقفل
    if (!activeDraftId.value && activeTableId.value && effectiveSettings.value.enable_tables) {
      const targetTable = activeTable.value || {
        id: activeTableId.value,
        name: tableLabel.value || `طاولة #${activeTableId.value}`,
      }
      return assignCartToTable(targetTable)
    }

    if (customLabel !== null && effectiveSettings.value.enable_tables) {
      tableLabel.value = String(customLabel).trim()
    }

    isSuspending.value = true
    try {
      const payload = buildBaseInvoicePayload([], false)
      let response

      if (activeDraftId.value) {
        response = await salesInvoiceStore.updateInvoice(activeDraftId.value, payload)
        toast.success(
          tableLabel.value
            ? `تم حفظ تعديلات (${tableLabel.value}) بنجاح.`
            : 'تم تحديث الطلب المعلّق بنجاح.',
        )
      } else {
        response = await salesInvoiceStore.createInvoice(payload)
        toast.success(
          tableLabel.value
            ? `تم حفظ الطاولة (${tableLabel.value}) بنجاح.`
            : 'تم تعليق السلة بنجاح.',
        )
      }

      const saved = response?.data || response
      loyalty.remindCode()
      resetCart(true)
      isTablesViewOpen.value = false
      await Promise.allSettled([fetchSuspendedOrders(), fetchTables()])
      window.dispatchEvent(new CustomEvent('pos:focus-barcode'))
      return saved
    } catch (err) {
      const msg =
        err.response?.data?.message || salesInvoiceStore.error || 'تعذر تعليق السلة الحالية.'
      toast.error(msg)
      throw err
    } finally {
      isSuspending.value = false
    }
  }

  /**
   * استدعاء سلة معلّقة أو طاولة مفتوحة إلى شاشة الكاشير لتعديلها أو تحصيلها
   */
  const loadSuspendedOrderToCart = async (draftSummary, openCheckoutImmediately = false) => {
    if (!draftSummary?.id) return null

    try {
      const fullInvoice = await salesInvoiceStore.fetchInvoice(draftSummary.id)
      if (!fullInvoice) return null

      loyalty.reset()
      activeDraftId.value = fullInvoice.id
      activeDraftNumber.value = fullInvoice.invoice_number || `#${fullInvoice.id}`
      activeTableId.value = fullInvoice.pos_table_id || null
      orderType.value =
        fullInvoice.order_type ||
        (effectiveSettings.value.enable_order_types ? 'dine_in' : 'standard')
      tableLabel.value = fullInvoice.table_label || fullInvoice.pos_table?.name || ''
      discountType.value = fullInvoice.discount_type || 'fixed'
      discountValue.value = Number(fullInvoice.discount_value) || 0
      serviceCharge.value = Number(fullInvoice.service_charge) || 0
      deliveryFee.value = Number(fullInvoice.delivery_fee) || 0
      notes.value = fullInvoice.notes || ''
      customerNameText.value = fullInvoice.customer_name_text || ''

      if (
        fullInvoice.partner_id &&
        Number(fullInvoice.partner_id) !== Number(terminalRef.value?.default_partner_id)
      ) {
        partnerId.value = fullInvoice.partner_id
      } else {
        partnerId.value = null
      }

      cartItems.value = (fullInvoice.items || []).map((it) => {
        const normalizedUnits = normalizeProductUnits(it.available_units)
        const matched = findMatchedUnit(normalizedUnits, it.unit_id, null)
        const catalogMatch = (catalogProducts.value || []).find(
          (p) => Number(p.id) === Number(it.product_id),
        )
        const effectivePolicy =
          it.effective_inventory_policy ||
          (catalogMatch ? resolveProductEffectivePolicy(catalogMatch) : null) ||
          (it.product_type === 'service'
            ? 'no_stock_deduction'
            : it.inventory_policy || 'direct_deduction')

        const resolvedBaseStock =
          effectivePolicy === 'no_stock_deduction'
            ? null
            : effectivePolicy === 'auto_deduct_bom_on_sale' && catalogMatch
              ? Number(catalogMatch.producible_quantity ?? catalogMatch.available_quantity ?? 0)
              : it.current_stock !== undefined && it.current_stock !== null
                ? Number(it.current_stock)
                : null

        const line = {
          uid: `draft_${it.id || it.product_id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          id: it.id || null,
          product_id: Number(it.product_id),
          product_name: it.product_name || '',
          sku: it.product_code || '',
          product_unit_id: matched?.id || null,
          unit_id: it.unit_id ?? matched?.unit_id ?? null,
          unit_name: it.unit_name || matched?.unit_name || 'وحدة',
          quantity: Number(it.quantity) || 1,
          unit_price: Number(it.unit_price) || 0,
          min_allowed_price: matched?.min_allowed_price || 0,
          discount_type: it.discount_type || 'fixed',
          discount_value: Number(it.discount_value) || 0,
          discount_amount: Number(it.discount_amount) || 0,
          tax_rate: Number(it.tax_rate) || 0,
          tax_amount: Number(it.tax_amount) || 0,
          subtotal: Number(it.subtotal) || 0,
          total_amount: Number(it.total_amount) || 0,
          base_stock: resolvedBaseStock,
          inventory_policy: effectivePolicy,
          available_units: normalizedUnits,
          is_price_overridden: true,
          notes: it.notes || '',
          _flashing: false,
          _popping: false,
          _flashTimer: null,
          _popTimer: null,
        }
        recalculateLine(line)
        return line
      })

      ensureTrailingEmptyRow()
      isSuspendedDrawerOpen.value = false
      isTablesViewOpen.value = false
      isTransferMode.value = false

      if (openCheckoutImmediately) {
        // مع الولاء تفتح النافذة وتحسب العروض أمام الكاشير
        if (loyalty.isEnabled) openCheckoutModal()
        else isCheckoutModalOpen.value = true
      } else {
        toast.info(
          fullInvoice.table_label
            ? `تم استدعاء الطاولة (${fullInvoice.table_label}) للتعديل.`
            : `تم استدعاء السلة المعلّقة (${activeDraftNumber.value}).`,
        )
      }

      return fullInvoice
    } catch (err) {
      toast.error(salesInvoiceStore.error || 'تعذر تحميل بيانات الطلب المعلّق.')
      throw err
    }
  }

  /**
   * حذف سلة/طاولة معلّقة
   */
  const deleteSuspendedOrder = async (draft) => {
    if (!draft?.id) return
    try {
      await salesInvoiceStore.deleteInvoice(draft.id)
      if (activeDraftId.value === draft.id) {
        resetCart(true)
      }
      await Promise.allSettled([fetchSuspendedOrders(), fetchTables()])
      toast.success('تم حذف الطلب المعلّق بنجاح.')
    } catch (err) {
      toast.error(err.response?.data?.message || salesInvoiceStore.error || 'تعذر حذف الطلب المعلّق.')
    }
  }

  // =========================================================
  // 12. التحصيل السريع وإغلاق الفاتورة (POS Checkout أو ترقية المسودة)
  // =========================================================
  // النافذة تفتح فوراً، ويبقى التأكيد مقفلاً فيها حتى يكتمل حساب العروض
  const openCheckoutModal = () => {
    if (isCheckoutModalOpen.value || !validateCartBeforeSubmit()) return
    isCheckoutModalOpen.value = true
    loyalty.ensureFresh()
  }

  const confirmCheckout = async (paymentsPayload) => {
    if (isCheckingOut.value) return null
    if (!validateCartBeforeSubmit()) return null

    isCheckingOut.value = true
    try {
      const shownTotal = grandTotal.value
      if (!(await loyalty.ensureFresh())) return null
      if (grandTotal.value !== shownTotal) {
        toast.warning('تغيّر الإجمالي بعد حساب العروض. راجع المبلغ ثم أكّد مرة أخرى.')
        return null
      }

      let response
      const wasDraft = Boolean(activeDraftId.value)

      if (wasDraft) {
        const payload = buildBaseInvoicePayload(paymentsPayload, true)
        response = await salesInvoiceStore.updateInvoice(activeDraftId.value, payload)
      } else {
        const payload = buildBaseInvoicePayload(paymentsPayload)
        response = await salesInvoiceStore.posCheckout(payload)
      }

      const savedSale = response?.data || response
      const loyaltyMessage = loyalty.savedMessage(savedSale)

      lastSavedSale.value = savedSale
      isCheckoutModalOpen.value = false
      resetCart(true)

      toast.success(
        `تم ترحيل الفاتورة (${savedSale?.invoice_number || '#' + (savedSale?.id || '')}) بنجاح.${loyaltyMessage}`,
      )

      if (posChannel) {
        posChannel.postMessage({
          type: 'SALE_SAVED',
          saleId: savedSale?.id,
          shiftId: shiftId.value,
          timestamp: Date.now(),
        })
      }

      if (autoPreviewAfterSave.value && savedSale) {
        previewSaleData.value = savedSale
        isPreviewModalOpen.value = true
      }

      const bgTasks = [fetchSuspendedOrders()]
      if (effectiveSettings.value.enable_tables) {
        bgTasks.push(fetchTables())
      }
      if (shouldLoadCatalog.value) {
        bgTasks.push(loadCatalog())
      }
      Promise.allSettled(bgTasks)

      window.dispatchEvent(new CustomEvent('pos:focus-barcode'))
      return savedSale
    } catch (err) {
      if (await loyalty.recoverFrom(err)) return null

      const validationErrs = err.response?.data?.errors
      if (validationErrs && typeof validationErrs === 'object') {
        const firstKey = Object.keys(validationErrs)[0]
        const firstMsg = Array.isArray(validationErrs[firstKey])
          ? validationErrs[firstKey][0]
          : validationErrs[firstKey]
        toast.error(firstMsg || err.response?.data?.message || 'يرجى مراجعة بيانات الفاتورة.')
      } else {
        toast.error(
          err.response?.data?.message ||
            salesInvoiceStore.error ||
            'فشلت عملية التحصيل وترحيل الفاتورة.',
        )
      }
      throw err
    } finally {
      isCheckingOut.value = false
    }
  }

  const openLastSavedPreview = () => {
    if (!lastSavedSale.value) {
      toast.info('لا توجد فاتورة مرحّلة في هذه الجلسة بعد.')
      return
    }
    previewSaleData.value = lastSavedSale.value
    isPreviewModalOpen.value = true
  }

  // =========================================================
  // 13. وضع ملء الشاشة والعميل المختار
  // =========================================================
  const selectedPartner = computed(() => {
    const id = partnerId.value || terminalRef.value?.default_partner_id
    if (!id) return null
    if (
      terminalRef.value?.default_partner &&
      Number(terminalRef.value.default_partner.id) === Number(id)
    ) {
      return terminalRef.value.default_partner
    }
    return customerStore.getCustomerById(id)
  })

  const checkFullscreen = () => {
    isFullscreen.value = Boolean(
      document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement,
    )
  }

  const toggleFullscreen = async () => {
    try {
      if (!isFullscreen.value) {
        const root = document.documentElement
        if (root.requestFullscreen) await root.requestFullscreen()
        else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen()
      } else {
        if (document.exitFullscreen) await document.exitFullscreen()
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen()
      }
    } catch (err) {
      console.warn('تعذر تبديل وضع ملء الشاشة:', err)
    }
  }

  // =========================================================
  // 14. التهيئة الأولية عند فتح أو تغيير الوردية
  // =========================================================
  const initializeSession = async () => {
    if (!shiftId.value || !terminalId.value) return

    const restored = restoreCartFromStorage()
    if (!restored) {
      orderType.value = effectiveSettings.value.enable_order_types ? 'dine_in' : 'standard'
      ensureTrailingEmptyRow()
    }

    const tasks = [fetchSuspendedOrders()]

    if (effectiveSettings.value.enable_tables) {
      tasks.push(fetchTables())
    }

    if (shouldLoadCatalog.value) {
      tasks.push(loadCatalog())
    }

    if (!customerStore.isSelectorLoaded) {
      tasks.push(customerStore.fetchCustomersSelector().catch(() => []))
    }

    await Promise.allSettled(tasks)
  }

  watch(
    [shiftId, terminalId],
    ([newShiftId, newTerminalId]) => {
      if (newShiftId && newTerminalId) {
        initializeSession()
      }
    },
    { immediate: true },
  )

  if (typeof document !== 'undefined') {
    document.addEventListener('fullscreenchange', checkFullscreen)
    document.addEventListener('webkitfullscreenchange', checkFullscreen)
  }

  onBeforeUnmount(() => {
    cartItems.value.forEach((item) => {
      if (item._flashTimer) clearTimeout(item._flashTimer)
      if (item._popTimer) clearTimeout(item._popTimer)
    })
    if (typeof document !== 'undefined') {
      document.removeEventListener('fullscreenchange', checkFullscreen)
      document.removeEventListener('webkitfullscreenchange', checkFullscreen)
    }
    if (posChannel) {
      posChannel.close()
    }
  })

  return {
    // بيانات الوردية والنقطة والوضع
    shiftId,
    terminalId,
    uiMode,
    isTouchMenu,
    isRetailBarcode,
    effectiveSettings,
    shouldLoadCatalog,

    // الكتالوج والبحث المعزول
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

    // السلة وحالة الطلب
    cartItems,
    validCartItems,
    activeDraftId,
    activeDraftNumber,
    activeTableId,
    activeTable,
    orderType,
    tableLabel,
    discountType,
    discountValue,
    serviceCharge,
    deliveryFee,
    notes,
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
    assignCartToTable,
    handleTableTap,
    quickCheckoutTable,
    confirmTableTransfer,
    printActiveTablePreCheck,

    // الحسابات المالية
    subtotal,
    itemsTaxAmount,
    headerDiscountAmount,
    effectiveServiceCharge,
    effectiveDeliveryFee,
    grandTotal,
    totalItemsCount,
    totalQuantityCount,
    hasMinPriceViolation,
    getLineMinAllowedPrice,
    isLinePriceBelowMin,
    getLineAvailableStock,
    getProductQtyInCart,

    // إجراءات السلة والصفوف
    appendEmptyCartRow,
    ensureTrailingEmptyRow,
    clearLineProduct,
    selectProductInRow,
    addScannedProduct,
    addProductToCart,
    updateLineQuantity,
    incrementLineQuantity,
    decrementLineQuantity,
    updateLineUnit,
    updateLinePrice,
    updateLineDiscount,
    removeCartItem,
    resetCart,

    // السلال المعلّقة والطاولات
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
    initializeSession,
  }
}
