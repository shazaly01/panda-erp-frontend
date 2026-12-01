<!--src\modules\inventory\views\products\components\ProductQuickEditModal.vue-->
<template>
  <AppDialog
    :model-value="modelValue"
    size="md"
    title="تعديل سريع للصنف"
    :loading="isSaving"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <form
      v-if="product"
      id="quick-edit-product-form"
      class="space-y-4 text-right"
      dir="rtl"
      @submit.prevent="submit"
    >
      <!-- 1. الشريط العلوي: بيانات الصنف + النسبة واضحة + زر الطي والفتح -->
      <div
        class="px-3 py-2 rounded-lg bg-surface-ground/75 border border-surface-border flex flex-wrap items-center justify-between gap-2 text-xs"
      >
        <!-- يمين: كود الصنف والوحدة -->
        <div class="flex items-center gap-2">
          <span class="font-mono font-bold text-primary">
            {{ product.sku || `PRD-${product.id}` }}
          </span>
          <span v-if="baseUnitName" class="text-text-muted">•</span>
          <span v-if="baseUnitName" class="font-semibold text-text-secondary">
            {{ baseUnitName }}
          </span>
        </div>

        <!-- يسار: نسبة الربح واضحة + القفل + زر فتح/طي الإعدادات -->
        <div v-if="isSellable" class="flex items-center gap-1.5">
          <!-- زر تثبيت النسبة مع إظهار النسبة بوضوح -->
          <button
            type="button"
            :disabled="isSaving"
            @click="toggleMarginLock"
            class="h-7 px-2.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer select-none disabled:opacity-50"
            :class="
              isMarginLocked
                ? 'bg-primary/12 text-primary border-primary/40'
                : 'bg-surface-card text-text-secondary hover:text-text-primary border-surface-border'
            "
            :title="
              isMarginLocked
                ? 'النسبة مثبتة: تعديل التكلفة أو البيع يحدّث الآخر تلقائياً'
                : 'اضغط لتثبيت نسبة الربح'
            "
          >
            <svg
              v-if="isMarginLocked"
              class="w-3.5 h-3.5 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.2"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
            <svg
              v-else
              class="w-3.5 h-3.5 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"
              />
            </svg>
            <span>الهامش:</span>
            <span class="font-mono">{{ topDisplayedMargin }}%</span>
          </button>

          <!-- زر طي وفتح إعدادات النسبة والتقريب -->
          <button
            type="button"
            :disabled="isSaving"
            @click="togglePricingDrawer"
            class="h-7 px-2 rounded-md text-[11px] font-bold inline-flex items-center gap-1 border transition-colors cursor-pointer select-none disabled:opacity-50"
            :class="
              showPricingDrawer
                ? 'bg-surface-section text-primary border-primary/40'
                : 'bg-surface-card text-text-muted hover:text-text-primary border-surface-border'
            "
            :title="
              showPricingDrawer ? 'طي خيارات النسبة والتقريب' : 'تعديل النسبة أو تقريب الكسور'
            "
          >
            <span>ضبط</span>
            <svg
              class="w-3 h-3 transition-transform duration-150"
              :class="showPricingDrawer ? 'rotate-180' : ''"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.2"
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>
      </div>

      <!-- 2. القسم القابل للطي: تعديل النسبة المستهدفة وتقريب الكسور (مغلق افتراضياً) -->
      <div
        v-if="isSellable && showPricingDrawer"
        class="p-3 rounded-lg bg-surface-section/70 border border-surface-border space-y-2.5 text-xs"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <!-- إدخال النسبة المستهدفة -->
          <div class="flex items-center gap-2">
            <label
              for="quick-edit-target-margin"
              class="text-text-secondary font-semibold select-none"
            >
              تعديل النسبة:
            </label>
            <div
              class="relative inline-flex items-center w-22 h-7 bg-surface-card border border-surface-border focus-within:border-primary rounded-md overflow-hidden"
            >
              <input
                id="quick-edit-target-margin"
                type="number"
                step="any"
                max="99.99"
                :disabled="isSaving"
                :value="displayedTargetMargin"
                @change="handleTargetMarginInput($event.target.value)"
                @keydown.enter.prevent="handleTargetMarginInput($event.target.value)"
                placeholder="0"
                class="w-full h-full pr-2 pl-5 text-center font-mono font-bold text-xs bg-transparent text-text-primary outline-none"
              />
              <span
                class="absolute left-1.5 text-[11px] font-mono font-bold text-text-muted pointer-events-none"
              >
                %
              </span>
            </div>
          </div>

          <!-- السعر الدقيق قبل التقريب (يظهر فقط عند وجود فرق تقريب) -->
          <span v-if="showPreRoundingHint" class="text-[11px] font-mono text-text-muted">
            قبل التقريب:
            <strong class="text-text-secondary">{{ formatCurrency(rawUnroundedSalePrice) }}</strong>
          </span>
        </div>

        <!-- خيارات تقريب الكسور -->
        <div
          class="pt-2 border-t border-surface-border/60 flex flex-wrap items-center justify-between gap-2"
        >
          <div class="flex flex-wrap items-center gap-1">
            <span class="text-[11px] text-text-muted me-1 select-none">تقريب الكسور:</span>
            <button
              v-for="stepOpt in PRICING_ROUNDING_STEPS"
              :key="stepOpt.value"
              type="button"
              :disabled="isSaving"
              @click="handleRoundingStepSelect(stepOpt.value)"
              class="h-6 px-2 rounded font-mono text-[11px] font-bold border transition-colors cursor-pointer"
              :class="
                roundingStep === stepOpt.value
                  ? 'bg-primary/15 text-primary border-primary/50'
                  : 'bg-surface-card text-text-secondary hover:text-text-primary border-surface-border'
              "
            >
              {{ stepOpt.label }}
            </button>
          </div>

          <div v-if="roundingStep > 0" class="inline-flex items-center gap-1">
            <button
              v-for="modeOpt in PRICING_ROUNDING_MODES"
              :key="modeOpt.value"
              type="button"
              :disabled="isSaving"
              @click="handleRoundingModeSelect(modeOpt.value)"
              class="h-6 px-2 rounded text-[11px] font-bold border transition-colors cursor-pointer"
              :class="
                roundingMode === modeOpt.value
                  ? 'bg-surface-card text-primary border-primary/50'
                  : 'bg-transparent text-text-muted hover:text-text-primary border-transparent'
              "
            >
              {{ modeOpt.value === 'ceil' ? 'لأعلى' : 'لأقرب' }}
            </button>
          </div>
        </div>
      </div>

      <!-- 3. اسم الصنف -->
      <div>
        <AppInput
          id="quick-edit-product-name"
          type="text"
          label="اسم الصنف / المنتج *"
          v-model="localName"
          placeholder="أدخل اسم الصنف..."
          required
          :disabled="isSaving"
        />
      </div>

      <!-- 4. سعر التكلفة وسعر البيع جنباً إلى جنب -->
      <div v-if="isSellable" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <AppCurrencyInput
            id="quick-edit-product-cost"
            :label="product.type === 'composite' ? 'سعر التكلفة (التجميع)' : 'سعر التكلفة (الشراء)'"
            :model-value="localForm.cost_price"
            @update:model-value="handleCostChange($event)"
            placeholder="0"
            :disabled="isSaving"
          />
        </div>

        <div>
          <AppCurrencyInput
            id="quick-edit-product-price"
            :label="baseUnitName ? `سعر البيع (${baseUnitName}) *` : 'سعر البيع المباشر *'"
            :model-value="numericSalePrice"
            @update:model-value="handleSalePriceChange($event)"
            placeholder="0"
            :disabled="isSaving"
          >
            <template v-if="numericSalePrice > 0" #label-append>
              <span
                class="text-[11px] font-mono font-bold"
                :class="profitAmount >= 0 ? 'text-success' : 'text-danger'"
              >
                {{ profitAmount > 0 ? '+' : '' }}{{ formatCurrency(profitAmount) }}
              </span>
            </template>
          </AppCurrencyInput>
        </div>
      </div>

      <!-- في حال كان الصنف غير مخصص للبيع -->
      <div v-else class="space-y-2.5">
        <AppCurrencyInput
          id="quick-edit-product-cost"
          :label="product.type === 'composite' ? 'سعر التكلفة (التجميع)' : 'سعر التكلفة (الشراء)'"
          :model-value="localForm.cost_price"
          @update:model-value="handleCostChange($event)"
          placeholder="0"
          :disabled="isSaving"
        />
        <div
          class="px-3 py-2 rounded-lg bg-surface-ground/60 border border-surface-border text-xs text-text-muted"
        >
          هذا الصنف غير مخصص للبيع حالياً؛ يمكنك تعديل الاسم والتكلفة هنا أو فتح البطاقة الكاملة
          لتفعيل البيع.
        </div>
      </div>
    </form>

    <template #footer>
      <div class="w-full flex items-center justify-between gap-2" dir="rtl">
        <button
          type="button"
          @click="openFullEdit"
          :disabled="isSaving"
          class="text-xs font-bold text-primary hover:underline cursor-pointer disabled:opacity-50"
        >
          فتح التعديل الكامل ←
        </button>

        <div class="flex items-center gap-2">
          <AppButton
            type="button"
            variant="secondary"
            size="sm"
            :disabled="isSaving"
            @click="$emit('update:modelValue', false)"
          >
            إلغاء
          </AppButton>

          <AppButton type="submit" form="quick-edit-product-form" size="sm" :disabled="isSaving">
            <span v-if="isSaving">جاري الحفظ...</span>
            <span v-else>حفظ التعديلات</span>
          </AppButton>
        </div>
      </div>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useToast } from 'vue-toastification'
import { useProductStore } from '@/modules/inventory/stores/productStore'
import { formatCurrency } from '@/utils/formatters'
import axios from '@/services/apiClient'

import AppDialog from '@/components/ui/AppDialog.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppButton from '@/components/ui/AppButton.vue'
import {
  useProductPricing,
  PRICING_ROUNDING_STEPS,
  PRICING_ROUNDING_MODES,
} from '@/modules/inventory/views/products/composables/useProductPricing'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  product: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved', 'open-full-edit'])

const toast = useToast()
const productStore = useProductStore()

const STORAGE_KEY_PRICING_DRAWER = 'erp_inventory_quick_edit_show_pricing_drawer'

const readSavedDrawerState = () => {
  try {
    return localStorage.getItem(STORAGE_KEY_PRICING_DRAWER) === 'true'
  } catch {
    return false
  }
}

const showPricingDrawer = ref(readSavedDrawerState())

const togglePricingDrawer = () => {
  showPricingDrawer.value = !showPricingDrawer.value
  try {
    localStorage.setItem(STORAGE_KEY_PRICING_DRAWER, String(showPricingDrawer.value))
  } catch {
    // تجاهل
  }
}

const {
  isMarginLocked,
  roundingStep,
  roundingMode,
  setRoundingStep,
  setRoundingMode,
  calculateMargin,
  calculateRawSalePrice,
  computeModelAfterCostChange,
  computeModelAfterBaseSaleChange,
  computeModelAfterTargetMarginChange,
  reapplyRoundingToModel,
} = useProductPricing()

const isSaving = ref(false)
const localName = ref('')
const cachedDefaultPriceListId = ref(null)
const localForm = ref({
  cost_price: 0,
  can_be_sold: true,
  can_be_purchased: true,
  units: [],
})

const toNumericPrice = (value) => {
  if (value === null || value === undefined || value === '') return 0
  const num = Number(value)
  return Number.isFinite(num) ? num : 0
}

const baseUnit = computed(() => {
  const units = localForm.value.units
  if (!Array.isArray(units) || units.length === 0) return null
  return units.find((u) => u.is_base_unit) || units[0]
})

const baseUnitIndex = computed(() => {
  const units = localForm.value.units
  if (!Array.isArray(units) || units.length === 0) return 0
  const idx = units.findIndex((u) => u.is_base_unit)
  return idx !== -1 ? idx : 0
})

const baseUnitName = computed(() => {
  return baseUnit.value?.unit_name || props.product?.units?.[baseUnitIndex.value]?.unit?.name || ''
})

const basePrimaryPriceRow = computed(() => {
  if (
    !baseUnit.value ||
    !Array.isArray(baseUnit.value.prices) ||
    baseUnit.value.prices.length === 0
  ) {
    return null
  }
  return baseUnit.value.prices[0]
})

const isSellable = computed(() => {
  if (!props.product) return false
  return props.product.can_be_sold ?? props.product.type !== 'raw_material'
})

const numericSalePrice = computed(() => {
  const val = Number(basePrimaryPriceRow.value?.price)
  return Number.isFinite(val) ? val : 0
})

const storedTargetMargin = computed(() => {
  const row = basePrimaryPriceRow.value
  if (
    row &&
    row.profit_margin !== null &&
    row.profit_margin !== undefined &&
    row.profit_margin !== ''
  ) {
    const val = Number(row.profit_margin)
    if (Number.isFinite(val)) return val
  }

  const sale = numericSalePrice.value
  const cost = Number(localForm.value.cost_price) || 0
  if (sale > 0 && cost > 0) {
    return calculateMargin(cost, sale)
  }

  return null
})

const displayedTargetMargin = computed(() => {
  if (storedTargetMargin.value === null) return ''
  return Number(storedTargetMargin.value.toFixed(2))
})

const topDisplayedMargin = computed(() => {
  if (storedTargetMargin.value !== null) {
    return Number(storedTargetMargin.value.toFixed(1))
  }
  const cost = Number(localForm.value.cost_price) || 0
  if (numericSalePrice.value <= 0) return 0
  return Number((((numericSalePrice.value - cost) / numericSalePrice.value) * 100).toFixed(1))
})

const rawUnroundedSalePrice = computed(() => {
  if (!isMarginLocked.value || roundingStep.value <= 0) return null
  const cost = Number(localForm.value.cost_price) || 0
  if (cost <= 0 || storedTargetMargin.value === null) return null

  const raw = calculateRawSalePrice(cost, storedTargetMargin.value)
  return Number(raw.toFixed(2))
})

const showPreRoundingHint = computed(() => {
  if (rawUnroundedSalePrice.value === null) return false
  const currentSale = numericSalePrice.value
  return currentSale > 0 && Math.abs(rawUnroundedSalePrice.value - currentSale) >= 0.01
})

const profitAmount = computed(() => {
  const cost = Number(localForm.value.cost_price) || 0
  return Number((numericSalePrice.value - cost).toFixed(2))
})

const resolveDefaultPriceListId = async () => {
  if (cachedDefaultPriceListId.value) return cachedDefaultPriceListId.value
  try {
    const res = await axios.get('/inventory/price-lists?is_active=1')
    const list = res.data?.data || res.data || []
    cachedDefaultPriceListId.value = list[0]?.id || null
  } catch {
    cachedDefaultPriceListId.value = null
  }
  return cachedDefaultPriceListId.value
}

watch(
  () => [props.modelValue, props.product],
  async ([isOpen, item]) => {
    if (!isOpen || !item) return

    localName.value = item.name || ''
    const canBeSold = item.can_be_sold ?? item.type !== 'raw_material'
    const canBePurchased = item.can_be_purchased ?? item.type !== 'composite'

    localForm.value = {
      cost_price: Number(item.cost_price) || 0,
      can_be_sold: canBeSold,
      can_be_purchased: canBePurchased,
      units: Array.isArray(item.units)
        ? item.units.map((u) => ({
            unit_id: Number(u.unit_id),
            unit_name: u.unit_name || u.unit?.name || '',
            conversion_factor: Number(u.conversion_factor) || 1,
            is_base_unit: Boolean(u.is_base_unit),
            is_purchase_unit: Boolean(u.is_purchase_unit),
            is_sale_unit: Boolean(u.is_sale_unit),
            prices: Array.isArray(u.prices)
              ? u.prices.map((pr) => ({
                  price_list_id: Number(pr.price_list_id),
                  price: Number(pr.price) || 0,
                  profit_margin:
                    pr.profit_margin !== null && pr.profit_margin !== undefined
                      ? Number(pr.profit_margin)
                      : null,
                  min_quantity: Number(pr.min_quantity ?? 1),
                }))
              : [],
          }))
        : [],
    }

    if (canBeSold && !basePrimaryPriceRow.value?.price_list_id) {
      await resolveDefaultPriceListId()
    }

    isMarginLocked.value =
      canBeSold && Number(localForm.value.cost_price) > 0 && numericSalePrice.value > 0

    nextTick(() => {
      const targetId =
        canBePurchased && item.type !== 'composite'
          ? 'quick-edit-product-cost'
          : canBeSold
            ? 'quick-edit-product-price'
            : 'quick-edit-product-name'
      const el = document.getElementById(targetId)
      if (el) {
        const input = el.tagName === 'INPUT' ? el : el.querySelector('input')
        if (input) {
          input.focus()
          if (typeof input.select === 'function') {
            input.select()
          }
        }
      }
    })
  },
  { immediate: true },
)

const handleCostChange = (value) => {
  const numericCost = toNumericPrice(value)
  localForm.value = computeModelAfterCostChange(localForm.value, numericCost)
}

const handleSalePriceChange = (value) => {
  const numericPrice = toNumericPrice(value)
  localForm.value = computeModelAfterBaseSaleChange(
    localForm.value,
    numericPrice,
    cachedDefaultPriceListId.value,
  )
}

const toggleMarginLock = () => {
  const nextLocked = !isMarginLocked.value
  isMarginLocked.value = nextLocked

  if (nextLocked) {
    const cost = Number(localForm.value.cost_price) || 0
    const sale = numericSalePrice.value
    const row = basePrimaryPriceRow.value

    if (
      row &&
      (row.profit_margin === null || row.profit_margin === undefined) &&
      sale > 0 &&
      cost > 0
    ) {
      const capturedMargin = calculateMargin(cost, sale)
      if (capturedMargin !== null) {
        const updatedUnits = [...localForm.value.units]
        const idx = baseUnitIndex.value
        const updatedPrices = [...(updatedUnits[idx].prices || [])]
        updatedPrices[0] = {
          ...updatedPrices[0],
          profit_margin: capturedMargin,
        }
        updatedUnits[idx] = {
          ...updatedUnits[idx],
          prices: updatedPrices,
        }
        localForm.value = {
          ...localForm.value,
          units: updatedUnits,
        }
      }
    }
  }
}

const handleTargetMarginInput = (rawValue) => {
  if (rawValue === '' || rawValue === null || rawValue === undefined) return
  const numericMargin = Number(rawValue)
  if (!Number.isFinite(numericMargin) || numericMargin >= 100) return

  isMarginLocked.value = true
  localForm.value = computeModelAfterTargetMarginChange(
    localForm.value,
    numericMargin,
    cachedDefaultPriceListId.value,
  )
}

const handleRoundingStepSelect = (step) => {
  setRoundingStep(step)
  if (isMarginLocked.value) {
    localForm.value = reapplyRoundingToModel(localForm.value)
  }
}

const handleRoundingModeSelect = (mode) => {
  setRoundingMode(mode)
  if (isMarginLocked.value) {
    localForm.value = reapplyRoundingToModel(localForm.value)
  }
}

const openFullEdit = () => {
  const target = props.product
  emit('update:modelValue', false)
  if (target) {
    emit('open-full-edit', target)
  }
}

const submit = async () => {
  if (!props.product) return

  const cleanName = localName.value.trim()
  if (!cleanName) {
    return toast.error('حقل اسم الصنف / المنتج مطلوب.')
  }

  const payload = {
    name: cleanName,
    cost_price: Number(localForm.value.cost_price) || 0,
  }

  if (
    isSellable.value &&
    Array.isArray(localForm.value.units) &&
    localForm.value.units.length > 0
  ) {
    const mappedUnits = []

    for (let i = 0; i < localForm.value.units.length; i++) {
      const u = localForm.value.units[i]
      const rawPrices = Array.isArray(u.prices) ? u.prices : []
      const existingPrices = []

      for (let j = 0; j < rawPrices.length; j++) {
        const pr = rawPrices[j]
        let priceListId = pr.price_list_id ? Number(pr.price_list_id) : null
        if (!priceListId) {
          const fallbackId = await resolveDefaultPriceListId()
          priceListId = fallbackId ? Number(fallbackId) : null
        }

        if (priceListId) {
          existingPrices.push({
            price_list_id: priceListId,
            price: Number(pr.price) || 0,
            profit_margin:
              pr.profit_margin !== null && pr.profit_margin !== undefined
                ? Number(pr.profit_margin)
                : null,
            min_quantity: Number(pr.min_quantity ?? 1),
          })
        }
      }

      mappedUnits.push({
        unit_id: Number(u.unit_id),
        conversion_factor: Number(u.conversion_factor) || 1,
        is_base_unit: Boolean(u.is_base_unit),
        is_purchase_unit: Boolean(u.is_purchase_unit),
        is_sale_unit: Boolean(u.is_sale_unit),
        prices: existingPrices,
      })
    }

    payload.units = mappedUnits
  }

  isSaving.value = true
  try {
    await productStore.updateProduct(props.product.id, payload)
    toast.success('تم تحديث الصنف بنجاح.')
    emit('update:modelValue', false)
    emit('saved')
  } catch (err) {
    toast.error(productStore.error || 'حدث خطأ أثناء حفظ التعديلات.')
  } finally {
    isSaving.value = false
  }
}
</script>
