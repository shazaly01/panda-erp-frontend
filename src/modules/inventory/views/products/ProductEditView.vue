<!--src\modules\inventory\views\products\ProductEditView.vue-->
<template>
  <div class="max-w-7xl mx-auto pb-32" dir="rtl">
    <!-- حالة تحميل بيانات الصنف والقوائم -->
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
      <p class="text-xs font-semibold text-text-muted">
        جاري تحميل بيانات الصنف والقوائم المرجعية...
      </p>
    </div>

    <!-- نموذج تعديل الصنف بتخطيط حرف T -->
    <ProductForm
      v-else
      ref="productFormRef"
      v-model="form"
      :categories="categories"
      :units-list="unitsList"
      :price-lists="priceLists"
      :warehouses="warehouses"
      :current-product-id="productId"
    />

    <!-- شريط الإجراءات السفلي العائم (مطابق لشاشة الإضافة تماماً) -->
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
          <AppButton size="sm" @click="submit" :disabled="isSaving || isLoading">
            <span v-if="isSaving">جاري الحفظ...</span>
            <span v-else>حفظ التعديلات</span>
          </AppButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useProductStore } from '@/modules/inventory/stores/productStore'
import axios from '@/services/apiClient'

import AppButton from '@/components/ui/AppButton.vue'
import ProductForm from './components/ProductForm.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const productStore = useProductStore()

const productFormRef = ref(null)
const productId = route.params.id
const isLoading = ref(true)
const isSaving = ref(false)

// القوائم المرجعية
const categories = ref([])
const unitsList = ref([])
const priceLists = ref([])
const warehouses = ref([])

const form = ref({
  name: '',
  sku: '',
  aliases: '',
  category_id: null,
  type: 'storable',
  valuation_method: 'avco',
  tracking_type: 'none',
  inventory_policy: 'direct_deduction',
  cost_price: 0,
  description: '',
  image: null,
  remove_image: false,
  is_active: true,
  can_be_sold: true,
  can_be_purchased: true,
  has_multiple_boms: false,
  units: [],
  reorder_rules: [],
  bom_items: [],
})

// تحويل كائن البيانات القادم من الـ API إلى الهيكل المتوافق مع Form Request
const mapProductToForm = (p) => {
  const canBeSold = p.can_be_sold ?? p.type !== 'raw_material'
  const canBePurchased = p.can_be_purchased ?? p.type !== 'composite'

  return {
    name: p.name || '',
    sku: p.sku || '',
    aliases: p.aliases || '',
    category_id: p.category_id || null,
    type: p.type || 'storable',
    valuation_method: p.valuation_method || 'avco',
    tracking_type: p.tracking_type || 'none',
    inventory_policy: p.effective_inventory_policy || p.inventory_policy || 'direct_deduction',
    cost_price: p.cost_price || 0,
    description: p.description || '',
    image: p.image_url || p.image?.url || null,
    remove_image: false,
    is_active: p.is_active ?? true,
    can_be_sold: canBeSold,
    can_be_purchased: canBePurchased,
    has_multiple_boms: Boolean(p.has_multiple_boms),
    units: p.units?.length
      ? p.units.map((u) => ({
          unit_id: u.unit_id,
          conversion_factor: u.conversion_factor,
          is_base_unit: u.is_base_unit,
          is_purchase_unit: u.is_purchase_unit,
          is_sale_unit: u.is_sale_unit,
          barcodes: u.barcodes?.length ? [...u.barcodes] : [''],
          prices: u.prices?.length
            ? u.prices.map((pr) => ({
                price_list_id: pr.price_list_id,
                price: pr.price,
                profit_margin: pr.profit_margin ?? null,
                min_quantity: pr.min_quantity,
              }))
            : [],
        }))
      : [
          {
            unit_id: null,
            conversion_factor: 1,
            is_base_unit: true,
            is_purchase_unit: canBePurchased,
            is_sale_unit: canBeSold,
            barcodes: [''],
            prices: [],
          },
        ],
    reorder_rules: p.reorder_rules?.length
      ? p.reorder_rules.map((r) => ({
          warehouse_id: r.warehouse_id,
          min_quantity: r.min_quantity,
          max_quantity: r.max_quantity,
          reorder_quantity: r.reorder_quantity,
          is_active: r.is_active ?? true,
        }))
      : [],
    bom_items: Array.isArray(p.bom_items)
      ? p.bom_items.map((item) => ({
          id: item.id,
          raw_material_id: item.raw_material_id,
          raw_material_name: item.raw_material_name || '',
          raw_material_sku: item.raw_material_sku || '',
          raw_material_cost_price: Number(item.raw_material_cost_price) || 0,
          product_unit_id: item.product_unit_id,
          unit_name: item.unit_name || '',
          conversion_factor: Number(item.conversion_factor) || 1,
          quantity: Number(item.quantity) || 1,
          waste_percentage: Number(item.waste_percentage) || 0,
          notes: item.notes || '',
          available_units: Array.isArray(item.available_units) ? item.available_units : [],
          _flashing: false,
          _popping: false,
        }))
      : [],
  }
}

// اختصار الحفظ السريع عبر لوحة المفاتيح
const handleGlobalKeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault()
    if (!isSaving.value && !isLoading.value) {
      submit()
    }
  }
}

onMounted(async () => {
  window.addEventListener('keydown', handleGlobalKeydown)

  try {
    const [categoriesRes, unitsRes, priceListsRes, warehousesRes, productData] = await Promise.all([
      axios.get('/inventory/categories?is_active=1&all=1'),
      axios.get('/inventory/units?is_active=1'),
      axios.get('/inventory/price-lists?is_active=1'),
      axios.get('/inventory/warehouses?is_active=1'),
      productStore.fetchProduct(productId),
    ])

    categories.value = categoriesRes.data?.data || categoriesRes.data || []
    unitsList.value = unitsRes.data?.data || unitsRes.data || []
    priceLists.value = priceListsRes.data?.data || priceListsRes.data || []
    warehouses.value = warehousesRes.data?.data || warehousesRes.data || []

    if (productData) {
      form.value = mapProductToForm(productData)
    }
  } catch (error) {
    toast.error('حدث خطأ أثناء تحميل بيانات الصنف والقوائم.')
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

const submit = async () => {
  productFormRef.value?.commitPendingInputs()

  if (!form.value.name.trim()) {
    productFormRef.value?.focusNameInput()
    return toast.error('حقل اسم المنتج مطلوب.')
  }
  if (!form.value.units || form.value.units.length === 0 || !form.value.units[0].unit_id) {
    productFormRef.value?.switchToTab('basic')
    return toast.error('يجب إضافة وحدة قياس واحدة على الأقل للصنف.')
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
  try {
    await productStore.updateProduct(productId, payload)
    toast.success('تم تحديث بيانات الصنف بنجاح.')
    router.push({ name: 'InventoryProductsList' })
  } catch (error) {
    const imageError = error.response?.data?.errors?.image?.[0]
    toast.error(imageError || productStore.error || 'حدث خطأ أثناء حفظ التعديلات.')
  } finally {
    isSaving.value = false
  }
}
</script>
