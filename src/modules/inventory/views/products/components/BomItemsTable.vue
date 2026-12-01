<!--src\modules\inventory\views\products\components\BomItemsTable.vue-->
<template>
  <div class="space-y-3 text-right font-sans" dir="rtl">
    <!-- شريط ملخص التكلفة التقديرية وخيار نطاق البحث -->
    <div
      class="p-3 rounded-xl bg-surface-header border border-surface-border shadow-2xs flex flex-wrap items-center justify-between gap-2.5"
    >
      <div class="flex items-center gap-2 flex-wrap">
        <span class="text-xs font-bold text-text-primary"> إجمالي تكلفة المكونات التقديرية: </span>
        <span
          class="px-2.5 py-0.5 rounded-full text-xs font-bold font-mono bg-primary/15 text-primary border border-primary/30"
        >
          {{ formatSmartNumber(totalBomEstimatedCost) }}
        </span>
        <span
          v-if="validItemsCount > 0"
          class="text-[11px] text-success font-semibold hidden sm:inline"
        >
          (يُحدَّث سعر تكلفة الصنف تلقائياً)
        </span>
      </div>

      <div class="flex items-center gap-2.5 flex-wrap">
        <!-- خيار تضمين الأصناف التجارية للعروض والباقات -->
        <label
          class="h-8 px-2.5 rounded-lg bg-surface-card border border-surface-border hover:border-primary/60 flex items-center gap-2 cursor-pointer select-none transition-colors"
          title="افتراضياً يبحث النظام في المواد الخام فقط؛ فعّل هذا الخيار لإضافة أصناف تجارية مخزنية ضمن العروض والباقات"
        >
          <input
            type="checkbox"
            v-model="includeCommercialProducts"
            class="w-3.5 h-3.5 accent-primary rounded border-surface-border focus:ring-primary cursor-pointer"
          />
          <span class="text-[11px] font-bold text-text-secondary">
            تضمين الأصناف التجارية (للعروض والباقات)
          </span>
        </label>

        <button
          v-if="validItemsCount > 0 && totalBomEstimatedCost > 0"
          type="button"
          @click="$emit('apply-cost', totalBomEstimatedCost)"
          class="h-8 px-3 rounded-lg text-xs font-bold bg-success/15 text-success hover:bg-success/25 border border-success/30 transition-colors cursor-pointer"
        >
          اعتماد كسعر تكلفة للصنف
        </button>
      </div>
    </div>

    <!-- تنبيه في حال وجود أكثر من قائمة مكونات (BOM) للصنف في إدارة التصنيع -->
    <div
      v-if="hasMultipleBoms"
      class="p-2.5 rounded-lg bg-surface-card border border-info/40 text-xs text-text-secondary"
    >
      <span class="font-bold text-info">ملاحظة:</span>
      يحتوي هذا الصنف على أكثر من قائمة مكونات؛ التعديلات هنا تُطبّق على القائمة الافتراضية الأساسية
      فقط.
    </div>

    <!-- منصة جدول مكونات التجميع الأفقية -->
    <div
      class="bg-surface-header rounded-xl border border-surface-border shadow-xs overflow-hidden flex flex-col justify-between"
    >
      <div class="overflow-x-auto min-h-[210px] flex flex-col justify-between">
        <table class="w-full border-collapse text-right text-xs">
          <thead
            class="bg-surface-section border-b border-surface-border select-none h-10 text-text-secondary"
          >
            <tr>
              <th class="px-2.5 py-2 w-20 text-center font-mono font-bold">#</th>
              <th class="px-3 py-2 min-w-[260px] text-right font-bold text-text-primary">
                <span class="inline-flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-primary inline-block"></span>
                  <span>
                    {{
                      includeCommercialProducts
                        ? 'المادة الخام أو الصنف التجاري (اكتب للبحث أو امسح الباركود)'
                        : 'المادة الخام / المكوّن (اكتب للبحث أو امسح الباركود)'
                    }}
                  </span>
                </span>
              </th>
              <th class="px-2.5 py-2 min-w-[130px] w-36 text-center font-bold">وحدة القياس</th>
              <th class="px-2.5 py-2 min-w-[105px] w-28 text-center font-bold">الكمية</th>
              <th class="px-2.5 py-2 min-w-[95px] w-24 text-center font-bold">الهالك %</th>
              <th class="px-2.5 py-2 min-w-[110px] w-28 text-center font-bold text-primary">
                التكلفة
              </th>
              <th class="px-2.5 py-2 w-12 text-center font-bold">إجراء</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-surface-border/70">
            <tr
              v-for="(row, index) in rows"
              :key="index"
              class="transition-colors duration-150 h-12"
              :class="[
                row.raw_material_id
                  ? 'bg-surface-card/60 hover:bg-surface-card'
                  : 'bg-surface-header/40 hover:bg-surface-card/40',
                { 'bg-success/15': row._flashing },
              ]"
            >
              <!-- 1. التسلسل وشارة الكود -->
              <td class="px-2.5 py-1.5 text-center font-mono align-middle">
                <div class="flex items-center justify-center gap-1.5">
                  <span
                    class="w-5 h-5 rounded-md flex items-center justify-center font-bold text-[11px]"
                    :class="
                      row.raw_material_id
                        ? 'bg-primary text-white'
                        : 'bg-surface-ground text-text-muted border border-surface-border'
                    "
                  >
                    {{ index + 1 }}
                  </span>
                  <span
                    v-if="row.raw_material_id"
                    class="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-primary/10 text-primary border border-primary/25 whitespace-nowrap"
                  >
                    {{ row.raw_material_sku || `PRD-${row.raw_material_id}` }}
                  </span>
                  <span
                    v-else
                    class="text-[9px] px-1.5 py-0.5 rounded font-sans font-bold bg-warning/15 text-warning border border-warning/30 whitespace-nowrap"
                  >
                    إدخال
                  </span>
                </div>
              </td>

              <!-- 2. اسم المادة الخام والبحث والباركود المباشر -->
              <td class="px-2.5 py-1.5 align-middle">
                <div class="relative w-full h-9 flex items-center">
                  <input
                    :ref="(el) => setCellRef(el, index, 'name')"
                    type="text"
                    v-model="row.raw_material_name"
                    @focus="onNameInputFocus(index, $event)"
                    @input="onItemNameInput(row, index, $event)"
                    @blur="closeSearchDropdownDelayed"
                    @keydown="handleNameKeydown($event, row, index)"
                    :placeholder="
                      includeCommercialProducts
                        ? 'ابحث عن مادة خام أو صنف تجاري أو امسح الباركود...'
                        : 'ابحث عن مادة خام بالاسم أو امسح الباركود...'
                    "
                    autocomplete="off"
                    :class="[
                      'w-full h-9 pl-3 rounded-lg text-text-primary outline-none transition-all placeholder:text-text-muted/75 placeholder:font-normal',
                      row.raw_material_id
                        ? 'bg-surface-ground/70 border border-surface-border focus:border-primary pr-3 text-xs font-bold'
                        : 'bg-surface-card border border-primary/45 hover:border-primary focus:border-primary focus:ring-2 focus:ring-primary/20 pr-8 text-xs font-semibold',
                    ]"
                  />

                  <span
                    v-if="!row.raw_material_id"
                    class="absolute right-2.5 inset-y-0 flex items-center text-primary/80 pointer-events-none"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </span>
                </div>
              </td>

              <!-- 3. وحدة القياس -->
              <td class="px-2.5 py-1.5 text-center align-middle">
                <template v-if="row.raw_material_id">
                  <div class="relative inline-flex items-center justify-center w-full h-9">
                    <select
                      :ref="(el) => setCellRef(el, index, 'unit')"
                      :value="row.product_unit_id"
                      @focus="handleFieldFocus($event)"
                      @change="onUnitSelectChange(row, $event)"
                      @keydown="handleUnitKeydown($event, row, index)"
                      :disabled="!row.available_units || row.available_units.length === 0"
                      class="w-full h-9 pr-2.5 pl-6 bg-surface-ground/70 border border-surface-border focus:border-primary rounded-lg text-text-primary text-xs font-bold outline-none appearance-none cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                    >
                      <option value="" class="bg-surface-section text-text-muted">
                        اختر الوحدة...
                      </option>
                      <option
                        v-for="u in row.available_units"
                        :key="u.id"
                        :value="u.id"
                        class="bg-surface-section text-text-primary font-bold"
                      >
                        {{ u.unit_name || 'وحدة' }}
                      </option>
                    </select>
                    <span
                      class="absolute left-2 inset-y-0 flex items-center text-text-muted pointer-events-none text-[8px]"
                    >
                      ▼
                    </span>
                  </div>
                </template>
                <span v-else class="text-text-muted/35 font-mono select-none">—</span>
              </td>

              <!-- 4. الكمية المطلوبة -->
              <td class="px-2.5 py-1.5 align-middle">
                <template v-if="row.raw_material_id">
                  <input
                    :ref="(el) => setCellRef(el, index, 'qty')"
                    type="text"
                    inputmode="decimal"
                    :value="getNumericDisplayValue(row, 'quantity', 'qty', index)"
                    @focus="onNumericFocus('qty', index, $event)"
                    @blur="onNumericBlur(row, 'quantity', 'qty', $event)"
                    @input="onNumericInput(row, 'quantity', $event)"
                    @keydown="handleQtyKeydown($event, row, index)"
                    placeholder="0"
                    :class="[
                      'w-full h-9 px-2 text-center font-mono font-bold text-xs bg-surface-ground/70 border border-surface-border focus:border-primary rounded-lg text-text-primary outline-none transition-all',
                      { '!border-primary !text-primary scale-105': row._popping },
                    ]"
                  />
                </template>
                <div
                  v-else
                  class="h-9 flex items-center justify-center text-text-muted/35 font-mono select-none"
                >
                  —
                </div>
              </td>

              <!-- 5. نسبة الهالك % -->
              <td class="px-2.5 py-1.5 align-middle">
                <template v-if="row.raw_material_id">
                  <input
                    :ref="(el) => setCellRef(el, index, 'waste')"
                    type="text"
                    inputmode="decimal"
                    :value="getNumericDisplayValue(row, 'waste_percentage', 'waste', index)"
                    @focus="onNumericFocus('waste', index, $event)"
                    @blur="onNumericBlur(row, 'waste_percentage', 'waste', $event)"
                    @input="onNumericInput(row, 'waste_percentage', $event)"
                    @keydown="handleWasteKeydown($event, row, index)"
                    placeholder="0"
                    class="w-full h-9 px-2 text-center font-mono font-bold text-xs bg-surface-ground/70 border border-surface-border focus:border-primary rounded-lg text-text-primary outline-none transition-all"
                  />
                </template>
                <div
                  v-else
                  class="h-9 flex items-center justify-center text-text-muted/35 font-mono select-none"
                >
                  —
                </div>
              </td>

              <!-- 6. التكلفة التقديرية للسطر -->
              <td class="px-2.5 py-1.5 text-center align-middle select-none">
                <template v-if="row.raw_material_id">
                  <span
                    class="inline-flex items-center justify-center min-w-[78px] h-8 px-2.5 rounded-lg border font-mono font-bold text-xs"
                    :class="
                      calculateItemCost(row) > 0
                        ? 'bg-primary/10 border-primary/30 text-primary'
                        : 'bg-surface-ground/70 border-surface-border text-text-secondary'
                    "
                  >
                    {{ formatSmartNumber(calculateItemCost(row)) }}
                  </span>
                </template>
                <span v-else class="text-text-muted/35 font-mono">—</span>
              </td>

              <!-- 7. حذف السطر -->
              <td class="px-2.5 py-1.5 text-center align-middle">
                <button
                  type="button"
                  tabindex="-1"
                  @click="handleRemoveRowWithFocus(index)"
                  class="p-1.5 text-text-muted hover:text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
                  title="حذف هذا المكوّن (Alt + Delete)"
                >
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- شريط الإضافة السريع والتلميحات أسفل الجدول -->
      <div
        class="px-3.5 py-2 bg-surface-section/80 border-t border-surface-border flex flex-wrap items-center justify-between gap-2"
      >
        <button
          type="button"
          tabindex="-1"
          @click="handleAddNewLineWithFocus"
          class="h-8 px-3 bg-surface-card hover:bg-primary hover:text-white text-primary border border-primary/45 hover:border-primary text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2.2"
              d="M12 4v16m8-8H4"
            />
          </svg>
          <span>إضافة سطر مكوّن جديد (Ctrl + Enter)</span>
        </button>

        <div class="flex items-center gap-3 text-xs text-text-secondary">
          <span class="hidden sm:inline text-[11px] text-text-muted">
            تلميح: ابدأ الكتابة للبحث أو استخدم
            <kbd
              class="px-1.5 py-0.5 bg-surface-card border border-surface-border rounded text-[10px] font-mono"
              >2*</kbd
            >
            لمضاعفة الكمية، أو
            <kbd
              class="px-1.5 py-0.5 bg-surface-card border border-surface-border rounded text-[10px] font-mono"
              >F4</kbd
            >
            لاستعراض القائمة
          </span>
          <span
            class="px-2.5 py-0.5 rounded-lg bg-surface-card border border-surface-border font-mono"
          >
            المكونات:
            <strong class="text-primary font-bold mr-1">{{ validItemsCount }}</strong>
          </span>
        </div>
      </div>
    </div>

    <!-- قائمة المقترحات الطافية الذكية عبر Teleport -->
    <Teleport to="body">
      <div
        v-if="activeDropdownIndex !== null && rows[activeDropdownIndex] && searchResults.length > 0"
        :style="dropdownStyle"
        class="fixed bg-surface-section border border-surface-border rounded-xl shadow-2xl z-[9999] max-h-64 overflow-y-auto divide-y divide-surface-border/60 text-right font-sans"
        dir="rtl"
      >
        <div
          v-for="(product, pIndex) in searchResults"
          :key="product.id"
          :ref="(el) => setDropdownItemRef(el, pIndex)"
          @mousedown.prevent="
            onSelectMaterial(
              rows[activeDropdownIndex],
              product,
              activeDropdownIndex,
              activeMultiplier,
              false,
            )
          "
          @mouseenter="onDropdownItemHover(pIndex)"
          class="p-2.5 cursor-pointer flex items-center justify-between transition-colors"
          :class="
            highlightedProductIndex === pIndex
              ? 'bg-primary/10 border-r-4 border-primary'
              : 'hover:bg-surface-ground'
          "
        >
          <div class="flex flex-col gap-1 pr-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-xs font-bold text-text-primary truncate">{{ product.name }}</span>
              <span
                v-if="product.matched_barcode"
                class="text-[9px] bg-primary/15 text-primary px-1.5 py-0.5 rounded font-mono font-bold border border-primary/25 shrink-0"
              >
                باركود: {{ product.matched_barcode }}
              </span>
              <span
                v-if="activeMultiplier > 1"
                class="text-[9px] bg-warning/15 text-warning px-1.5 py-0.5 rounded font-mono font-bold border border-warning/30 shrink-0"
              >
                × {{ activeMultiplier }}
              </span>
            </div>

            <div class="flex items-center gap-3 text-[10px] text-text-muted font-mono">
              <span>كود: {{ product.sku || `PRD-${product.id}` }}</span>
              <span class="font-sans text-text-secondary">
                {{ getProductTypeLabel(product.type) }}
              </span>
              <span v-if="getDefaultUnitName(product)" class="font-sans text-text-secondary">
                الوحدة الأساسية: {{ getDefaultUnitName(product) }}
              </span>
            </div>
          </div>

          <div class="flex items-center gap-2.5 pl-1 shrink-0">
            <span class="text-xs font-mono font-bold text-text-secondary whitespace-nowrap">
              التكلفة: {{ formatSmartNumber(product.cost_price || 0) }}
            </span>
            <span
              class="text-[11px] font-bold px-2.5 py-1 rounded-lg transition-all whitespace-nowrap"
              :class="
                highlightedProductIndex === pIndex
                  ? 'bg-primary text-white'
                  : 'text-primary bg-primary/10 border border-primary/20'
              "
            >
              اختيار ↵
            </span>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import axios from '@/services/apiClient'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  currentProductId: { type: [Number, String], default: null },
  hasMultipleBoms: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'apply-cost'])

const rows = computed({
  get: () => props.modelValue || [],
  set: (val) => emit('update:modelValue', val),
})

// افتراضياً يقتصر البحث على المواد الخام فقط، ويمكن توسيعه للأصناف التجارية عند الحاجة للعروض والباقات
const includeCommercialProducts = ref(false)

const createEmptyBomRow = () => ({
  id: undefined,
  raw_material_id: null,
  raw_material_name: '',
  raw_material_sku: '',
  raw_material_cost_price: 0,
  product_unit_id: '',
  unit_name: '',
  conversion_factor: 1,
  quantity: 1,
  waste_percentage: 0,
  notes: '',
  available_units: [],
  _flashing: false,
  _popping: false,
})

const validItemsCount = computed(() => {
  return rows.value.filter((r) => Boolean(r.raw_material_id)).length
})

const formatSmartNumber = (value) => {
  if (value === null || value === undefined || value === '') return '0'
  const num = Number(value)
  if (isNaN(num)) return '0'
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 4,
  }).format(num)
}

const getProductTypeLabel = (type) => {
  const map = {
    storable: 'صنف تجاري مخزني',
    raw_material: 'مادة خام',
    composite: 'تجميعي',
    service: 'خدمة',
  }
  return map[type] || type
}

const getDefaultUnitName = (product) => {
  if (!Array.isArray(product.units) || product.units.length === 0) return ''
  const base = product.units.find((u) => u.is_base_unit) || product.units[0]
  return base?.unit_name || ''
}

const calculateItemCost = (row) => {
  if (!row.raw_material_id) return 0
  const baseCost = Number(row.raw_material_cost_price) || 0
  const factor = Number(row.conversion_factor) || 1
  const qty = Number(row.quantity) || 0
  const waste = Number(row.waste_percentage) || 0
  const total = baseCost * factor * qty * (1 + waste / 100)
  return Number(total.toFixed(4))
}

const totalBomEstimatedCost = computed(() => {
  const sum = rows.value.reduce((acc, row) => acc + calculateItemCost(row), 0)
  return Number(sum.toFixed(2))
})

// =========================================================
// 1. كتالوج الأصناف والبحث السريع (محلي + خادم)
// =========================================================
const catalogProducts = ref([])
const isCatalogLoaded = ref(false)
const isRemoteSearching = ref(false)
let remoteSearchTimer = null

const isAllowedBomMaterial = (product) => {
  const currentId = props.currentProductId ? Number(props.currentProductId) : null
  if (currentId !== null && Number(product.id) === currentId) return false

  if (includeCommercialProducts.value) {
    return product.type === 'raw_material' || product.type === 'storable'
  }

  return product.type === 'raw_material'
}

const extractProductBarcodes = (product) => {
  const directBarcodes = Array.isArray(product.barcodes)
    ? product.barcodes.map((b) => (typeof b === 'object' ? b.barcode : b))
    : product.barcode
      ? [product.barcode]
      : []

  const unitBarcodes = Array.isArray(product.units)
    ? product.units.flatMap((u) =>
        Array.isArray(u.barcodes)
          ? u.barcodes.map((b) => (typeof b === 'object' ? b.barcode : b))
          : u.barcode
            ? [u.barcode]
            : [],
      )
    : []

  return [...new Set([...directBarcodes, ...unitBarcodes])].filter(Boolean).map(String)
}

const normalizeProductForSearch = (product) => ({
  ...product,
  all_barcodes: extractProductBarcodes(product),
})

const loadCatalogProducts = async () => {
  if (isCatalogLoaded.value) return
  try {
    const response = await axios.get('/inventory/products', {
      params: {
        is_active: 1,
        per_page: 1000,
      },
    })
    const rawList = response.data?.data || response.data || []
    catalogProducts.value = rawList.map(normalizeProductForSearch)
    isCatalogLoaded.value = true
  } catch (err) {
    catalogProducts.value = []
  }
}

const searchableProducts = computed(() => {
  return catalogProducts.value.filter(isAllowedBomMaterial)
})

const parseMultiplierQuery = (input) => {
  if (!input) return { multiplier: 1, cleanQuery: '' }
  const match = input.trim().match(/^(\d+(\.\d+)?)\s*[*xX×]\s*(.*)$/)
  if (match) {
    return {
      multiplier: parseFloat(match[1]) || 1,
      cleanQuery: match[3]?.trim() || '',
    }
  }
  return { multiplier: 1, cleanQuery: input.trim() }
}

// =========================================================
// 2. إدارة مراجع الخلايا والتنقل بلوحة المفاتيح
// =========================================================
const cellRefs = ref({})
const dropdownItemRefs = ref([])
const columnsOrder = ['name', 'unit', 'qty', 'waste']
const activeTargetInput = ref(null)
const activeNumericField = ref({ col: null, index: null })
const activeMultiplier = ref(1)
const isDropdownManuallyNavigated = ref(false)

const setCellRef = (el, rowIndex, colKey) => {
  if (!cellRefs.value[rowIndex]) {
    cellRefs.value[rowIndex] = {}
  }
  if (el) {
    cellRefs.value[rowIndex][colKey] = el
  }
}

const setDropdownItemRef = (el, index) => {
  if (el) {
    dropdownItemRefs.value[index] = el
  }
}

const focusCell = (rowIndex, colKey, shouldScroll = true) => {
  nextTick(() => {
    const target = cellRefs.value[rowIndex]?.[colKey]
    if (target) {
      target.focus()
      nextTick(() => {
        if (typeof target.select === 'function') {
          target.select()
        }
      })
      if (shouldScroll && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
      }
    }
  })
}

const handleFieldFocus = (event) => {
  const el = event.target
  if (el) {
    if (typeof el.select === 'function') {
      el.select()
    }
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
    }
  }
}

const onNameInputFocus = (index, event) => {
  handleFieldFocus(event)
  activeDropdownIndex.value = index
  activeTargetInput.value = event.target
  searchResults.value = []
}

const getNumericDisplayValue = (row, fieldKey, colKey, index) => {
  if (activeNumericField.value.col === colKey && activeNumericField.value.index === index) {
    return row[fieldKey] === 0 || row[fieldKey] === null ? '' : row[fieldKey]
  }
  return formatSmartNumber(row[fieldKey])
}

const onNumericFocus = (colKey, index, event) => {
  activeNumericField.value = { col: colKey, index }
  nextTick(() => {
    handleFieldFocus(event)
  })
}

const onNumericBlur = (row, fieldKey, colKey, event) => {
  if (activeNumericField.value.col === colKey) {
    activeNumericField.value = { col: null, index: null }
  }
  const val = event.target.value.replace(/[^0-9.-]/g, '')
  row[fieldKey] = val === '' ? 0 : Math.max(0, Number(val))
}

const onNumericInput = (row, fieldKey, event) => {
  const val = event.target.value.replace(/[^0-9.-]/g, '')
  row[fieldKey] = val === '' ? 0 : Math.max(0, Number(val))
}

const isCursorAtStart = (el) => {
  if (!el || el.selectionStart === undefined) return true
  return el.selectionStart === 0
}

const isCursorAtEnd = (el) => {
  if (!el || el.selectionEnd === undefined) return true
  return el.selectionEnd >= el.value.length
}

const isTextFullySelected = (el) => {
  if (!el || el.selectionStart === undefined) return false
  return el.selectionStart === 0 && el.selectionEnd === el.value.length
}

const navigateHorizontal = (rowIndex, currentColKey, direction) => {
  const currentRow = rows.value[rowIndex]
  if (currentRow && !currentRow.raw_material_id && currentColKey === 'name') {
    if (direction < 0 && rowIndex > 0) {
      const prevRow = rows.value[rowIndex - 1]
      focusCell(rowIndex - 1, prevRow?.raw_material_id ? 'waste' : 'name', true)
    }
    return
  }

  const currentIdx = columnsOrder.indexOf(currentColKey)
  const targetIdx = currentIdx + direction

  if (targetIdx >= 0 && targetIdx < columnsOrder.length) {
    focusCell(rowIndex, columnsOrder[targetIdx], true)
  } else if (targetIdx >= columnsOrder.length) {
    if (rowIndex === rows.value.length - 1) {
      handleAddNewLineWithFocus()
    } else {
      focusCell(rowIndex + 1, 'name', true)
    }
  } else if (targetIdx < 0 && rowIndex > 0) {
    const prevRow = rows.value[rowIndex - 1]
    focusCell(rowIndex - 1, prevRow?.raw_material_id ? 'waste' : 'name', true)
  }
}

const handleAddNewLineWithFocus = async () => {
  rows.value = [...rows.value, createEmptyBomRow()]
  await nextTick()
  const newIndex = rows.value.length - 1
  focusCell(newIndex, 'name', true)
}

const handleRemoveRowWithFocus = async (index) => {
  if (rows.value.length <= 1) {
    rows.value = [createEmptyBomRow()]
    await nextTick()
    focusCell(0, 'name', true)
    return
  }
  const updated = rows.value.filter((_, i) => i !== index)
  rows.value = updated
  await nextTick()
  const targetIndex = Math.max(0, Math.min(index, rows.value.length - 1))
  focusCell(targetIndex, 'name', true)
}

const checkShortcuts = (event, index) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault()
    event.stopPropagation()
    handleAddNewLineWithFocus()
    return true
  }

  if (
    (event.altKey && event.key === 'Delete') ||
    (event.ctrlKey && (event.key === 'Delete' || event.key === 'Backspace'))
  ) {
    event.preventDefault()
    event.stopPropagation()
    handleRemoveRowWithFocus(index)
    return true
  }

  return false
}

// =========================================================
// 3. قائمة المقترحات الطافية والبحث اللحظي
// =========================================================
const activeDropdownIndex = ref(null)
const highlightedProductIndex = ref(0)
const searchResults = ref([])

const dropdownStyle = ref({
  top: 'auto',
  bottom: 'auto',
  right: '0px',
  width: '480px',
})

const updateDropdownPosition = (targetElement) => {
  if (!targetElement) return
  activeTargetInput.value = targetElement
  const rect = targetElement.getBoundingClientRect()
  const dropdownEstimatedHeight = 260
  const spaceBelow = window.innerHeight - rect.bottom
  const spaceAbove = rect.top

  const shouldOpenUpwards = spaceBelow < dropdownEstimatedHeight && spaceAbove > spaceBelow

  const preferredWidth = Math.max(rect.width, 480)
  const maxWidth = Math.min(preferredWidth, window.innerWidth - 20)
  const rightOffset = Math.max(10, window.innerWidth - rect.right)

  if (shouldOpenUpwards) {
    dropdownStyle.value = {
      top: 'auto',
      bottom: `${window.innerHeight - rect.top + 4}px`,
      right: `${rightOffset}px`,
      width: `${maxWidth}px`,
    }
  } else {
    dropdownStyle.value = {
      top: `${rect.bottom + 4}px`,
      bottom: 'auto',
      right: `${rightOffset}px`,
      width: `${maxWidth}px`,
    }
  }
}

const scrollHighlightedDropdownItemIntoView = () => {
  nextTick(() => {
    const el = dropdownItemRefs.value[highlightedProductIndex.value]
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' })
    }
  })
}

const onDropdownItemHover = (pIndex) => {
  highlightedProductIndex.value = pIndex
  isDropdownManuallyNavigated.value = true
}

const executeFastSearch = async (queryText, rowIndex, immediate = false, forceShowAll = false) => {
  clearTimeout(remoteSearchTimer)
  isDropdownManuallyNavigated.value = false
  const { multiplier, cleanQuery } = parseMultiplierQuery(queryText)
  activeMultiplier.value = multiplier
  const clean = cleanQuery ? cleanQuery.toLowerCase() : ''

  if (!clean) {
    if (!forceShowAll) {
      searchResults.value = []
      highlightedProductIndex.value = 0
      dropdownItemRefs.value = []
      return
    }

    await loadCatalogProducts()
    searchResults.value = searchableProducts.value.slice(0, 12)
    highlightedProductIndex.value = 0
    dropdownItemRefs.value = []
    if (activeTargetInput.value) {
      updateDropdownPosition(activeTargetInput.value)
    }
    return
  }

  // 1. البحث الفوري في الكتالوج المحلي
  const localResults = []
  for (const it of searchableProducts.value) {
    const matchedBarcode = it.all_barcodes?.find((b) => b && b.toLowerCase() === clean)
    const isNameMatch = it.name && it.name.toLowerCase().includes(clean)
    const isIdMatch = `prd-${it.id}`.includes(clean) || String(it.id) === clean
    const isSkuMatch = it.sku && it.sku.toLowerCase().includes(clean)

    if (matchedBarcode) {
      localResults.unshift({ ...it, matched_barcode: matchedBarcode })
    } else if (isNameMatch || isIdMatch || isSkuMatch) {
      localResults.push(it)
    }

    if (localResults.length >= 12) break
  }

  const exactBarcodeMatch = localResults.find((r) => r.matched_barcode)
  if (immediate) {
    if (exactBarcodeMatch) {
      await onSelectMaterial(rows.value[rowIndex], exactBarcodeMatch, rowIndex, multiplier, true)
      return
    }
    if (localResults.length === 1) {
      const isBarcodeMatch = Boolean(localResults[0].matched_barcode)
      await onSelectMaterial(
        rows.value[rowIndex],
        localResults[0],
        rowIndex,
        multiplier,
        isBarcodeMatch,
      )
      return
    }
  }

  searchResults.value = localResults
  highlightedProductIndex.value = 0
  dropdownItemRefs.value = []

  if (activeTargetInput.value) {
    updateDropdownPosition(activeTargetInput.value)
  }

  // 2. البحث من الخادم إذا لم تتوفر نتائج محلية
  if (localResults.length === 0) {
    const runRemoteSearch = async () => {
      isRemoteSearching.value = true
      try {
        const params = {
          is_active: 1,
          search: cleanQuery,
          per_page: 15,
        }
        if (!includeCommercialProducts.value) {
          params.type = 'raw_material'
        }

        const response = await axios.get('/inventory/products', { params })
        const remoteList = (response.data?.data || response.data || [])
          .filter(isAllowedBomMaterial)
          .map(normalizeProductForSearch)

        if (immediate && remoteList.length === 1) {
          await onSelectMaterial(rows.value[rowIndex], remoteList[0], rowIndex, multiplier, true)
          return
        }

        searchResults.value = remoteList
        highlightedProductIndex.value = 0
        dropdownItemRefs.value = []
        if (activeTargetInput.value) {
          updateDropdownPosition(activeTargetInput.value)
        }
      } catch (err) {
        searchResults.value = []
      } finally {
        isRemoteSearching.value = false
      }
    }

    if (immediate) {
      await runRemoteSearch()
    } else {
      remoteSearchTimer = setTimeout(runRemoteSearch, 200)
    }
  }
}

watch(includeCommercialProducts, () => {
  searchResults.value = []
  if (activeDropdownIndex.value !== null) {
    const currentRow = rows.value[activeDropdownIndex.value]
    if (currentRow?.raw_material_name?.trim()) {
      executeFastSearch(currentRow.raw_material_name, activeDropdownIndex.value, false, false)
    }
  }
})

const onItemNameInput = (row, index, event) => {
  isDropdownManuallyNavigated.value = false
  if (row.raw_material_id) {
    row.raw_material_id = null
    row.raw_material_sku = ''
    row.raw_material_cost_price = 0
    row.product_unit_id = ''
    row.unit_name = ''
    row.conversion_factor = 1
    row.available_units = []
  }
  activeDropdownIndex.value = index
  updateDropdownPosition(event.target)
  executeFastSearch(row.raw_material_name, index, false, false)
}

const closeSearchDropdownDelayed = () => {
  setTimeout(() => {
    activeDropdownIndex.value = null
    activeTargetInput.value = null
    searchResults.value = []
    isDropdownManuallyNavigated.value = false
  }, 200)
}

const triggerRowFeedback = (targetRow, withFlash = true) => {
  if (withFlash) {
    targetRow._flashing = false
    nextTick(() => {
      targetRow._flashing = true
    })
    setTimeout(() => {
      targetRow._flashing = false
    }, 800)
  }

  targetRow._popping = false
  nextTick(() => {
    targetRow._popping = true
  })
  setTimeout(() => {
    targetRow._popping = false
  }, 400)
}

/**
 * تسكين واختيار المادة الخام مع دمج التكرار التلقائي والتوجيه الذكي للمؤشر
 */
const onSelectMaterial = async (row, product, index, initialQty = 1, isBarcode = false) => {
  if (!row || rows.value[index] !== row) return

  const availableUnits = Array.isArray(product.units)
    ? product.units.map((u) => ({
        id: u.id,
        unit_id: u.unit_id,
        unit_name: u.unit_name,
        conversion_factor: Number(u.conversion_factor) || 1,
        is_base_unit: Boolean(u.is_base_unit),
      }))
    : []

  const defaultUnit = availableUnits.find((u) => u.is_base_unit) || availableUnits[0] || null
  const defaultProductUnitId = defaultUnit?.id || ''
  const addQty = Number(initialQty) > 0 ? Number(initialQty) : 1

  // 1. فحص التكرار التلقائي والدمج الفوري للكمية إذا كانت نفس المادة ونفس الوحدة
  const existingIndex = rows.value.findIndex(
    (it, idx) =>
      idx !== index &&
      Number(it.raw_material_id) === Number(product.id) &&
      String(it.product_unit_id) === String(defaultProductUnitId),
  )

  if (existingIndex !== -1) {
    const existingRow = rows.value[existingIndex]
    existingRow.quantity = Number(((parseFloat(existingRow.quantity) || 0) + addQty).toFixed(4))
    triggerRowFeedback(existingRow, true)

    Object.assign(row, createEmptyBomRow())

    activeDropdownIndex.value = null
    activeTargetInput.value = null
    searchResults.value = []
    dropdownItemRefs.value = []
    activeMultiplier.value = 1
    isDropdownManuallyNavigated.value = false

    focusCell(index, 'name', true)
    return
  }

  // 2. تسكين مكوّن جديد في السطر
  row.raw_material_id = product.id
  row.raw_material_name = product.name || ''
  row.raw_material_sku = product.sku || ''
  row.raw_material_cost_price = Number(product.cost_price) || 0
  row.available_units = availableUnits
  row.product_unit_id = defaultProductUnitId
  row.unit_name = defaultUnit?.unit_name || ''
  row.conversion_factor = defaultUnit ? Number(defaultUnit.conversion_factor) || 1 : 1
  row.quantity = addQty
  row.waste_percentage = row.waste_percentage ?? 0
  triggerRowFeedback(row, false)

  activeDropdownIndex.value = null
  activeTargetInput.value = null
  searchResults.value = []
  dropdownItemRefs.value = []
  activeMultiplier.value = 1
  isDropdownManuallyNavigated.value = false

  // 3. توجيه المؤشر حسب طريقة الإدخال (مسح باركود مستمر أو تحديد كمية)
  if (isBarcode) {
    const nextEmptyIndex = rows.value.findIndex((r, idx) => idx > index && !r.raw_material_id)
    if (nextEmptyIndex !== -1) {
      focusCell(nextEmptyIndex, 'name', true)
    } else {
      await handleAddNewLineWithFocus()
    }
  } else {
    focusCell(index, 'qty', true)
  }
}

const onUnitSelectChange = (row, event) => {
  const selectedId = Number(event.target.value) || ''
  row.product_unit_id = selectedId
  const matchedUnit = row.available_units?.find((u) => Number(u.id) === Number(selectedId))
  row.unit_name = matchedUnit?.unit_name || ''
  row.conversion_factor = matchedUnit ? Number(matchedUnit.conversion_factor) || 1 : 1
}

// =========================================================
// 4. معالجات مفاتيح لوحة المفاتيح لكل عمود
// =========================================================
const handleNameKeydown = async (event, row, index) => {
  if (checkShortcuts(event, index)) return

  if (event.key === 'F4') {
    event.preventDefault()
    activeDropdownIndex.value = index
    updateDropdownPosition(event.target)
    await executeFastSearch(row.raw_material_name || '', index, false, true)
    return
  }

  const isDropdownOpen = activeDropdownIndex.value === index && searchResults.value.length > 0

  if (isDropdownOpen) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      isDropdownManuallyNavigated.value = true
      highlightedProductIndex.value =
        (highlightedProductIndex.value + 1) % searchResults.value.length
      scrollHighlightedDropdownItemIntoView()
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      isDropdownManuallyNavigated.value = true
      highlightedProductIndex.value =
        (highlightedProductIndex.value - 1 + searchResults.value.length) %
        searchResults.value.length
      scrollHighlightedDropdownItemIntoView()
      return
    }

    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      const selected = searchResults.value[highlightedProductIndex.value]
      if (selected) {
        const isBarcode = Boolean(selected.matched_barcode && !isDropdownManuallyNavigated.value)
        await onSelectMaterial(row, selected, index, activeMultiplier.value, isBarcode)
      }
      return
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      activeDropdownIndex.value = null
      searchResults.value = []
      isDropdownManuallyNavigated.value = false
      return
    }
  }

  if (event.key === 'Enter') {
    event.preventDefault()
    if (!row.raw_material_id && row.raw_material_name && row.raw_material_name.trim().length > 0) {
      await executeFastSearch(row.raw_material_name, index, true, false)
      return
    }
    activeDropdownIndex.value = null
    if (row.raw_material_id) {
      focusCell(index, 'qty', true)
    }
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    activeDropdownIndex.value = null
    if (index < rows.value.length - 1) {
      focusCell(index + 1, 'name', true)
    } else {
      handleAddNewLineWithFocus()
    }
    return
  }

  if (event.key === 'ArrowUp') {
    if (index > 0) {
      event.preventDefault()
      activeDropdownIndex.value = null
      if (!row.raw_material_name || row.raw_material_name.trim() === '') {
        const prevRow = rows.value[index - 1]
        focusCell(index - 1, prevRow?.raw_material_id ? 'qty' : 'name', true)
      } else {
        focusCell(index - 1, 'name', true)
      }
    }
    return
  }

  if (event.key === 'ArrowLeft') {
    const el = event.target
    if (isTextFullySelected(el) || isCursorAtEnd(el) || !row.raw_material_name) {
      event.preventDefault()
      activeDropdownIndex.value = null
      navigateHorizontal(index, 'name', 1)
    }
    return
  }

  if (event.key === 'ArrowRight') {
    const el = event.target
    if (isTextFullySelected(el) || isCursorAtStart(el)) {
      if (index > 0) {
        event.preventDefault()
        activeDropdownIndex.value = null
        navigateHorizontal(index, 'name', -1)
      }
    }
  }
}

const handleUnitKeydown = (event, row, index) => {
  if (checkShortcuts(event, index)) return

  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    navigateHorizontal(index, 'unit', 1)
    return
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault()
    navigateHorizontal(index, 'unit', -1)
    return
  }

  if (event.key === 'Enter') {
    event.preventDefault()
    focusCell(index, 'qty', true)
  }
}

const handleQtyKeydown = (event, row, index) => {
  if (checkShortcuts(event, index)) return

  if (event.key === 'Enter') {
    event.preventDefault()
    focusCell(index, 'waste', true)
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (index < rows.value.length - 1) {
      const nextRow = rows.value[index + 1]
      focusCell(index + 1, nextRow?.raw_material_id ? 'qty' : 'name', true)
    } else {
      handleAddNewLineWithFocus()
    }
    return
  }

  if (event.key === 'ArrowUp') {
    if (index > 0) {
      event.preventDefault()
      const prevRow = rows.value[index - 1]
      focusCell(index - 1, prevRow?.raw_material_id ? 'qty' : 'name', true)
    }
    return
  }

  const el = event.target
  if (event.key === 'ArrowLeft') {
    if (isTextFullySelected(el) || isCursorAtEnd(el)) {
      event.preventDefault()
      navigateHorizontal(index, 'qty', 1)
    }
    return
  }

  if (event.key === 'ArrowRight') {
    if (isTextFullySelected(el) || isCursorAtStart(el)) {
      event.preventDefault()
      navigateHorizontal(index, 'qty', -1)
    }
  }
}

const handleWasteKeydown = (event, row, index) => {
  if (checkShortcuts(event, index)) return

  if (event.key === 'Enter') {
    event.preventDefault()
    if (index < rows.value.length - 1) {
      focusCell(index + 1, 'name', true)
    } else {
      handleAddNewLineWithFocus()
    }
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (index < rows.value.length - 1) {
      const nextRow = rows.value[index + 1]
      focusCell(index + 1, nextRow?.raw_material_id ? 'waste' : 'name', true)
    } else {
      handleAddNewLineWithFocus()
    }
    return
  }

  if (event.key === 'ArrowUp') {
    if (index > 0) {
      event.preventDefault()
      const prevRow = rows.value[index - 1]
      focusCell(index - 1, prevRow?.raw_material_id ? 'waste' : 'name', true)
    }
    return
  }

  const el = event.target
  if (event.key === 'ArrowLeft') {
    if (isTextFullySelected(el) || isCursorAtEnd(el)) {
      event.preventDefault()
      if (index < rows.value.length - 1) {
        focusCell(index + 1, 'name', true)
      } else {
        handleAddNewLineWithFocus()
      }
    }
    return
  }

  if (event.key === 'ArrowRight') {
    if (isTextFullySelected(el) || isCursorAtStart(el)) {
      event.preventDefault()
      navigateHorizontal(index, 'waste', -1)
    }
  }
}

const handleScrollOrResize = () => {
  if (activeDropdownIndex.value !== null && activeTargetInput.value) {
    updateDropdownPosition(activeTargetInput.value)
  }
}

onMounted(async () => {
  window.addEventListener('scroll', handleScrollOrResize, true)
  window.addEventListener('resize', handleScrollOrResize)

  if (!Array.isArray(props.modelValue) || props.modelValue.length === 0) {
    emit('update:modelValue', [createEmptyBomRow()])
  } else if (props.modelValue[props.modelValue.length - 1]?.raw_material_id) {
    emit('update:modelValue', [...props.modelValue, createEmptyBomRow()])
  }

  await loadCatalogProducts()

  nextTick(() => {
    const firstEmptyIdx = rows.value.findIndex((r) => !r.raw_material_id)
    focusCell(firstEmptyIdx !== -1 ? firstEmptyIdx : 0, 'name', false)
  })
})

onBeforeUnmount(() => {
  clearTimeout(remoteSearchTimer)
  window.removeEventListener('scroll', handleScrollOrResize, true)
  window.removeEventListener('resize', handleScrollOrResize)
})
</script>
