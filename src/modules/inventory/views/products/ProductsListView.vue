<!--src\modules\inventory\views\products\ProductsListView.vue-->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12">
    <!-- الشريط العلوي لشاشة قائمة المنتجات -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">الأصناف والمنتجات</h1>
        <p class="text-sm text-text-muted mt-1">
          إدارة بطاقات الأصناف، قوائم الأسعار للوحدات، الباركودات، وقواعد حد الأمان وإعادة الطلب
          بالمستودعات.
        </p>
      </div>
      <AppButton
        v-if="authStore.can('inventory.products.create')"
        @click="goToCreatePage"
        icon="plus"
      >
        إضافة صنف جديد
      </AppButton>
    </div>

    <!-- مكون شريط الفلترة والبحث والتبويبات السريعة -->
    <ProductsFilter
      v-model:searchQuery="searchQuery"
      v-model:categoryFilter="categoryFilter"
      v-model:typeFilter="typeFilter"
      v-model:statusFilter="statusFilter"
      :categories="categories"
      @update:searchQuery="onSearch"
      @update:categoryFilter="handlePageChange(1)"
      @update:typeFilter="handlePageChange(1)"
      @update:statusFilter="handlePageChange(1)"
    />

    <!-- مكون جدول الأصناف مع التصفح -->
    <ProductsTable
      :products="products"
      :pagination="pagination"
      :loading="loading"
      @page-change="handlePageChange"
      @quick-edit="openQuickEditModal"
      @edit-image="openImageModal"
      @edit="goToEditPage"
      @delete="openDeleteDialog"
    />

    <!-- نافذة التعديل السريع للاسم والسعر عند النقر على سطر الصنف -->
    <ProductQuickEditModal
      v-model="isQuickEditOpen"
      :product="productToQuickEdit"
      @open-full-edit="goToEditPage"
    />

    <!-- نافذة تعديل وإضافة وحذف صورة الصنف مباشرة من الجدول -->
    <ProductImageModal
      v-model="isImageModalOpen"
      :product="productToEditImage"
      @saved="handleImageSaved"
    />

    <!-- حوار تأكيد الحذف -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف الصنف"
      :message="`هل أنت متأكد من رغبتك في حذف الصنف (${productToDelete?.name})؟ لا يمكن التراجع عن هذا الإجراء.`"
      confirm-text="حذف نهائي"
      confirm-variant="danger"
      @confirmed="confirmDelete"
    />
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import { useProductStore } from '@/modules/inventory/stores/productStore'
import axios from '@/services/apiClient'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import ProductsFilter from './components/ProductsFilter.vue'
import ProductsTable from './components/ProductsTable.vue'
import ProductQuickEditModal from './components/ProductQuickEditModal.vue'
import ProductImageModal from './components/ProductImageModal.vue'

const LIST_VIEW_STATE_KEY = 'erp_inventory_products_list_return_state'

// -- تهيئة الـ Router والـ Stores والـ Toast --
const router = useRouter()
const authStore = useAuthStore()
const productStore = useProductStore()
const toast = useToast()

const { products, pagination, loading } = storeToRefs(productStore)

// -- البيانات المرجعية للفلاتر --
const categories = ref([])

// -- الفلاتر والبحث --
const searchQuery = ref('')
const categoryFilter = ref('')
const typeFilter = ref('')
const statusFilter = ref('')
let searchTimeout = null

const onSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    handlePageChange(1)
  }, 400)
}

// -- جلب البيانات وإدارة التصفح (Pagination) --
const handlePageChange = async (page = 1) => {
  const filters = {
    page,
    search: searchQuery.value,
    category_id: categoryFilter.value,
    type: typeFilter.value,
    is_active: statusFilter.value,
  }

  try {
    await productStore.fetchProducts(filters)
  } catch (error) {
    toast.error('حدث خطأ أثناء جلب قائمة الأصناف.')
  }
}

const saveViewStateBeforeNavigation = () => {
  try {
    const state = {
      page: pagination.value?.current_page || 1,
      search: searchQuery.value,
      category_id: categoryFilter.value,
      type: typeFilter.value,
      is_active: statusFilter.value,
      scrollY: window.scrollY || 0,
    }
    sessionStorage.setItem(LIST_VIEW_STATE_KEY, JSON.stringify(state))
  } catch {
    // تجاهل في حال تقييد sessionStorage
  }
}

const consumeSavedViewState = () => {
  try {
    const raw = sessionStorage.getItem(LIST_VIEW_STATE_KEY)
    if (!raw) return null
    sessionStorage.removeItem(LIST_VIEW_STATE_KEY)
    return JSON.parse(raw)
  } catch {
    return null
  }
}

// جلب كامل شجرة التصنيفات النشطة للفلتر واستعادة الصفحة وموضع التمرير عند العودة من التعديل
onMounted(async () => {
  const savedState = consumeSavedViewState()

  if (savedState) {
    searchQuery.value = savedState.search ?? ''
    categoryFilter.value = savedState.category_id ?? ''
    typeFilter.value = savedState.type ?? ''
    statusFilter.value = savedState.is_active ?? ''
  }

  try {
    const [categoriesRes] = await Promise.all([
      axios.get('/inventory/categories?is_active=1&all=1'),
      handlePageChange(savedState?.page || 1),
    ])
    categories.value = categoriesRes.data?.data || categoriesRes.data || []
  } catch (err) {
    console.error('فشل جلب قائمة التصنيفات للفلتر:', err)
  }

  if (savedState && typeof savedState.scrollY === 'number' && savedState.scrollY > 0) {
    await nextTick()
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedState.scrollY, behavior: 'instant' })
    })
  }
})

onBeforeUnmount(() => {
  clearTimeout(searchTimeout)
})

// -- التعديل السريع عند النقر على سطر الصنف --
const isQuickEditOpen = ref(false)
const productToQuickEdit = ref(null)

const openQuickEditModal = (product) => {
  productToQuickEdit.value = product
  isQuickEditOpen.value = true
}

// -- تعديل صورة الصنف مباشرة من الجدول --
const isImageModalOpen = ref(false)
const productToEditImage = ref(null)

const openImageModal = (product) => {
  productToEditImage.value = product
  isImageModalOpen.value = true
}

const handleImageSaved = (responsePayload) => {
  const updated = responsePayload?.data || responsePayload
  if (
    updated &&
    productToEditImage.value &&
    Number(productToEditImage.value.id) === Number(updated.id)
  ) {
    productToEditImage.value = {
      ...productToEditImage.value,
      ...updated,
    }
  }
}

// -- التوجيه لشاشتي الإضافة والتعديل المستقلتين مع حفظ الصفحة وموضع التمرير --
const goToCreatePage = () => {
  saveViewStateBeforeNavigation()
  router.push({ name: 'InventoryProductsCreate' })
}

const goToEditPage = (product) => {
  saveViewStateBeforeNavigation()
  router.push({ name: 'InventoryProductsEdit', params: { id: product.id } })
}

// -- إدارة الحذف (Delete Dialog State) --
const isDeleteDialogOpen = ref(false)
const productToDelete = ref(null)

const openDeleteDialog = (product) => {
  productToDelete.value = product
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!productToDelete.value) return

  const preservedScrollY = window.scrollY || 0

  try {
    await productStore.deleteProduct(productToDelete.value.id)
    toast.success('تم حذف الصنف بنجاح.')

    const targetPage =
      products.value.length === 0 && pagination.value?.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value?.current_page || 1

    await handlePageChange(targetPage)

    await nextTick()
    requestAnimationFrame(() => {
      window.scrollTo({ top: preservedScrollY, behavior: 'instant' })
    })
  } catch (error) {
    toast.error(productStore.error || 'فشل عملية الحذف (قد يكون الصنف مرتبطاً بحركات مخزنية).')
  } finally {
    isDeleteDialogOpen.value = false
    productToDelete.value = null
  }
}
</script>
