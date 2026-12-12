<!-- src/modules/sales/views/terminals/PosTerminalsView.vue -->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12">
    <!-- رأس الصفحة وإجراءات الإدارة -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">إعدادات نقاط البيع (POS)</h1>
        <p class="text-sm text-text-muted mt-1">
          تهيئة أجهزة الكاشير وعزل المستودعات، مراكز التكلفة، الصناديق، التصنيفات، ووضع التشغيل لكل
          نقطة بيع.
        </p>
      </div>

      <div class="flex items-center gap-2.5">
        <AppButton variant="secondary" :disabled="loading" @click="refreshCurrentPage">
          تحديث
        </AppButton>

        <AppButton
          v-if="authStore.can('sales.terminals.create')"
          icon="plus"
          @click="openCreateModal"
        >
          إضافة نقطة بيع
        </AppButton>
      </div>
    </div>

    <!-- شريط البحث والفلترة -->
    <PosTerminalsFilter
      v-model:search-query="searchQuery"
      v-model:warehouse-filter="warehouseFilter"
      v-model:ui-mode-filter="uiModeFilter"
      v-model:status-filter="statusFilter"
      @update:search-query="onSearch"
      @update:warehouse-filter="handlePageChange(1)"
      @update:ui-mode-filter="handlePageChange(1)"
      @update:status-filter="handlePageChange(1)"
      @reset="resetFilters"
    />

    <!-- جدول نقاط البيع والترقيم -->
    <PosTerminalsTable
      :terminals="terminals"
      :pagination="pagination"
      :loading="loading"
      @page-change="handlePageChange"
      @edit="openEditModal"
      @delete="openDeleteDialog"
      @manage-tables="openTablesModal"
    />

    <!-- نافذة الإضافة والتعديل -->
    <PosTerminalModal
      v-if="isModalOpen"
      v-model="isModalOpen"
      :terminal-to-edit="terminalToEdit"
      @saved="onTerminalSaved"
    />

    <!-- نافذة إدارة طاولات نقطة البيع -->
    <PosTerminalTablesModal
      v-model="isTablesModalOpen"
      :terminal="terminalForTables"
      @updated="onTerminalSaved"
    />

    <!-- نافذة تأكيد الحذف -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف نقطة البيع"
      :message="`هل أنت متأكد من رغبتك في حذف نقطة البيع (${terminalToDelete?.name || ''})؟ لن يسمح النظام بالحذف إذا كانت النقطة مرتبطة بورديات سابقة، ويمكنك تعطيلها بدلاً من ذلك.`"
      confirm-text="حذف نهائي"
      confirm-variant="danger"
      @confirmed="confirmDelete"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import { usePosTerminalStore } from '@/modules/sales/stores/posTerminalStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import PosTerminalsFilter from './components/PosTerminalsFilter.vue'
import PosTerminalsTable from './components/PosTerminalsTable.vue'
import PosTerminalModal from './components/PosTerminalModal.vue'
import PosTerminalTablesModal from './components/PosTerminalTablesModal.vue'

// -- تهيئة المخازن والتنبيهات --
const authStore = useAuthStore()
const posTerminalStore = usePosTerminalStore()
const toast = useToast()

const { terminals, pagination, loading } = storeToRefs(posTerminalStore)

// -- حالة الفلاتر --
const searchQuery = ref('')
const warehouseFilter = ref('')
const uiModeFilter = ref('')
const statusFilter = ref('')
let searchTimeout = null

const onSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    handlePageChange(1)
  }, 500)
}

const resetFilters = () => {
  clearTimeout(searchTimeout)
  searchQuery.value = ''
  warehouseFilter.value = ''
  uiModeFilter.value = ''
  statusFilter.value = ''
  handlePageChange(1)
}

// -- جلب البيانات والترقيم --
const handlePageChange = async (page = 1) => {
  const filters = {
    search: searchQuery.value.trim(),
    warehouse_id: warehouseFilter.value,
    ui_mode: uiModeFilter.value,
    is_active: statusFilter.value,
  }

  try {
    await posTerminalStore.fetchTerminals(page, filters)
  } catch (error) {
    toast.error(posTerminalStore.error || 'حدث خطأ أثناء تحميل قائمة نقاط البيع.')
  }
}

const refreshCurrentPage = () => {
  handlePageChange(pagination.value?.current_page || 1)
}

onMounted(() => {
  handlePageChange(1)
})

onBeforeUnmount(() => {
  clearTimeout(searchTimeout)
})

// -- حالة النافذة المنبثقة --
const isModalOpen = ref(false)
const terminalToEdit = ref(null)
const isTablesModalOpen = ref(false)
const terminalForTables = ref(null)

const openTablesModal = (terminal) => {
  terminalForTables.value = terminal
  isTablesModalOpen.value = true
}

const openCreateModal = () => {
  terminalToEdit.value = null
  isModalOpen.value = true
}

const openEditModal = (terminal) => {
  terminalToEdit.value = terminal
  isModalOpen.value = true
}

const onTerminalSaved = () => {
  handlePageChange(pagination.value?.current_page || 1)
}

// -- حالة الحذف --
const isDeleteDialogOpen = ref(false)
const terminalToDelete = ref(null)

const openDeleteDialog = (terminal) => {
  terminalToDelete.value = terminal
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!terminalToDelete.value) return

  try {
    await posTerminalStore.deleteTerminal(terminalToDelete.value.id)
    toast.success('تم حذف نقطة البيع بنجاح.')

    const targetPage =
      terminals.value.length === 0 && pagination.value?.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value?.current_page || 1

    await handlePageChange(targetPage)
  } catch (error) {
    toast.error(posTerminalStore.error || 'فشلت عملية حذف نقطة البيع.')
  } finally {
    isDeleteDialogOpen.value = false
    terminalToDelete.value = null
  }
}
</script>
