<!-- src/modules/hr/views/leaves/LeavesList.vue -->
<template>
  <div class="space-y-3 max-w-7xl mx-auto pb-12 text-right font-sans" dir="rtl">
    <!-- ترويسة الصفحة المدمجة -->
    <div
      class="flex flex-wrap justify-between items-center gap-3 py-1.5 border-b border-surface-border/60"
    >
      <div class="flex items-center gap-2.5">
        <h1 class="text-sm sm:text-base font-black text-text-primary flex items-center gap-2">
          <span class="inline-block w-1.5 h-3.5 bg-primary rounded-full"></span>
          <span>إدارة الإجازات</span>
        </h1>
        <span
          v-if="pagination?.total !== undefined"
          class="px-2 py-0.5 text-[11px] font-mono font-bold rounded-md bg-primary/10 text-primary border border-primary/25"
        >
          {{ pagination.total }}
        </span>
      </div>

      <AppButton v-if="canManage && types.length" size="sm" icon="plus" @click="openForm(null)">
        تقديم طلب إجازة
      </AppButton>
    </div>

    <!-- لا طلب بلا نوع: أول خطوة للشركة الجديدة -->
    <div
      v-if="typesLoaded && !types.length"
      class="rounded-xl border border-surface-border bg-surface-section p-5 text-sm"
    >
      <p class="font-bold text-text-primary">أضف أنواع الإجازات أولاً</p>
      <p class="mt-1 text-text-secondary">مثل: سنوية، ومرضية، وبدون راتب.</p>
      <AppButton
        v-if="canManage"
        size="sm"
        class="mt-3"
        @click="$router.push({ name: 'LeaveSettings', query: { tab: 'types' } })"
      >
        إضافة الأنواع
      </AppButton>
    </div>

    <!-- شريط البحث والفلترة -->
    <LeavesFilter
      v-model:search-query="searchQuery"
      v-model:type-filter="typeFilter"
      v-model:status-filter="statusFilter"
      :types="types"
      @update:search-query="onSearch"
      @update:type-filter="loadPage(1)"
      @update:status-filter="loadPage(1)"
    />

    <!-- جدول طلبات الإجازات -->
    <LeavesTable
      :leaves="leaves"
      :pagination="pagination"
      :loading="loading"
      @page-change="loadPage"
      @review="leaveToReview = $event"
      @end="leaveToEnd = $event"
      @edit="openForm"
      @delete="openDeleteDialog"
    />

    <LeaveRequestModal
      v-if="isFormOpen"
      :request-to-edit="requestToEdit"
      :types="types"
      @close="isFormOpen = false"
      @saved="reload"
    />

    <LeaveReviewDialog
      v-if="leaveToReview"
      :leave="leaveToReview"
      @close="leaveToReview = null"
      @saved="reload"
    />

    <LeaveEndDialog
      v-if="leaveToEnd"
      :leave="leaveToEnd"
      @close="leaveToEnd = null"
      @saved="reload"
    />

    <!-- نافذة تأكيد إلغاء الطلب -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد إلغاء طلب الإجازة"
      :message="`هل أنت متأكد من رغبتك في إلغاء طلب الإجازة الخاص بالموظف (${requestToDelete?.employee_name})؟`"
      @confirmed="confirmDelete"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import { useLeaveStore } from '@/modules/hr/stores/leaveStore'
import leaveService from '@/modules/hr/services/leave.service'
import { errorMessage } from '@/composables/useFormErrors'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import LeavesFilter from './components/LeavesFilter.vue'
import LeavesTable from './components/LeavesTable.vue'
import LeaveRequestModal from './components/LeaveRequestModal.vue'
import LeaveReviewDialog from './components/LeaveReviewDialog.vue'
import LeaveEndDialog from './components/LeaveEndDialog.vue'

const authStore = useAuthStore()
const leaveStore = useLeaveStore()
const toast = useToast()

const { leaves, types, pagination, loading } = storeToRefs(leaveStore)
const canManage = computed(() => authStore.can('hr.leaves.manage'))

// -- الفلاتر والبحث --
const searchQuery = ref('')
const typeFilter = ref('')
const statusFilter = ref('')
let searchTimeout = null

const onSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => loadPage(1), 500)
}

const loadPage = async (page = 1) => {
  try {
    await leaveStore.fetchLeaves({
      page,
      search: searchQuery.value,
      leave_type_id: typeFilter.value,
      status: statusFilter.value,
    })
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل قائمة الإجازات.'))
  }
}

const reload = () => loadPage(pagination.value?.current_page || 1)

const typesLoaded = ref(false)

onMounted(async () => {
  loadPage(1)
  try {
    await leaveStore.fetchTypes()
    typesLoaded.value = true
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل أنواع الإجازات.'))
  }
})

// -- الطلب والقرار --
const isFormOpen = ref(false)
const requestToEdit = ref(null)
const leaveToReview = ref(null)
const leaveToEnd = ref(null)

const openForm = (request) => {
  requestToEdit.value = request
  isFormOpen.value = true
}

// -- إلغاء طلب معلق --
const isDeleteDialogOpen = ref(false)
const requestToDelete = ref(null)

const openDeleteDialog = (request) => {
  requestToDelete.value = request
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  try {
    const { data } = await leaveService.delete(requestToDelete.value.id)
    toast.success(data.message)
    const isLastOnPage = leaves.value.length === 1 && pagination.value.current_page > 1
    await loadPage(pagination.value.current_page - (isLastOnPage ? 1 : 0))
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
