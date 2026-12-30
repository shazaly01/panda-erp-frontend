<!-- src/modules/hr/views/custodies/CustodiesList.vue -->
<template>
  <div class="space-y-4 max-w-7xl mx-auto pb-12 text-right font-sans" dir="rtl">
    <!-- ترويسة الصفحة -->
    <div class="flex flex-wrap justify-between items-center gap-3 py-1.5 border-b border-surface-border/60">
      <div class="flex items-center gap-2.5">
        <h1 class="text-sm sm:text-base font-black text-text-primary flex items-center gap-2">
          <span class="inline-block w-1.5 h-3.5 bg-primary rounded-full"></span>
          <span>العهد العينية</span>
        </h1>
        <span
          v-if="pagination?.total !== undefined"
          class="px-2 py-0.5 text-[11px] font-mono font-bold rounded-md bg-primary/10 text-primary border border-primary/25"
        >
          {{ pagination.total }}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <AppButton
          v-if="canManageCategories"
          variant="outline"
          size="sm"
          @click="isCategoriesModalOpen = true"
        >
          تصنيفات العهد
        </AppButton>

        <AppButton
          v-if="canCreate"
          variant="secondary"
          size="sm"
          @click="isFromIssueModalOpen = true"
        >
          تسجيل من إذن صرف مخزني
        </AppButton>

        <AppButton v-if="canCreate" size="sm" @click="openCreateModal">
          + إضافة عهدة
        </AppButton>
      </div>
    </div>

    <AppSegmented v-model="activeTab" :options="tabs" />

    <!-- كل ما عند موظف واحد -->
    <EmployeeCustodies
      v-if="activeTab === 'employee'"
      v-model:employee-id="selectedEmployeeId"
      :employees="allEmployees"
      @changed="refreshAll"
    />

    <!-- بطاقات KPI سريعة قابلة للضغط للفلترة الفورية -->
    <div v-if="activeTab === 'items' && summary" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
      <button
        v-for="card in kpiCards"
        :key="card.status"
        type="button"
        @click="toggleStatusFromCard(card.status)"
        class="p-3 rounded-xl border text-right transition-all duration-200 cursor-pointer bg-surface-section hover:border-primary/60"
        :class="
          statusFilter === card.status
            ? 'border-primary ring-2 ring-primary/20 shadow-sm'
            : 'border-surface-border'
        "
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-bold text-text-muted truncate">{{ card.label }}</span>
          <span class="w-2 h-2 rounded-full shrink-0" :class="card.dotClass"></span>
        </div>
        <div class="mt-1.5 flex items-baseline justify-between gap-1">
          <span class="text-lg font-black font-mono text-text-primary">{{ card.count }}</span>
          <span v-if="card.hint" class="text-[10px] font-mono text-text-muted truncate">
            {{ card.hint }}
          </span>
        </div>
      </button>
    </div>

    <!-- شريط البحث والفلترة -->
    <CustodiesFilter
      v-if="activeTab === 'items'"
      v-model:searchQuery="searchQuery"
      v-model:statusFilter="statusFilter"
      v-model:categoryFilter="categoryFilter"
      v-model:employeeFilter="employeeFilter"
      v-model:sourceFilter="sourceFilter"
      :categories="activeCategories"
      :employees="allEmployees"
    />

    <!-- جدول العهد -->
    <CustodiesTable
      v-if="activeTab === 'items'"
      :custodies="custodies"
      :pagination="pagination"
      :loading="loading"
      @page-change="handlePageChange"
      @edit="openEditModal"
      @delete="openDeleteDialog"
      @view-details="openDetailsModal"
      @action="openActionModal"
    />

    <!-- نافذة إضافة / تعديل عهدة -->
    <CustodyModal
      v-if="isCustodyModalOpen"
      v-model="isCustodyModalOpen"
      :custody-to-edit="custodyToEdit"
      :categories="activeCategories"
      :employees="allEmployees"
      @saved="refreshAll"
      @add-quantity="openAddQuantity"
    />

    <CustodyQuantityModal
      v-if="isQuantityModalOpen"
      v-model="isQuantityModalOpen"
      :custody="quantityPayload.custody"
      :initial-quantity="quantityPayload.quantity"
      @saved="refreshAll"
    />

    <!-- نافذة الاستلام من الموظفين -->
    <CustodyReceiveModal
      v-if="isReceiveModalOpen"
      v-model="isReceiveModalOpen"
      :custody="actionPayload.custody"
      :holding-id="actionPayload.holding?.id"
      @saved="refreshAll"
    />

    <!-- نافذة بقية الحركات (تسليم / نقل / صيانة / تلف / فقدان / استبعاد / إرجاع لمخزن البضاعة) -->
    <CustodyActionModal
      v-if="isActionModalOpen"
      v-model="isActionModalOpen"
      :custody="actionPayload.custody"
      :holding-id="actionPayload.holding?.id"
      :action-type="actionPayload.type"
      :employees="allEmployees"
      @completed="refreshAll"
    />

    <!-- نافذة استيراد من إذن صرف مخزني -->
    <CustodyFromIssueModal
      v-if="isFromIssueModalOpen"
      v-model="isFromIssueModalOpen"
      :categories="activeCategories"
      :employees="allEmployees"
      @created="refreshAll"
    />

    <!-- نافذة تفاصيل العهدة والخط الزمني للحركات والمرفقات -->
    <CustodyDetailsModal
      v-if="isDetailsModalOpen"
      v-model="isDetailsModalOpen"
      :custody-id="selectedCustodyId"
      @action="handleActionFromDetails"
      @updated="refreshAll"
    />

    <!-- نافذة إدارة التصنيفات -->
    <CustodyCategoriesModal
      v-if="isCategoriesModalOpen"
      v-model="isCategoriesModalOpen"
      @changed="refreshAll"
    />

    <!-- تأكيد الحذف -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف العهدة"
      :message="`هل أنت متأكد من حذف العهدة (${custodyToDelete?.item_name}) كود (${custodyToDelete?.code})؟`"
      confirm-text="حذف العهدة"
      confirm-variant="danger"
      @confirmed="confirmDelete"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import { useEmployeeStore } from '@/modules/hr/stores/employeeStore'
import { formatCurrency } from '@/utils/formatters'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import EmployeeCustodies from './components/EmployeeCustodies.vue'
import CustodiesFilter from './components/CustodiesFilter.vue'
import CustodiesTable from './components/CustodiesTable.vue'
import CustodyModal from './components/CustodyModal.vue'
import CustodyActionModal from './components/CustodyActionModal.vue'
import CustodyQuantityModal from './components/CustodyQuantityModal.vue'
import CustodyReceiveModal from './components/CustodyReceiveModal.vue'
import CustodyFromIssueModal from './components/CustodyFromIssueModal.vue'
import CustodyDetailsModal from './components/CustodyDetailsModal.vue'
import CustodyCategoriesModal from './components/CustodyCategoriesModal.vue'

const toast = useToast()
const authStore = useAuthStore()
const custodyStore = useCustodyStore()
const employeeStore = useEmployeeStore()

const { custodies, summary, activeCategories, pagination, loading } = storeToRefs(custodyStore)
const { allEmployees } = storeToRefs(employeeStore)

const canCreate = computed(() => authStore.can('hr.custodies.create') || authStore.can('hr.custodies.manage'))
const canManageCategories = computed(
  () => authStore.can('hr.custody_categories.manage') || authStore.can('hr.custodies.manage'),
)

// --- التبويبات: الأصناف، وعهد موظف واحد (يُفتح مباشرة من ملف الموظف عبر الرابط) ---
const route = useRoute()
const router = useRouter()
const tabs = [
  { value: 'items', label: 'الأصناف' },
  { value: 'employee', label: 'عهد موظف' },
]
const selectedEmployeeId = ref(Number(route.query.employee) || null)
const activeTab = ref(selectedEmployeeId.value ? 'employee' : 'items')
watch([activeTab, selectedEmployeeId], () => {
  const isEmployeeOpen = activeTab.value === 'employee' && selectedEmployeeId.value
  router.replace({ query: isEmployeeOpen ? { employee: selectedEmployeeId.value } : {} })
})

// --- فلاتر البحث ---
const searchQuery = ref('')
const statusFilter = ref('')
const categoryFilter = ref(null)
const employeeFilter = ref(null)
const sourceFilter = ref('')
const currentPage = ref(1)

const kpiCards = computed(() => {
  const s = summary.value
  if (!s) return []
  return [
    {
      status: '',
      label: 'إجمالي العهد',
      count: s.total_count ?? 0,
      hint: formatCurrency(s.total_estimated_value || 0),
      dotClass: 'bg-slate-400',
    },
    {
      status: 'assigned',
      label: 'بعهدة موظفين',
      count: s.assigned_count ?? 0,
      dotClass: 'bg-primary',
    },
    {
      status: 'available',
      label: 'في المخزن',
      count: s.available_count ?? 0,
      dotClass: 'bg-emerald-500',
    },
    {
      status: 'in_maintenance',
      label: 'تحت الصيانة',
      count: s.in_maintenance_count ?? 0,
      dotClass: 'bg-amber-500',
    },
    {
      status: 'damaged_or_lost',
      label: 'تالفة / مفقودة',
      count: s.damaged_or_lost_count ?? 0,
      dotClass: 'bg-rose-500',
    },
    {
      status: 'returned_to_warehouse',
      label: 'أُعيدت لمخزن البضاعة',
      count: s.returned_to_warehouse_count ?? 0,
      dotClass: 'bg-sky-500',
    },
  ]
})

const toggleStatusFromCard = (status) => {
  statusFilter.value = statusFilter.value === status ? '' : status
}

const loadCustodies = async (page = 1) => {
  currentPage.value = page
  await custodyStore.fetchCustodies({
    page,
    search: searchQuery.value || undefined,
    status: statusFilter.value || undefined,
    category_id: categoryFilter.value || undefined,
    employee_id: employeeFilter.value || undefined,
    source_type: sourceFilter.value || undefined,
  })
}

let debounceTimer = null
watch([searchQuery, statusFilter, categoryFilter, employeeFilter, sourceFilter], () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => loadCustodies(1), 300)
})

const handlePageChange = (page) => loadCustodies(page)

const refreshAll = async () => {
  const requests = [loadCustodies(currentPage.value), custodyStore.fetchSummary()]
  if (activeTab.value === 'employee' && selectedEmployeeId.value) {
    requests.push(custodyStore.fetchEmployeeClearance(selectedEmployeeId.value))
  }
  // الحركة نفسها حُفظت، ففشل التحديث لا يُعرض كفشل لها، وكل طلب يسجل خطأه في الـ store
  await Promise.allSettled(requests)
}

onMounted(async () => {
  await Promise.all([
    loadCustodies(1),
    custodyStore.fetchSummary(),
    custodyStore.fetchActiveCategories(),
    employeeStore.fetchAllEmployees(),
  ])
})

// --- إدارة النوافذ ---
const isCustodyModalOpen = ref(false)
const custodyToEdit = ref(null)

const openCreateModal = () => {
  custodyToEdit.value = null
  isCustodyModalOpen.value = true
}

const openEditModal = (custody) => {
  custodyToEdit.value = custody
  isCustodyModalOpen.value = true
}

const isQuantityModalOpen = ref(false)
const quantityPayload = ref({ custody: null, quantity: null })

const openAddQuantity = (payload) => {
  quantityPayload.value = payload
  isQuantityModalOpen.value = true
}

const isActionModalOpen = ref(false)
const isReceiveModalOpen = ref(false)
const actionPayload = ref({ type: '', custody: null, holding: null })

const openActionModal = ({ type, custody, holding = null }) => {
  actionPayload.value = { type, custody, holding }
  if (type === 'receive') isReceiveModalOpen.value = true
  else isActionModalOpen.value = true
}

const isFromIssueModalOpen = ref(false)
const isDetailsModalOpen = ref(false)
const selectedCustodyId = ref(null)

const openDetailsModal = (custody) => {
  selectedCustodyId.value = custody.id
  isDetailsModalOpen.value = true
}

const handleActionFromDetails = (payload) => {
  isDetailsModalOpen.value = false
  openActionModal(payload)
}

const isCategoriesModalOpen = ref(false)

const isDeleteDialogOpen = ref(false)
const custodyToDelete = ref(null)

const openDeleteDialog = (custody) => {
  custodyToDelete.value = custody
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!custodyToDelete.value) return
  try {
    await custodyStore.deleteCustody(custodyToDelete.value.id)
    toast.success('تم حذف العهدة بنجاح.')
    await custodyStore.fetchSummary()
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر حذف العهدة.')
  } finally {
    isDeleteDialogOpen.value = false
    custodyToDelete.value = null
  }
}
</script>
