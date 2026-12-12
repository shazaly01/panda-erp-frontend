<!--src\modules\inventory\views\products\ProductCreateView.vue-->
<template>
  <div class="max-w-7xl mx-auto pb-32" dir="rtl">
    <!-- حالة تحميل البيانات المرجعية -->
    <div
      v-if="isLoading"
      class="p-12 bg-surface-header rounded-xl border border-surface-border text-center"
    >
      <svg
        class="animate-spin h-8 w-8 text-primary mx-auto mb-2.5"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          class="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          stroke-width="4"
        ></circle>
        <path
          class="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        ></path>
      </svg>
      <p class="text-xs font-semibold text-text-muted">جاري تحميل القوائم المرجعية والخيارات...</p>
    </div>

    <!-- نموذج إدخال الصنف بتخطيط حرف T -->
    <ProductForm
      v-else
      ref="productFormRef"
      v-model="form"
      :categories="categories"
      :units-list="unitsList"
      :price-lists="priceLists"
      :warehouses="warehouses"
    />

    <!-- شريط الإجراءات السفلي العائم المعتمد للتحكم -->
    <div
      class="fixed bottom-0 left-0 right-0 z-30 bg-surface-section/95 backdrop-blur-md border-t border-surface-border py-3 px-4 sm:px-6 shadow-lg"
    >
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <div class="text-xs text-text-muted hidden sm:block">
          تلميح: اضغط
          <kbd
            class="px-1.5 py-0.5 bg-surface-ground border border-surface-border rounded font-mono font-bold text-text-primary"
            >Ctrl</kbd
          >
          +
          <kbd
            class="px-1.5 py-0.5 bg-surface-ground border border-surface-border rounded font-mono font-bold text-text-primary"
            >Enter</kbd
          >
          للحفظ السريع.
        </div>

        <div class="flex items-center gap-2.5 ms-auto">
          <AppButton variant="secondary" size="sm" @click="cancel" :disabled="isSaving">
            إلغاء
          </AppButton>

          <AppButton
            variant="secondary"
            size="sm"
            @click="submit(true)"
            :disabled="isSaving || isLoading"
            class="bg-primary/10 text-primary hover:bg-primary/20 border-primary/30"
          >
            <span v-if="isSaving && saveMode === 'new'">جاري الحفظ...</span>
            <span v-else>حفظ وإضافة آخر</span>
          </AppButton>

          <AppButton size="sm" @click="submit(false)" :disabled="isSaving || isLoading">
            <span v-if="isSaving && saveMode === 'close'">جاري الحفظ...</span>
            <span v-else>حفظ وإنهاء</span>
          </AppButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useProductStore } from '@/modules/inventory/stores/productStore'
import axios from '@/services/apiClient'

import AppButton from '@/components/ui/AppButton.vue'
import ProductForm from './components/ProductForm.vue'

const router = useRouter()
const toast = useToast()
const productStore = useProductStore()

const productFormRef = ref(null)
const isLoading = ref(true)
const isSaving = ref(false)
const saveMode = ref('close')

// القوائم المرجعية
const categories = ref([])
const unitsList = ref([])
const priceLists = ref([])
const warehouses = ref([])

// دالة توليد حالة النموذج الافتراضية مع الاحتفاظ بالتصنيف والوحدة الأساسية عند الإدخال المتتالي
const buildFormData = (previousForm = null) => {
  const defaultPriceListId = priceLists.value[0]?.id || null
  const canBeSold = previousForm ? (previousForm.can_be_sold ?? true) : true
  const canBePurchased = previousForm ? (previousForm.can_be_purchased ?? true) : true

  const previousBaseUnit =
    previousForm?.units?.find((u) => u.is_base_unit) || previousForm?.units?.[0] || null
  const preservedUnitId = previousBaseUnit?.unit_id ?? null

  return {
    name: '',
    sku: '',
    aliases: '',
    cost_price: 0,
    description: '',
    image: null,
    remove_image: false,
    is_active: true,

    // الاحتفاظ بالتصنيف وطبيعة الصنف والوحدة الأساسية لتسريع الإدخال المتكرر
    category_id: previousForm ? previousForm.category_id : null,
    type: previousForm ? previousForm.type : 'storable',
    can_be_sold: canBeSold,
    can_be_purchased: canBePurchased,
    valuation_method: previousForm ? previousForm.valuation_method : 'avco',
    tracking_type: previousForm ? previousForm.tracking_type : 'none',
    inventory_policy: previousForm ? previousForm.inventory_policy : 'direct_deduction',

    units: [
      {
        unit_id: preservedUnitId,
        conversion_factor: 1,
        is_base_unit: true,
        is_purchase_unit: canBePurchased,
        is_sale_unit: canBeSold,
        barcodes: [''],
        prices: defaultPriceListId
          ? [{ price_list_id: defaultPriceListId, price: 0, profit_margin: null, min_quantity: 1 }]
          : [],
      },
    ],
    reorder_rules: [],
    bom_items: [],
  }
}

const form = ref(buildFormData())

// اختصار الحفظ السريع
const handleGlobalKeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault()
    if (!isSaving.value && !isLoading.value) {
      submit(false)
    }
  }
}

onMounted(async () => {
  window.addEventListener('keydown', handleGlobalKeydown)

  try {
    const [categoriesRes, unitsRes, priceListsRes, warehousesRes] = await Promise.all([
      axios.get('/inventory/categories?is_active=1&all=1'),
      axios.get('/inventory/units?is_active=1'),
      axios.get('/inventory/price-lists?is_active=1'),
      axios.get('/inventory/warehouses?is_active=1'),
    ])

    categories.value = categoriesRes.data?.data || categoriesRes.data || []
    unitsList.value = unitsRes.data?.data || unitsRes.data || []
    priceLists.value = priceListsRes.data?.data || priceListsRes.data || []
    warehouses.value = warehousesRes.data?.data || warehousesRes.data || []

    form.value = buildFormData()
    productFormRef.value?.focusNameInput()
  } catch (error) {
    toast.error('حدث خطأ أثناء تحميل البيانات المرجعية.')
  } finally {
    isLoading.value = false
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
})

const cancel = () => {
  router.push({ name: 'InventoryProductsList' })
}

const submit = async (stayOnPage = false) => {
  productFormRef.value?.commitPendingInputs()

  if (!form.value.name.trim()) {
    productFormRef.value?.focusNameInput()
    return toast.error('حقل اسم الصنف / المنتج مطلوب.')
  }
  if (!form.value.category_id) {
    productFormRef.value?.switchToTab('basic')
    return toast.error('يرجى اختيار تصنيف الصنف.')
  }
  if (!form.value.units || form.value.units.length === 0 || !form.value.units[0].unit_id) {
    productFormRef.value?.switchToTab('basic')
    return toast.error('يجب اختيار وحدة قياس أساسية للصنف.')
  }

  const baseUnits = form.value.units.filter((u) => u.is_base_unit)
  if (baseUnits.length !== 1) {
    productFormRef.value?.switchToTab('basic')
    return toast.error('يجب تحديد وحدة أساسية واحدة فقط للصنف.')
  }

  let cleanedBomItems = []
  if (form.value.type === 'composite' && form.value.inventory_policy !== 'no_stock_deduction') {
    const rawBomItems = Array.isArray(form.value.bom_items) ? form.value.bom_items : []

    const hasUnselectedTypedRow = rawBomItems.some(
      (item) =>
        !item.raw_material_id && item.raw_material_name && item.raw_material_name.trim() !== '',
    )
    if (hasUnselectedTypedRow) {
      productFormRef.value?.switchToTab('bom')
      return toast.error('يرجى اختيار المادة الخام من قائمة المقترحات أو مسح النص غير المكتمل.')
    }

    const validBomItems = rawBomItems.filter((item) => Boolean(item.raw_material_id))
    if (form.value.inventory_policy === 'auto_deduct_bom_on_sale' && validBomItems.length === 0) {
      productFormRef.value?.switchToTab('bom')
      return toast.error(
        'يجب إضافة مادة خام واحدة على الأقل عند اختيار سياسة خصم مكونات الوصفة (BOM).',
      )
    }

    const hasInvalidBomItem = validBomItems.some(
      (item) => !item.product_unit_id || Number(item.quantity) <= 0,
    )
    if (hasInvalidBomItem) {
      productFormRef.value?.switchToTab('bom')
      return toast.error('يرجى التأكد من تحديد الوحدة والكمية الصحيحة لجميع مكونات التجميع.')
    }

    cleanedBomItems = validBomItems.map((item) => ({
      raw_material_id: Number(item.raw_material_id),
      product_unit_id: Number(item.product_unit_id),
      quantity: Number(item.quantity),
      waste_percentage: Number(item.waste_percentage) || 0,
      notes: item.notes || null,
    }))
  }

  const payload = {
    ...form.value,
    bom_items: cleanedBomItems,
  }

  isSaving.value = true
  saveMode.value = stayOnPage ? 'new' : 'close'

  try {
    await productStore.createProduct(payload)

    if (stayOnPage) {
      toast.success('تم حفظ الصنف بنجاح. يمكنك إدخال الصنف التالي الآن.')

      const previousFormState = { ...form.value }
      form.value = buildFormData(previousFormState)

      productFormRef.value?.resetLocalState()
      productFormRef.value?.resetToFirstTab()
      productFormRef.value?.focusNameInput()
    } else {
      toast.success('تمت إضافة الصنف بنجاح.')
      router.push({ name: 'InventoryProductsList' })
    }
  } catch (error) {
    const imageError = error.response?.data?.errors?.image?.[0]
    toast.error(imageError || productStore.error || 'حدث خطأ أثناء حفظ الصنف.')
  } finally {
    isSaving.value = false
  }
}
</script>
