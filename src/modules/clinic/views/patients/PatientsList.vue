<!-- src/modules/clinic/views/patients/PatientsList.vue -->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12" dir="rtl">
    <!-- الترويسة -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">دليل ملفات المرضى</h1>
        <p class="text-sm text-text-muted mt-1">
          إدارة الملفات الطبية للمرضى، التنبيهات الصحية والحساسية، واستعراض السجل المرضي والزيارات
          السابقة.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <LinkRequestsPanel
          v-if="clinicAuthStore.can('clinic.patients.update')"
          @resolved="handlePageChange(pagination?.current_page || 1)"
        />
        <AppButton
          v-if="clinicAuthStore.can('clinic.patients.create')"
          @click="openCreateModal"
          icon="plus"
        >
          فتح ملف مريض جديد
        </AppButton>
      </div>
    </div>

    <!-- شريط البحث والفلترة -->
    <PatientsFilter
      v-model:searchQuery="searchQuery"
      v-model:genderFilter="genderFilter"
      v-model:bloodTypeFilter="bloodTypeFilter"
      @update:searchQuery="onSearch"
      @update:genderFilter="handlePageChange(1)"
      @update:bloodTypeFilter="handlePageChange(1)"
    />

    <!-- جدول المرضى -->
    <PatientsTable
      :patients="patients"
      :pagination="pagination"
      :loading="loading"
      @page-change="handlePageChange"
      @edit="openEditModal"
      @delete="openDeleteDialog"
      @view-history="openHistoryModal"
    />

    <!-- نافذة فتح / تعديل ملف المريض -->
    <PatientModal
      v-if="isModalOpen"
      v-model="isModalOpen"
      :patient-to-edit="patientToEdit"
      @saved="onPatientSaved"
    />

    <!-- نافذة السجل المرضي الشامل -->
    <PatientHistoryModal
      v-if="isHistoryModalOpen"
      v-model="isHistoryModalOpen"
      :patient="patientForHistory"
    />

    <!-- حوار تأكيد الحذف -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف ملف المريض"
      :message="`هل أنت متأكد من رغبتك في حذف ملف المريض (${patientToDelete?.full_name || ''}) برقم (${patientToDelete?.file_number || ''})؟ لا يمكن حذف الملف إذا كان مرتبطاً بزيارات نشطة.`"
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
import { usePatientStore } from '@/modules/clinic/stores/patientStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import LinkRequestsPanel from './components/LinkRequestsPanel.vue'
import PatientsFilter from './components/PatientsFilter.vue'
import PatientsTable from './components/PatientsTable.vue'
import PatientModal from './components/PatientModal.vue'
import PatientHistoryModal from './components/PatientHistoryModal.vue'

// -- تهيئة الـ Stores --
const clinicAuthStore = useClinicAuthStore()
const patientStore = usePatientStore()
const toast = useToast()

const { patients, pagination, loading } = storeToRefs(patientStore)

// -- الفلاتر والبحث --
const searchQuery = ref('')
const genderFilter = ref('')
const bloodTypeFilter = ref('')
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
    gender: genderFilter.value,
    blood_type: bloodTypeFilter.value,
  }

  try {
    await patientStore.fetchPatients(filters)
  } catch {
    toast.error(patientStore.error || 'حدث خطأ أثناء تحميل سجل المرضى.')
  }
}

onMounted(() => {
  handlePageChange(1)
})

// -- إدارة نافذة إضافة / تعديل المريض --
const isModalOpen = ref(false)
const patientToEdit = ref(null)

const openCreateModal = () => {
  patientToEdit.value = null
  isModalOpen.value = true
}

const openEditModal = (patient) => {
  patientToEdit.value = patient
  isModalOpen.value = true
}

const onPatientSaved = () => {
  handlePageChange(pagination.value?.current_page || 1)
}

// -- إدارة نافذة السجل المرضي --
const isHistoryModalOpen = ref(false)
const patientForHistory = ref(null)

const openHistoryModal = (patient) => {
  patientForHistory.value = patient
  isHistoryModalOpen.value = true
}

// -- إدارة الحذف --
const isDeleteDialogOpen = ref(false)
const patientToDelete = ref(null)

const openDeleteDialog = (patient) => {
  patientToDelete.value = patient
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!patientToDelete.value) return

  try {
    await patientStore.deletePatient(patientToDelete.value.id)
    toast.success('تم حذف ملف المريض بنجاح.')

    const targetPage =
      patients.value.length === 1 && pagination.value?.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value?.current_page || 1

    await handlePageChange(targetPage)
  } catch {
    toast.error(patientStore.error || 'فشل حذف ملف المريض.')
  } finally {
    isDeleteDialogOpen.value = false
    patientToDelete.value = null
  }
}
</script>
