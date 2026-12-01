// src/modules/sales/views/pos/composables/usePosCashier.js
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useToast } from 'vue-toastification'
import posTerminalService from '@/modules/sales/services/posTerminal.service'
import salesInvoiceService from '@/modules/sales/services/salesInvoice.service'
import { useSalesInvoiceStore } from '@/modules/sales/stores/salesInvoiceStore'
import { useCustomerStore } from '@/modules/sales/stores/customerStore'

const STORAGE_KEY_AUTO_PREVIEW = 'erp_pos_auto_preview'
const BROADCAST_CHANNEL_NAME = 'erp_pos_sales_channel'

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
  // 5. الحسابات المالية (مطابقة لـ StoreSalesInvoiceRequest)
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
    roundMoney(cartItems.value.reduce((sum, item) => sum + (Number(item.subtotal) || 0), 0)),
  )

  const itemsTaxAmount = computed(() =>
    roundMoney(cartItems.value.reduce((sum, item) => sum + (Number(item.tax_amount) || 0), 0)),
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

  const totalItemsCount = computed(() => cartItems.value.length)

  const totalQuantityCount = computed(() =>
    roundMoney(cartItems.value.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)),
  )

  const hasMinPriceViolation = computed(() =>
    cartItems.value.some((item) => isLinePriceBelowMin(item)),
  )

  // =========================================================
  // 6. أدوات الوحدات والحد الأدنى للسعر والمخزون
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
    const minPrice = getLineMinAllowedPrice(line)
    if (minPrice <= 0) return false
    return (Number(line.unit_price) || 0) < minPrice
  }

  const getLineAvailableStock = (line) => {
    if (line.base_stock === null || line.base_stock === undefined) return null
    const unit = findMatchedUnit(line.available_units, line.unit_id, line.product_unit_id)
    const factor = unit?.conversion_factor > 0 ? unit.conversion_factor : 1
    return roundMoney(Number(line.base_stock) / factor)
  }

  const triggerLineFeedback = (line, withFlash = true) => {
    if (withFlash) {
      line._flashing = false
      setTimeout(() => {
        line._flashing = true
      }, 10)
      setTimeout(() => {
        line._flashing = false
      }, 780)
    }
    line._popping = false
    setTimeout(() => {
      line._popping = true
    }, 10)
    setTimeout(() => {
      line._popping = false
    }, 380)
  }

  // =========================================================
  // 7. الحماية المحلية للسلة في localStorage مرتبطة بـ shift.id
  // =========================================================
  const getCartStorageKey = () => (shiftId.value ? `erp_pos_cart_shift_${shiftId.value}` : null)

  const saveCartToStorage = () => {
    const key = getCartStorageKey()
    if (!key) return

    try {
      const serializedItems = cartItems.value.map((item) => ({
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
        discount_type: item.discount_type || 'fixed',
        discount_value: Number(item.discount_value) || 0,
        tax_rate: Number(item.tax_rate) || 0,
        base_stock: item.base_stock ?? null,
        available_units: item.available_units || [],
        notes: item.notes || '',
      }))

      const snapshot = {
        shift_id: shiftId.value,
        activeDraftId: activeDraftId.value,
        activeDraftNumber: activeDraftNumber.value,
        orderType: orderType.value,
        tableLabel: tableLabel.value,
        discountType: discountType.value,
        discountValue: discountValue.value,
        serviceCharge: serviceCharge.value,
        deliveryFee: deliveryFee.value,
        notes: notes.value,
        partnerId: partnerId.value,
        customerNameText: customerNameText.value,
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

      cartItems.value = (Array.isArray(parsed.items) ? parsed.items : []).map((it) => {
        const line = {
          ...it,
          uid: it.uid || `${it.product_id}_${it.unit_id}_${Date.now()}_${Math.random()}`,
          _flashing: false,
          _popping: false,
        }
        recalculateLine(line)
        return line
      })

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
      orderType,
      tableLabel,
      discountType,
      discountValue,
      serviceCharge,
      deliveryFee,
      notes,
      partnerId,
      customerNameText,
    ],
    () => {
      if (shiftId.value) {
        saveCartToStorage()
      }
    },
    { deep: true },
  )

  // =========================================================
  // 8. عمليات إضافة وتعديل وحذف أصناف السلة
  // =========================================================
  const addProductToCart = (product, quantityToAdd = null, preferredUnit = null) => {
    if (!product || !product.id) return null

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

    // دمج التكرار التلقائي لنفس الصنف ونفس الوحدة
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
      unit_price: Number(resolvedPrice) || 0,
      min_allowed_price: Number(minAllowed) || 0,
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
      available_units: normalizedUnits,
      notes: '',
      _flashing: false,
      _popping: false,
    }

    recalculateLine(newLine)
    cartItems.value.push(newLine)
    triggerLineFeedback(newLine, false)
    return newLine
  }

  const updateLineQuantity = (index, newQuantity) => {
    const line = cartItems.value[index]
    if (!line) return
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
    if (!line) return
    line.quantity = roundMoney((Number(line.quantity) || 0) + step)
    recalculateLine(line)
    triggerLineFeedback(line, false)
  }

  const decrementLineQuantity = (index, step = 1) => {
    const line = cartItems.value[index]
    if (!line) return
    const nextQty = roundMoney((Number(line.quantity) || 0) - step)
    if (nextQty <= 0) {
      removeCartItem(index)
      return
    }
    line.quantity = nextQty
    recalculateLine(line)
  }

  const updateLineUnit = (index, targetUnitId) => {
    const line = cartItems.value[index]
    if (!line) return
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
      cartItems.value.splice(index, 1)
      return
    }

    line.product_unit_id = matched.id
    line.unit_id = matched.unit_id
    line.unit_name = matched.unit_name
    line.unit_price = Number(matched.resolved_price) || 0
    line.min_allowed_price = Number(matched.min_allowed_price) || 0
    recalculateLine(line)
  }

  const updateLinePrice = (index, newPrice) => {
    const line = cartItems.value[index]
    if (!line) return
    const parsed = Number(newPrice)
    line.unit_price = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
    recalculateLine(line)
  }

  const updateLineDiscount = (index, value, type = null) => {
    const line = cartItems.value[index]
    if (!line) return
    if (type) line.discount_type = type
    const parsed = Number(value)
    line.discount_value = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
    recalculateLine(line)
  }

  const removeCartItem = (index) => {
    if (index < 0 || index >= cartItems.value.length) return
    cartItems.value.splice(index, 1)
  }

  const getProductQtyInCart = (productId) => {
    return roundMoney(
      cartItems.value
        .filter((item) => Number(item.product_id) === Number(productId))
        .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    )
  }

  const resetCart = (keepDraftCleared = true) => {
    cartItems.value = []
    if (keepDraftCleared) {
      activeDraftId.value = null
      activeDraftNumber.value = ''
    }
    orderType.value = effectiveSettings.value.enable_order_types ? 'dine_in' : 'standard'
    tableLabel.value = ''
    discountType.value = 'fixed'
    discountValue.value = 0
    serviceCharge.value = 0
    deliveryFee.value = 0
    notes.value = ''
    partnerId.value = null
    customerNameText.value = ''
    clearCartStorage()
  }

  // =========================================================
  // 9. الكتالوج والبحث الفوري المعزول بنقطة البيع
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

  // دعم معامل الضرب مثل "3*628100..." قبل الباركود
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

  const searchTerminalProducts = async (rawQuery, limit = 15) => {
    const { multiplier, cleanQuery } = parseMultiplierQuery(rawQuery)
    if (!terminalId.value || !cleanQuery) {
      searchResults.value = []
      return { results: [], multiplier }
    }

    searchingProducts.value = true
    try {
      const response = await posTerminalService.searchProducts(terminalId.value, {
        q: cleanQuery,
        limit,
      })
      const results = Array.isArray(response.data?.data) ? response.data.data : []
      searchResults.value = results
      return { results, multiplier }
    } catch (err) {
      console.error('فشل البحث الفوري المعزول:', err)
      searchResults.value = []
      return { results: [], multiplier }
    } finally {
      searchingProducts.value = false
    }
  }

  // تنفيذ مسح باركود أو Enter فوري وإضافة الصنف للسلة مباشرة عند المطابقة
  const scanOrAddByQuery = async (rawQuery) => {
    const { results, multiplier } = await searchTerminalProducts(rawQuery, 15)

    if (results.length === 0) {
      toast.warning('لم يتم العثور على صنف مطابق ضمن أصناف نقطة البيع.')
      return { added: false, results: [] }
    }

    const exactBarcode = results.find((p) => Boolean(p.matched_barcode))
    const chosen = exactBarcode || (results.length === 1 ? results[0] : null)

    if (chosen) {
      addProductToCart(chosen, multiplier)
      searchResults.value = []
      return { added: true, product: chosen, results: [] }
    }

    // أكثر من نتيجة اسمية: نترك القائمة مفتوحة ليختار الكاشير
    return { added: false, results }
  }

  // =========================================================
  // 10. السلال المعلّقة والطاولات المفتوحة (Drafts)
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

  // استدعاء عميل افتراضي احتياطي فقط إذا لم تكن نقطة البيع مربوطة بعميل افتراضي ولم يختر الكاشير عميلاً
  const resolveFallbackPartnerId = () => {
    if (partnerId.value) return Number(partnerId.value)
    if (terminalRef.value?.default_partner_id) return null // الباك إند يورّثه تلقائياً

    const list = customerStore.selectorCustomers || []
    const cashCustomer = list.find((c) => {
      const name = (c.name || '').trim()
      return name.includes('عميل عام') || name.includes('عميل مباشر') || name.includes('نقدي')
    })
    return cashCustomer?.id || list[0]?.id || null
  }

  const validateCartBeforeSubmit = () => {
    if (!shiftId.value) {
      toast.error('لا توجد وردية مفتوحة حالياً.')
      return false
    }

    if (cartItems.value.length === 0) {
      toast.warning('السلة فارغة — أضف صنفاً واحداً على الأقل أولاً.')
      return false
    }

    for (let i = 0; i < cartItems.value.length; i++) {
      const item = cartItems.value[i]
      if (!item.product_id || Number(item.quantity) <= 0) {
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
      items: cartItems.value.map((item) => ({
        id: item.id || undefined,
        product_id: Number(item.product_id),
        unit_id: item.unit_id ? Number(item.unit_id) : null,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        discount_type: item.discount_type || 'fixed',
        discount_value: Math.max(0, roundMoney(item.discount_value)),
        tax_rate: Math.max(0, Number(item.tax_rate) || 0),
        notes: item.notes?.trim() ? item.notes.trim() : null,
      })),
      payments,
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
   * تعليق السلة الحالية أو حفظ/تحديث طاولة مفتوحة كمسودة (draft)
   */
  const suspendCurrentCart = async (customLabel = null) => {
    if (isSuspending.value || isCheckingOut.value) return null
    if (!validateCartBeforeSubmit()) return null

    if (customLabel !== null && effectiveSettings.value.enable_tables) {
      tableLabel.value = String(customLabel).trim()
    }

    isSuspending.value = true
    try {
      const payload = buildBaseInvoicePayload([], false)
      let response

      if (activeDraftId.value) {
        response = await salesInvoiceStore.updateInvoice(activeDraftId.value, payload)
        toast.success('تم تحديث الطلب المعلّق بنجاح.')
      } else {
        response = await salesInvoiceStore.createInvoice(payload)
        toast.success(
          tableLabel.value
            ? `تم حفظ الطاولة (${tableLabel.value}) بنجاح.`
            : 'تم تعليق السلة بنجاح.',
        )
      }

      const saved = response?.data || response
      resetCart(true)
      await fetchSuspendedOrders()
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

      activeDraftId.value = fullInvoice.id
      activeDraftNumber.value = fullInvoice.invoice_number || `#${fullInvoice.id}`
      orderType.value =
        fullInvoice.order_type ||
        (effectiveSettings.value.enable_order_types ? 'dine_in' : 'standard')
      tableLabel.value = fullInvoice.table_label || ''
      discountType.value = fullInvoice.discount_type || 'fixed'
      discountValue.value = Number(fullInvoice.discount_value) || 0
      serviceCharge.value = Number(fullInvoice.service_charge) || 0
      deliveryFee.value = Number(fullInvoice.delivery_fee) || 0
      notes.value = fullInvoice.notes || ''
      customerNameText.value = fullInvoice.customer_name_text || ''

      // نثبت العميل فقط إذا كان مختلفاً عن العميل الافتراضي للنقطة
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
          base_stock:
            it.current_stock !== undefined && it.current_stock !== null
              ? Number(it.current_stock)
              : null,
          available_units: normalizedUnits,
          notes: it.notes || '',
          _flashing: false,
          _popping: false,
        }
        recalculateLine(line)
        return line
      })

      isSuspendedDrawerOpen.value = false

      if (openCheckoutImmediately) {
        isCheckoutModalOpen.value = true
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
      await fetchSuspendedOrders()
      toast.success('تم حذف الطلب المعلّق بنجاح.')
    } catch (err) {
      toast.error(salesInvoiceStore.error || 'تعذر حذف الطلب المعلّق.')
    }
  }

  // =========================================================
  // 11. التحصيل السريع وإغلاق الفاتورة (POS Checkout أو ترقية المسودة)
  // =========================================================
  const openCheckoutModal = () => {
    if (!validateCartBeforeSubmit()) return
    isCheckoutModalOpen.value = true
  }

  const confirmCheckout = async (paymentsPayload) => {
    if (isCheckingOut.value) return null
    if (!validateCartBeforeSubmit()) return null

    isCheckingOut.value = true
    try {
      let response
      const wasDraft = Boolean(activeDraftId.value)

      if (wasDraft) {
        // تعديل وإغلاق وترحيل السلة/الطاولة المعلّقة ذرياً في طلب واحد
        const payload = buildBaseInvoicePayload(paymentsPayload, true)
        response = await salesInvoiceStore.updateInvoice(activeDraftId.value, payload)
      } else {
        // بيع كاشير فوري في خطوة واحدة
        const payload = buildBaseInvoicePayload(paymentsPayload)
        response = await salesInvoiceStore.posCheckout(payload)
      }

      const savedSale = response?.data || response

      lastSavedSale.value = savedSale
      isCheckoutModalOpen.value = false
      resetCart(true)

      toast.success(
        `تم ترحيل الفاتورة (${savedSale?.invoice_number || '#' + (savedSale?.id || '')}) بنجاح.`,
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

      // تحديث المسودات والكتالوج بالخلفية لتحديث الأرصدة
      const bgTasks = [fetchSuspendedOrders()]
      if (shouldLoadCatalog.value) {
        bgTasks.push(loadCatalog())
      }
      Promise.allSettled(bgTasks)

      window.dispatchEvent(new CustomEvent('pos:focus-barcode'))
      return savedSale
    } catch (err) {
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
  // 12. وضع ملء الشاشة والعميل المختار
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
  // 13. التهيئة الأولية عند فتح أو تغيير الوردية
  // =========================================================
  const initializeSession = async () => {
    if (!shiftId.value || !terminalId.value) return

    // استعادة السلة المحفوظة لهذه الوردية أو ضبط الإعدادات الافتراضية
    const restored = restoreCartFromStorage()
    if (!restored) {
      orderType.value = effectiveSettings.value.enable_order_types ? 'dine_in' : 'standard'
    }

    const tasks = [fetchSuspendedOrders()]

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
    scanOrAddByQuery,

    // السلة وحالة الطلب
    cartItems,
    activeDraftId,
    activeDraftNumber,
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
