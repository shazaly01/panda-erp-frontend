<!-- src/modules/clinic/views/centers/MedicalCentersList.vue -->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12" dir="rtl">
    <!-- الترويسة -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">المراكز الصحية والعيادات</h1>
        <p class="text-sm text-text-muted mt-1">
          إدارة فروع المراكز الصحية والعيادات وإسناد طاقم العمل (الاستقبال والإدارة) لكل مركز.
        </p>
      </div>
      <AppButton
        v-if="clinicAuthStore.can('clinic.centers.create')"
        @click="openCreateModal"
        icon="plus"
      >
        إضافة مركز صحي
      </AppButton>
    </div>

    <!-- شريط البحث والفلترة -->
    <MedicalCentersFilter
      v-model:searchQuery="searchQuery"
      v-model:typeFilter="typeFilter"
      v-model:statusFilter="statusFilter"
      @update:searchQuery="onSearch"
      @update:typeFilter="handlePageChange(1)"
      @update:statusFilter="handlePageChange(1)"
    />

    <!-- جدول المراكز الصحية -->
    <MedicalCentersTable
      :centers="centers"
      :pagination="pagination"
      :loading="loading"
      :toggling-id="togglingId"
      @page-change="handlePageChange"
      @edit="openEditModal"
      @delete="openDeleteDialog"
      @toggle-status="handleToggleStatus"
      @manage-staff="openStaffModal"
    />

    <!-- نافذة إضافة / تعديل المركز الصحي -->
    <MedicalCenterModal
      v-if="isModalOpen"
      v-model="isModalOpen"
      :center-to-edit="centerToEdit"
      @saved="onCenterSaved"
    />

    <!-- نافذة إدارة طاقم المركز الصحي -->
    <CenterStaffModal
      v-if="isStaffModalOpen"
      v-model="isStaffModalOpen"
      :center="centerForStaff"
      @saved="onStaffSaved"
    />

    <!-- حوار تأكيد الحذف -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف المركز الصحي"
      :message="`هل أنت متأكد من رغبتك في حذف المركز الصحي (${centerToDelete?.name})؟ في حال وجود ورديات أو حجوزات مرتبطة به يُنصح بتعطيله بدلاً من حذفه.`"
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
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import MedicalCentersFilter from './components/MedicalCentersFilter.vue'
import MedicalCentersTable from './components/MedicalCentersTable.vue'
import MedicalCenterModal from './components/MedicalCenterModal.vue'
import CenterStaffModal from './components/CenterStaffModal.vue'

// -- تهيئة الـ Stores --
const clinicAuthStore = useClinicAuthStore()
const medicalCenterStore = useMedicalCenterStore()
const toast = useToast()

const { centers, pagination, loading } = storeToRefs(medicalCenterStore)

// -- الفلاتر والبحث --
const searchQuery = ref('')
const typeFilter = ref('')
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
    type: typeFilter.value,
    is_active: statusFilter.value,
  }

  try {
    await medicalCenterStore.fetchCenters(filters)
  } catch {
    toast.error(medicalCenterStore.error || 'حدث خطأ أثناء تحميل المراكز الصحية.')
  }
}

onMounted(() => {
  handlePageChange(1)
})

// -- التبديل السريع لحالة التفعيل --
const togglingId = ref(null)

const handleToggleStatus = async (center) => {
  if (!center || togglingId.value !== null) return

  togglingId.value = center.id
  const nextStatus = !center.is_active
  try {
    await medicalCenterStore.updateCenter(center.id, { is_active: nextStatus })
    toast.success(
      nextStatus
        ? `تم تفعيل المركز الصحي (${center.name}) بنجاح.`
        : `تم إيقاف المركز الصحي (${center.name}) بنجاح.`,
    )
  } catch {
    toast.error(medicalCenterStore.error || 'فشل تغيير حالة المركز الصحي.')
  } finally {
    togglingId.value = null
  }
}

// -- إدارة نافذة إضافة / تعديل المركز --
const isModalOpen = ref(false)
const centerToEdit = ref(null)

const openCreateModal = () => {
  centerToEdit.value = null
  isModalOpen.value = true
}

const openEditModal = (center) => {
  centerToEdit.value = center
  isModalOpen.value = true
}

const onCenterSaved = () => {
  handlePageChange(pagination.value?.current_page || 1)
}

// -- إدارة نافذة طاقم المركز الصحي --
const isStaffModalOpen = ref(false)
const centerForStaff = ref(null)

const openStaffModal = (center) => {
  centerForStaff.value = center
  isStaffModalOpen.value = true
}

const onStaffSaved = () => {
  handlePageChange(pagination.value?.current_page || 1)
}

// -- إدارة الحذف --
const isDeleteDialogOpen = ref(false)
const centerToDelete = ref(null)

const openDeleteDialog = (center) => {
  centerToDelete.value = center
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!centerToDelete.value) return

  try {
    await medicalCenterStore.deleteCenter(centerToDelete.value.id)
    toast.success('تم حذف المركز الصحي بنجاح.')

    const targetPage =
      centers.value.length === 1 && pagination.value?.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value?.current_page || 1

    await handlePageChange(targetPage)
  } catch {
    toast.error(medicalCenterStore.error || 'فشل حذف المركز الصحي.')
  } finally {
    isDeleteDialogOpen.value = false
    centerToDelete.value = null
  }
}
</script>
