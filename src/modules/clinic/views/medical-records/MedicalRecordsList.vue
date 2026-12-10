<!-- src/modules/clinic/views/medical-records/MedicalRecordsList.vue -->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12" dir="rtl">
    <!-- الترويسة -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">الأرشيف الطبي والمرفقات</h1>
        <p class="text-sm text-text-muted mt-1">
          أرشفة نتائج التحاليل المخبرية والأشعة والتقارير الطبية، ومعاينة واعتماد المرفقات المرسلة
          من المرضى.
        </p>
      </div>
      <AppButton
        v-if="clinicAuthStore.can('clinic.medical_records.create')"
        @click="openUploadModal"
        icon="plus"
      >
        رفع مستند طبي
      </AppButton>
    </div>

    <!-- شريط الفلاتر السريعة -->
    <MedicalRecordsFilter
      v-model:searchQuery="searchQuery"
      v-model:categoryFilter="categoryFilter"
      v-model:statusFilter="statusFilter"
      v-model:centerFilter="centerFilter"
      v-model:doctorFilter="doctorFilter"
      :centers="allCenters"
      :doctors="allDoctors"
      @update:searchQuery="onSearch"
      @update:categoryFilter="handlePageChange(1)"
      @update:statusFilter="handlePageChange(1)"
      @update:centerFilter="handlePageChange(1)"
      @update:doctorFilter="handlePageChange(1)"
      @reset-filters="resetFilters"
    />

    <!-- جدول الأرشيف الطبي -->
    <MedicalRecordsTable
      :records="records"
      :pagination="pagination"
      :loading="loading"
      :downloading-id="downloadingId"
      @page-change="handlePageChange"
      @preview="openPreviewModal"
      @download="handleDownloadRecord"
      @delete="openDeleteDialog"
    />

    <!-- نافذة رفع وأرشفة مستند طبي -->
    <MedicalRecordUploadModal
      v-if="isUploadModalOpen"
      v-model="isUploadModalOpen"
      :preset-center-id="centerFilter"
      :preset-doctor-id="doctorFilter"
      @saved="onRecordSaved"
    />

    <!-- نافذة المعاينة المباشرة واعتماد المستند -->
    <MedicalRecordPreviewModal
      v-if="isPreviewModalOpen"
      v-model="isPreviewModalOpen"
      :record="recordToPreview"
      @verified="onRecordVerified"
    />

    <!-- حوار تأكيد الحذف -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف المستند الطبي"
      :message="`هل أنت متأكد من رغبتك في حذف المستند الطبي (${recordToDelete?.title || ''})؟ لا يمكن التراجع عن هذا الإجراء.`"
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
import { useMedicalRecordStore } from '@/modules/clinic/stores/medicalRecordStore'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'
import { useDoctorStore } from '@/modules/clinic/stores/doctorStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import MedicalRecordsFilter from './components/MedicalRecordsFilter.vue'
import MedicalRecordsTable from './components/MedicalRecordsTable.vue'
import MedicalRecordUploadModal from './components/MedicalRecordUploadModal.vue'
import MedicalRecordPreviewModal from './components/MedicalRecordPreviewModal.vue'

// -- تهيئة الـ Stores --
const clinicAuthStore = useClinicAuthStore()
const medicalRecordStore = useMedicalRecordStore()
const medicalCenterStore = useMedicalCenterStore()
const doctorStore = useDoctorStore()
const toast = useToast()

const { records, pagination, loading } = storeToRefs(medicalRecordStore)
const { allCenters } = storeToRefs(medicalCenterStore)
const { allDoctors } = storeToRefs(doctorStore)

// -- الفلاتر والبحث --
const searchQuery = ref('')
const categoryFilter = ref('')
const statusFilter = ref('')
const centerFilter = ref(null)
const doctorFilter = ref(null)
let searchTimeout = null

const onSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    handlePageChange(1)
  }, 500)
}

const resetFilters = () => {
  searchQuery.value = ''
  categoryFilter.value = ''
  statusFilter.value = ''
  centerFilter.value = null
  doctorFilter.value = null
  handlePageChange(1)
}

// -- جلب البيانات وإدارة التصفح --
const handlePageChange = async (page = 1) => {
  const filters = {
    page,
    search: searchQuery.value,
    category: categoryFilter.value,
    verification_status: statusFilter.value,
    medical_center_id: centerFilter.value,
    doctor_id: doctorFilter.value,
  }

  try {
    await medicalRecordStore.fetchRecords(filters)
  } catch {
    toast.error(medicalRecordStore.error || 'حدث خطأ أثناء تحميل الأرشيف الطبي.')
  }
}

onMounted(async () => {
  await Promise.allSettled([
    handlePageChange(1),
    medicalCenterStore.fetchAllCenters(),
    doctorStore.fetchAllDoctors(),
  ])
})

// -- إدارة نافذة رفع المستند --
const isUploadModalOpen = ref(false)

const openUploadModal = () => {
  isUploadModalOpen.value = true
}

const onRecordSaved = () => {
  handlePageChange(1)
}

// -- إدارة نافذة المعاينة والاعتماد --
const isPreviewModalOpen = ref(false)
const recordToPreview = ref(null)

const openPreviewModal = (record) => {
  recordToPreview.value = record
  isPreviewModalOpen.value = true
}

const onRecordVerified = () => {
  handlePageChange(pagination.value?.current_page || 1)
}

// -- تحميل الملف مباشرة --
const downloadingId = ref(null)

const handleDownloadRecord = async (record) => {
  if (!record?.id || downloadingId.value !== null) return

  downloadingId.value = record.id
  try {
    const fallbackName = record.title || `medical-record-${record.id}`
    await medicalRecordStore.downloadRecord(record.id, fallbackName)
  } catch {
    toast.error(medicalRecordStore.error || 'تعذر تحميل المستند الطبي.')
  } finally {
    downloadingId.value = null
  }
}

// -- إدارة الحذف --
const isDeleteDialogOpen = ref(false)
const recordToDelete = ref(null)

const openDeleteDialog = (record) => {
  recordToDelete.value = record
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!recordToDelete.value) return

  try {
    await medicalRecordStore.deleteRecord(recordToDelete.value.id)
    toast.success('تم حذف المستند الطبي بنجاح.')

    const targetPage =
      records.value.length === 1 && pagination.value?.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value?.current_page || 1

    await handlePageChange(targetPage)
  } catch {
    toast.error(medicalRecordStore.error || 'فشل حذف المستند الطبي.')
  } finally {
    isDeleteDialogOpen.value = false
    recordToDelete.value = null
  }
}
</script>
