<!-- src/modules/hr/views/loans/LoansList.vue -->
<template>
  <div class="space-y-3 max-w-7xl mx-auto pb-12 text-right font-sans" dir="rtl">
    <!-- ترويسة الصفحة المدمجة -->
    <div
      class="flex flex-wrap justify-between items-center gap-3 py-1.5 border-b border-surface-border/60"
    >
      <div class="flex items-center gap-2.5">
        <h1 class="text-sm sm:text-base font-black text-text-primary flex items-center gap-2">
          <span class="inline-block w-1.5 h-3.5 bg-primary rounded-full"></span>
          <span>إدارة السلف</span>
        </h1>
        <span
          v-if="pagination?.total !== undefined"
          class="px-2 py-0.5 text-[11px] font-mono font-bold rounded-md bg-primary/10 text-primary border border-primary/25"
        >
          {{ pagination.total }}
        </span>
      </div>

      <AppButton v-if="canCreateLoan" size="sm" @click="openCreateModal" icon="plus">
        طلب سلفة جديدة
      </AppButton>
    </div>

    <!-- شريط البحث والفلترة -->
    <LoansFilter
      v-model:searchQuery="searchQuery"
      v-model:statusFilter="statusFilter"
      @update:searchQuery="onSearch"
      @update:statusFilter="handlePageChange(1)"
    />

    <!-- جدول بيانات السلف -->
    <LoansTable
      :loans="loans"
      :pagination="pagination"
      :loading="loading"
      @page-change="handlePageChange"
      @edit="openEditModal"
      @delete="openDeleteDialog"
      @approve="openApproveDialog"
      @reject="openRejectDialog"
      @disburse="openDisburseModal"
      @view-installments="openInstallmentsModal"
    />

    <!-- نافذة تقديم / تعديل طلب سلفة -->
    <LoanModal
      v-if="isModalOpen"
      v-model="isModalOpen"
      :loan-to-edit="loanToEdit"
      @saved="onLoanSaved"
    />

    <!-- نافذة صرف السلفة للموظف محاسبياً -->
    <LoanDisburseModal
      v-if="isDisburseModalOpen"
      v-model="isDisburseModalOpen"
      :loan="loanToDisburse"
      @disbursed="onLoanSaved"
    />

    <!-- نافذة عرض جدول الأقساط -->
    <LoanInstallmentsModal
      v-if="isInstallmentsModalOpen"
      v-model="isInstallmentsModalOpen"
      :loan="loanForInstallments"
    />

    <!-- نافذة تأكيد اعتماد السلفة وتوليد الأقساط -->
    <AppConfirmDialog
      v-model="isApproveDialogOpen"
      title="تأكيد اعتماد السلفة وتوليد الأقساط"
      :message="`هل تريد اعتماد سلفة الموظف (${loanToApprove?.employee_name}) بمبلغ (${loanToApprove?.amount}) على (${loanToApprove?.installments_count}) قسط؟ سيتم توليد جدول الأقساط آلياً.`"
      confirm-text="اعتماد السلفة"
      confirm-variant="primary"
      @confirmed="confirmApprove"
    />

    <!-- نافذة تأكيد رفض السلفة -->
    <AppConfirmDialog
      v-model="isRejectDialogOpen"
      title="تأكيد رفض طلب السلفة"
      :message="`هل أنت متأكد من رفض طلب سلفة الموظف (${loanToReject?.employee_name})؟`"
      confirm-text="رفض الطلب"
      confirm-variant="danger"
      @confirmed="confirmReject"
    />

    <!-- نافذة تأكيد إلغاء الطلب -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد إلغاء طلب السلفة"
      :message="`هل أنت متأكد من رغبتك في إلغاء طلب السلفة الخاص بالموظف (${loanToDelete?.employee_name}) بقيمة (${loanToDelete?.amount})؟`"
      confirm-text="إلغاء الطلب"
      confirm-variant="danger"
      @confirmed="confirmDelete"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import { useLoanStore } from '@/modules/hr/stores/loanStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import LoansFilter from './components/LoansFilter.vue'
import LoansTable from './components/LoansTable.vue'
import LoanModal from './components/LoanModal.vue'
import LoanDisburseModal from './components/LoanDisburseModal.vue'
import LoanInstallmentsModal from './components/LoanInstallmentsModal.vue'

const authStore = useAuthStore()
const loanStore = useLoanStore()
const toast = useToast()

const { loans, pagination, loading } = storeToRefs(loanStore)

const canCreateLoan = computed(
  () =>
    authStore.can('hr.loans.request') ||
    authStore.can('hr.loans.manage') ||
    authStore.can('loan.create'),
)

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

// -- جلب البيانات وإدارة التصفح --
const handlePageChange = async (page = 1) => {
  const filters = {
    page,
    search: searchQuery.value,
    status: statusFilter.value,
  }

  try {
    await loanStore.fetchLoans(filters)
  } catch {
    toast.error('حدث خطأ أثناء جلب قائمة السلف.')
  }
}

onMounted(() => {
  handlePageChange(1)
})

// -- إدارة النافذة المنبثقة (إضافة / تعديل) --
const isModalOpen = ref(false)
const loanToEdit = ref(null)

const openCreateModal = () => {
  loanToEdit.value = null
  isModalOpen.value = true
}

const openEditModal = (loan) => {
  if (loan.status !== 'pending') {
    return toast.warning('لا يمكن تعديل سلفة تمت معالجتها.')
  }
  loanToEdit.value = loan
  isModalOpen.value = true
}

const onLoanSaved = () => {
  handlePageChange(pagination.value?.current_page || 1)
}

// -- اعتماد السلفة --
const isApproveDialogOpen = ref(false)
const loanToApprove = ref(null)

const openApproveDialog = (loan) => {
  loanToApprove.value = loan
  isApproveDialogOpen.value = true
}

const confirmApprove = async () => {
  if (!loanToApprove.value) return
  try {
    await loanStore.approveLoan(loanToApprove.value.id)
    toast.success('تم اعتماد السلفة وتوليد جدول الأقساط بنجاح.')
  } catch {
    toast.error(loanStore.error || 'فشل اعتماد السلفة.')
  } finally {
    isApproveDialogOpen.value = false
    loanToApprove.value = null
  }
}

// -- رفض السلفة --
const isRejectDialogOpen = ref(false)
const loanToReject = ref(null)

const openRejectDialog = (loan) => {
  loanToReject.value = loan
  isRejectDialogOpen.value = true
}

const confirmReject = async () => {
  if (!loanToReject.value) return
  try {
    await loanStore.rejectLoan(loanToReject.value.id)
    toast.success('تم رفض طلب السلفة.')
  } catch {
    toast.error(loanStore.error || 'فشل رفض السلفة.')
  } finally {
    isRejectDialogOpen.value = false
    loanToReject.value = null
  }
}

// -- صرف السلفة للموظف محاسبياً --
const isDisburseModalOpen = ref(false)
const loanToDisburse = ref(null)

const openDisburseModal = (loan) => {
  loanToDisburse.value = loan
  isDisburseModalOpen.value = true
}

// -- عرض جدول الأقساط --
const isInstallmentsModalOpen = ref(false)
const loanForInstallments = ref(null)

const openInstallmentsModal = (loan) => {
  loanForInstallments.value = loan
  isInstallmentsModalOpen.value = true
}

// -- إدارة الحذف (إلغاء الطلب) --
const isDeleteDialogOpen = ref(false)
const loanToDelete = ref(null)

const openDeleteDialog = (loan) => {
  if (loan.status !== 'pending') {
    return toast.warning('لا يمكن حذف سلفة تمت معالجتها.')
  }
  loanToDelete.value = loan
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!loanToDelete.value) return

  try {
    await loanStore.deleteLoan(loanToDelete.value.id)
    toast.success('تم إلغاء طلب السلفة بنجاح.')

    const targetPage =
      loans.value.length === 1 && pagination.value?.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value.current_page

    await handlePageChange(targetPage)
  } catch {
    toast.error(loanStore.error || 'فشل عملية الإلغاء.')
  } finally {
    isDeleteDialogOpen.value = false
    loanToDelete.value = null
  }
}
</script>
