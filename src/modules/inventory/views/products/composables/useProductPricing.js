// src/modules/inventory/composables/useProductPricing.js
import { ref } from 'vue'

const STORAGE_KEY_ROUNDING_STEP = 'erp_inventory_pricing_rounding_step'
const STORAGE_KEY_ROUNDING_MODE = 'erp_inventory_pricing_rounding_mode'

export const PRICING_ROUNDING_STEPS = [
  { value: 0, label: 'بدون' },
  { value: 50, label: '50' },
  { value: 100, label: '100' },
  { value: 500, label: '500' },
  { value: 1000, label: '1000' },
]

export const PRICING_ROUNDING_MODES = [
  { value: 'ceil', label: 'للأعلى' },
  { value: 'round', label: 'لأقرب مضاعف' },
]

/**
 * قراءة خطوة التقريب المحفوظة في المتصفح
 */
const readSavedRoundingStep = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ROUNDING_STEP)
    const parsed = Number(raw)
    if ([0, 50, 100, 500, 1000].includes(parsed)) {
      return parsed
    }
  } catch {
    // تجاهل في حال تقييد التخزين المحلي
  }
  return 0
}

/**
 * قراءة نمط التقريب المحفوظ في المتصفح (للأعلى أو لأقرب مضاعف)
 */
const readSavedRoundingMode = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ROUNDING_MODE)
    if (raw === 'ceil' || raw === 'round') {
      return raw
    }
  } catch {
    // تجاهل في حال تقييد التخزين المحلي
  }
  return 'ceil'
}

/**
 * حساب نسبة هامش الربح من سعر البيع (%)
 * المعادلة المعتمدة في النظام: ((سعر البيع - التكلفة) / سعر البيع) * 100
 */
export const calculateMargin = (unitCost, salePrice) => {
  const cost = Number(unitCost) || 0
  const sale = Number(salePrice) || 0
  if (sale <= 0) return null

  const margin = ((sale - cost) / sale) * 100
  return Number(margin.toFixed(4))
}

/**
 * حساب سعر البيع الدقيق (قبل التقريب) انطلاقاً من التكلفة ونسبة هامش الربح المستهدفة
 */
export const calculateRawSalePrice = (unitCost, targetMargin) => {
  const cost = Number(unitCost) || 0
  const margin = Number(targetMargin)

  if (cost <= 0) return 0
  if (!Number.isFinite(margin) || margin >= 100) return cost

  const rawSale = cost / (1 - margin / 100)
  return Math.max(0, Number(rawSale.toFixed(4)))
}

/**
 * حساب سعر التكلفة عكسياً انطلاقاً من سعر البيع ونسبة هامش الربح المستهدفة
 * يحافظ على دقة 4 خانات عشرية لتطابق عمود cost_price في قاعدة البيانات
 */
export const calculateCostFromSalePrice = (salePrice, targetMargin) => {
  const sale = Number(salePrice) || 0
  const margin = Number(targetMargin)

  if (sale <= 0) return 0
  if (!Number.isFinite(margin) || margin >= 100) return sale

  const cost = sale * (1 - margin / 100)
  return Math.max(0, Number(cost.toFixed(4)))
}

/**
 * تطبيق قاعدة تقريب الكسور على السعر المحسوب
 */
export const applyPriceRounding = (rawPrice, step = 0, mode = 'ceil') => {
  const price = Number(rawPrice) || 0
  const s = Number(step) || 0

  if (price <= 0) return 0
  if (s <= 0) return Number(price.toFixed(2))

  // تطبيع الرقم إلى 4 خانات عشرية لمنع أخطاء الفاصلة العائمة في JavaScript
  const normalized = Number(price.toFixed(4))

  if (mode === 'round') {
    return Math.round(normalized / s) * s
  }

  return Math.ceil(normalized / s) * s
}

/**
 * استخراج نسبة الربح الصالحة لسطر سعري (إما المحفوظة أو المستنتجة من التكلفة والسعر السابقين)
 */
const resolveEffectiveMargin = (priceRow, previousUnitCost) => {
  if (
    priceRow.profit_margin !== null &&
    priceRow.profit_margin !== undefined &&
    priceRow.profit_margin !== ''
  ) {
    const stored = Number(priceRow.profit_margin)
    if (Number.isFinite(stored) && stored < 100) {
      return Number(stored.toFixed(4))
    }
  }

  const prevSale = Number(priceRow.price) || 0
  const prevCost = Number(previousUnitCost) || 0
  if (prevSale > 0 && prevCost > 0) {
    return calculateMargin(prevCost, prevSale)
  }

  return null
}

/**
 * Composable لإدارة منطق التسعير التبادلي وتثبيت النسبة وتقريب الكسور
 */
export function useProductPricing() {
  const isMarginLocked = ref(false)
  const roundingStep = ref(readSavedRoundingStep())
  const roundingMode = ref(readSavedRoundingMode())

  const setRoundingStep = (step) => {
    const numericStep = Number(step) || 0
    roundingStep.value = numericStep
    try {
      localStorage.setItem(STORAGE_KEY_ROUNDING_STEP, String(numericStep))
    } catch {
      // تجاهل
    }
  }

  const setRoundingMode = (mode) => {
    if (mode !== 'ceil' && mode !== 'round') return
    roundingMode.value = mode
    try {
      localStorage.setItem(STORAGE_KEY_ROUNDING_MODE, mode)
    } catch {
      // تجاهل
    }
  }

  /**
   * 1. عند تعديل سعر التكلفة الأساسي (cost_price):
   * - إذا كان القفل مفعلاً: يعيد حساب أسعار البيع لجميع الوحدات وقوائم الأسعار وفق نسبة كل صف مع التقريب.
   * - إذا كان القفل مطفأً: يُبقي أسعار البيع كما هي ويُحدّث نسبة الربح المحفوظة لكل صف.
   */
  const computeModelAfterCostChange = (model, newBaseCost) => {
    const nextCost = Math.max(0, Number(newBaseCost) || 0)
    const prevBaseCost = Number(model.cost_price) || 0
    const units = Array.isArray(model.units) ? model.units : []

    const updatedUnits = units.map((unit) => {
      const factor = Number(unit.conversion_factor) > 0 ? Number(unit.conversion_factor) : 1
      const prevUnitCost = prevBaseCost * factor
      const nextUnitCost = nextCost * factor
      const prices = Array.isArray(unit.prices) ? unit.prices : []

      const updatedPrices = prices.map((priceRow) => {
        if (isMarginLocked.value) {
          const targetMargin = resolveEffectiveMargin(priceRow, prevUnitCost)
          if (targetMargin !== null && targetMargin < 100 && nextUnitCost > 0) {
            const rawSale = calculateRawSalePrice(nextUnitCost, targetMargin)
            const roundedSale = applyPriceRounding(rawSale, roundingStep.value, roundingMode.value)
            return {
              ...priceRow,
              price: roundedSale,
              profit_margin: targetMargin,
            }
          }
          return { ...priceRow }
        }

        // وضع التعديل الحر (القفل مطفأ): تحديث نسبة الربح بناءً على التكلفة الجديدة وسعر البيع الحالي
        const currentSale = Number(priceRow.price) || 0
        return {
          ...priceRow,
          profit_margin: currentSale > 0 ? calculateMargin(nextUnitCost, currentSale) : null,
        }
      })

      return {
        ...unit,
        prices: updatedPrices,
      }
    })

    return {
      ...model,
      cost_price: nextCost,
      units: updatedUnits,
    }
  }

  /**
   * 2. عند تعديل سعر البيع المباشر للوحدة الأساسية:
   * - إذا كان القفل مفعلاً: يحسب سعر التكلفة عكسياً بنفس النسبة المثبتة، ويُحدّث بقية الوحدات/القوائم تبعاً للتكلفة الجديدة.
   * - إذا كان القفل مطفأً: يُبقي التكلفة ثابتة ويُحدّث نسبة الربح لهذا السطر.
   */
  const computeModelAfterBaseSaleChange = (model, newBaseSalePrice, defaultPriceListId = null) => {
    const nextSale = Math.max(0, Number(newBaseSalePrice) || 0)
    const prevBaseCost = Number(model.cost_price) || 0
    const units = Array.isArray(model.units) ? [...model.units] : []

    if (units.length === 0) {
      const initialMargin =
        nextSale > 0 && prevBaseCost > 0 ? calculateMargin(prevBaseCost, nextSale) : null
      return {
        ...model,
        units: [
          {
            unit_id: null,
            conversion_factor: 1,
            is_base_unit: true,
            is_purchase_unit: model.can_be_purchased ?? true,
            is_sale_unit: model.can_be_sold ?? true,
            barcodes: [''],
            prices: [
              {
                price_list_id: defaultPriceListId,
                price: nextSale,
                profit_margin: initialMargin,
                min_quantity: 1,
              },
            ],
          },
        ],
      }
    }

    const baseIdxFound = units.findIndex((u) => u.is_base_unit)
    const baseIdx = baseIdxFound !== -1 ? baseIdxFound : 0
    const baseUnit = { ...units[baseIdx] }
    const basePrices = [...(baseUnit.prices || [])]

    if (basePrices.length === 0) {
      basePrices.push({
        price_list_id: defaultPriceListId,
        price: 0,
        profit_margin: null,
        min_quantity: 1,
      })
    }

    const primaryPriceRow = { ...basePrices[0] }
    const targetMargin = isMarginLocked.value
      ? resolveEffectiveMargin(primaryPriceRow, prevBaseCost)
      : null

    // أ) القفل مفعّل وتوجد نسبة مستهدفة صالحة -> حساب التكلفة عكسياً وتحديث بقية الوحدات/القوائم
    if (isMarginLocked.value && targetMargin !== null && targetMargin < 100 && nextSale > 0) {
      const nextBaseCost = calculateCostFromSalePrice(nextSale, targetMargin)

      basePrices[0] = {
        ...primaryPriceRow,
        price_list_id: primaryPriceRow.price_list_id || defaultPriceListId,
        price: nextSale,
        profit_margin: targetMargin,
        min_quantity: primaryPriceRow.min_quantity || 1,
      }
      baseUnit.prices = basePrices
      units[baseIdx] = baseUnit

      // تحديث بقية الأسعار في الوحدة الأساسية والوحدات الإضافية وفق التكلفة الجديدة
      const syncedUnits = units.map((unit, uIdx) => {
        const factor = Number(unit.conversion_factor) > 0 ? Number(unit.conversion_factor) : 1
        const prevUnitCost = prevBaseCost * factor
        const nextUnitCost = nextBaseCost * factor
        const unitPrices = Array.isArray(unit.prices) ? unit.prices : []

        const updatedPrices = unitPrices.map((pRow, pIdx) => {
          // السطر الأساسي الذي عدّله المستخدم للتو يبقى كما أدخله تماماً
          if (uIdx === baseIdx && pIdx === 0) {
            return pRow
          }

          const rowMargin = resolveEffectiveMargin(pRow, prevUnitCost)
          if (rowMargin !== null && rowMargin < 100 && nextUnitCost > 0) {
            const rawSale = calculateRawSalePrice(nextUnitCost, rowMargin)
            const roundedSale = applyPriceRounding(rawSale, roundingStep.value, roundingMode.value)
            return {
              ...pRow,
              price: roundedSale,
              profit_margin: rowMargin,
            }
          }
          return { ...pRow }
        })

        return {
          ...unit,
          prices: updatedPrices,
        }
      })

      return {
        ...model,
        cost_price: nextBaseCost,
        units: syncedUnits,
      }
    }

    // ب) التعديل الحر (القفل مطفأ أو لا توجد نسبة سابقة) -> تحديث السعر ونسبة الربح فقط
    const recalculatedMargin =
      nextSale > 0 && prevBaseCost > 0 ? calculateMargin(prevBaseCost, nextSale) : null

    basePrices[0] = {
      ...primaryPriceRow,
      price_list_id: primaryPriceRow.price_list_id || defaultPriceListId,
      price: nextSale,
      profit_margin: recalculatedMargin,
      min_quantity: primaryPriceRow.min_quantity || 1,
    }
    baseUnit.prices = basePrices
    units[baseIdx] = baseUnit

    return {
      ...model,
      units,
    }
  }

  /**
   * 3. عند تعديل نسبة هامش الربح المستهدفة مباشرة من المستخدم للوحدة الأساسية
   */
  const computeModelAfterTargetMarginChange = (
    model,
    newMarginValue,
    defaultPriceListId = null,
  ) => {
    const parsedMargin = Number(newMarginValue)
    if (!Number.isFinite(parsedMargin) || parsedMargin >= 100) {
      return model
    }

    const targetMargin = Number(parsedMargin.toFixed(4))
    const baseCost = Number(model.cost_price) || 0
    const units = Array.isArray(model.units) ? [...model.units] : []

    if (units.length === 0) return model

    const baseIdxFound = units.findIndex((u) => u.is_base_unit)
    const baseIdx = baseIdxFound !== -1 ? baseIdxFound : 0
    const baseUnit = { ...units[baseIdx] }
    const basePrices = [...(baseUnit.prices || [])]

    if (basePrices.length === 0) {
      basePrices.push({
        price_list_id: defaultPriceListId,
        price: 0,
        profit_margin: targetMargin,
        min_quantity: 1,
      })
    }

    const currentSale = Number(basePrices[0].price) || 0

    if (baseCost > 0) {
      const rawSale = calculateRawSalePrice(baseCost, targetMargin)
      const roundedSale = applyPriceRounding(rawSale, roundingStep.value, roundingMode.value)
      basePrices[0] = {
        ...basePrices[0],
        price_list_id: basePrices[0].price_list_id || defaultPriceListId,
        price: roundedSale,
        profit_margin: targetMargin,
      }
      baseUnit.prices = basePrices
      units[baseIdx] = baseUnit

      return {
        ...model,
        units,
      }
    }

    if (currentSale > 0) {
      const derivedCost = calculateCostFromSalePrice(currentSale, targetMargin)
      basePrices[0] = {
        ...basePrices[0],
        profit_margin: targetMargin,
      }
      baseUnit.prices = basePrices
      units[baseIdx] = baseUnit

      return {
        ...model,
        cost_price: derivedCost,
        units,
      }
    }

    basePrices[0] = {
      ...basePrices[0],
      profit_margin: targetMargin,
    }
    baseUnit.prices = basePrices
    units[baseIdx] = baseUnit

    return {
      ...model,
      units,
    }
  }

  /**
   * 4. عند تغيير خيار التقريب (50، 100، 500، 1000) أو نمطه (لأعلى / لأقرب) أثناء تفعيل القفل:
   * يعيد تقريب الأسعار فوراً انطلاقاً من التكلفة الحالية والنسبة المثبتة لكل صف
   */
  const reapplyRoundingToModel = (model) => {
    if (!isMarginLocked.value) return model
    const baseCost = Number(model.cost_price) || 0
    if (baseCost <= 0) return model

    return computeModelAfterCostChange(model, baseCost)
  }

  return {
    isMarginLocked,
    roundingStep,
    roundingMode,
    setRoundingStep,
    setRoundingMode,
    calculateMargin,
    calculateRawSalePrice,
    calculateCostFromSalePrice,
    applyPriceRounding,
    computeModelAfterCostChange,
    computeModelAfterBaseSaleChange,
    computeModelAfterTargetMarginChange,
    reapplyRoundingToModel,
  }
}
