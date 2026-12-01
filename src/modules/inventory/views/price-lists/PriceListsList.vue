<!-- src/modules/inventory/views/price-lists/PriceListsList.vue -->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12">
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">قوائم الأسعار</h1>
        <p class="text-sm text-text-muted mt-1">
          إدارة وتعريف قوائم وفئات التسعير المعتمدة للعملاء والمبيعات (مثل: أسعار التجزئة، الجملة،
          عملاء فئة A) وربطها بالعملات.
        </p>
      </div>
      <AppButton
        v-if="authStore.can('inventory.price_lists.create')"
        @click="openCreateModal"
        icon="plus"
      >
        إضافة قائمة أسعار
      </AppButton>
    </div>

    <PriceListsFilter
      v-model:searchQuery="searchQuery"
      v-model:statusFilter="statusFilter"
      @update:searchQuery="onSearch"
      @update:statusFilter="handlePageChange(1)"
    />

    <PriceListsTable
      :price-lists="priceLists"
      :pagination="pagination"
      :loading="loading"
      @page-change="handlePageChange"
      @edit="openEditModal"
      @delete="openDeleteDialog"
    />

    <PriceListModal
      v-if="isModalOpen"
      v-model="isModalOpen"
      :price-list-to-edit="priceListToEdit"
      @saved="onPriceListSaved"
    />

    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف قائمة الأسعار"
      :message="`هل أنت متأكد من رغبتك في حذف قائمة الأسعار (${priceListToDelete?.name})؟ لا يمكن التراجع عن هذا الإجراء.`"
      confirm-text="حذف نهائي"
      confirm-variant="danger"
      @confirmed="confirmDelete"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import { usePriceListStore } from '@/modules/inventory/stores/priceListStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import PriceListsFilter from './components/PriceListsFilter.vue'
import PriceListsTable from './components/PriceListsTable.vue'
import PriceListModal from './components/PriceListModal.vue'

// -- تهيئة الـ Stores --
const authStore = useAuthStore()
const priceListStore = usePriceListStore()
const toast = useToast()

const { priceLists, pagination, loading } = storeToRefs(priceListStore)

// -- الفلاتر والبحث --
const searchQuery = ref('')
const statusFilter = ref('')
let searchTimeout = null

const onSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    handlePageChange(1)
  }, 500)
}

// -- جلب البيانات وإدارة التصفح (Pagination) --
const handlePageChange = async (page = 1) => {
  const filters = {
    page,
    search: searchQuery.value,
    is_active: statusFilter.value,
  }

  try {
    await priceListStore.fetchPriceLists(filters)
  } catch (error) {
    toast.error('حدث خطأ أثناء جلب قوائم الأسعار.')
  }
}

onMounted(() => {
  handlePageChange(1)
})

// -- إدارة النافذة المنبثقة (Modal State) --
const isModalOpen = ref(false)
const priceListToEdit = ref(null)

const openCreateModal = () => {
  priceListToEdit.value = null
  isModalOpen.value = true
}

const openEditModal = (priceList) => {
  priceListToEdit.value = priceList
  isModalOpen.value = true
}

const onPriceListSaved = () => {
  handlePageChange(pagination.value?.current_page || 1)
}

// -- إدارة الحذف (Delete State) --
const isDeleteDialogOpen = ref(false)
const priceListToDelete = ref(null)

const openDeleteDialog = (priceList) => {
  priceListToDelete.value = priceList
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!priceListToDelete.value) return

  try {
    await priceListStore.deletePriceList(priceListToDelete.value.id)
    toast.success('تم حذف قائمة الأسعار بنجاح.')

    const targetPage =
      priceLists.value.length === 1 && pagination.value?.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value?.current_page || 1

    await handlePageChange(targetPage)
  } catch (error) {
    toast.error(priceListStore.error || 'فشل عملية الحذف.')
  } finally {
    isDeleteDialogOpen.value = false
    priceListToDelete.value = null
  }
}
</script>
