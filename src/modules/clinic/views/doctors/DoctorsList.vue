<!-- src/modules/clinic/views/doctors/DoctorsList.vue -->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12" dir="rtl">
    <!-- الترويسة -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">إدارة الأطباء</h1>
        <p class="text-sm text-text-muted mt-1">
          إدارة ملفات الأطباء، التخصصات الطبية، مدد الكشف الافتراضية، وربط كل طبيب بالمراكز والغرف.
        </p>
      </div>
      <AppButton
        v-if="clinicAuthStore.can('clinic.doctors.create')"
        @click="openCreateModal"
        icon="plus"
      >
        إضافة ملف طبيب
      </AppButton>
    </div>

    <!-- شريط البحث والفلترة -->
    <DoctorsFilter
      v-model:searchQuery="searchQuery"
      v-model:specialtyFilter="specialtyFilter"
      v-model:centerFilter="centerFilter"
      v-model:statusFilter="statusFilter"
      :specialties="allSpecialties"
      :centers="allCenters"
      @update:searchQuery="onSearch"
      @update:specialtyFilter="handlePageChange(1)"
      @update:centerFilter="handlePageChange(1)"
      @update:statusFilter="handlePageChange(1)"
    />

    <!-- جدول الأطباء -->
    <DoctorsTable
      :doctors="doctors"
      :pagination="pagination"
      :loading="loading"
      :toggling-id="togglingId"
      @page-change="handlePageChange"
      @edit="openEditModal"
      @delete="openDeleteDialog"
      @toggle-status="handleToggleStatus"
    />

    <!-- نافذة إضافة / تعديل ملف الطبيب -->
    <DoctorModal
      v-if="isModalOpen"
      v-model="isModalOpen"
      :doctor-to-edit="doctorToEdit"
      @saved="onDoctorSaved"
    />

    <!-- حوار تأكيد الحذف -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف ملف الطبيب"
      :message="`هل أنت متأكد من رغبتك في حذف ملف الطبيب (${doctorToDelete?.full_name || ''})؟ في حال وجود ورديات أو زيارات سابقة يُنصح بتعطيل الملف بدلاً من حذفه.`"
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
import { useDoctorStore } from '@/modules/clinic/stores/doctorStore'
import { useSpecialtyStore } from '@/modules/clinic/stores/specialtyStore'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import DoctorsFilter from './components/DoctorsFilter.vue'
import DoctorsTable from './components/DoctorsTable.vue'
import DoctorModal from './components/DoctorModal.vue'

// -- تهيئة الـ Stores --
const clinicAuthStore = useClinicAuthStore()
const doctorStore = useDoctorStore()
const specialtyStore = useSpecialtyStore()
const medicalCenterStore = useMedicalCenterStore()
const toast = useToast()

const { doctors, pagination, loading } = storeToRefs(doctorStore)
const { allSpecialties } = storeToRefs(specialtyStore)
const { allCenters } = storeToRefs(medicalCenterStore)

// -- الفلاتر والبحث --
const searchQuery = ref('')
const specialtyFilter = ref(null)
const centerFilter = ref(null)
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
    specialty_id: specialtyFilter.value,
    medical_center_id: centerFilter.value,
    is_active: statusFilter.value,
  }

  try {
    await doctorStore.fetchDoctors(filters)
  } catch {
    toast.error(doctorStore.error || 'حدث خطأ أثناء تحميل قائمة الأطباء.')
  }
}

onMounted(async () => {
  await Promise.allSettled([
    handlePageChange(1),
    specialtyStore.fetchAllSpecialties(),
    medicalCenterStore.fetchAllCenters(),
  ])
})

// -- التبديل السريع لحالة التفعيل --
const togglingId = ref(null)

const handleToggleStatus = async (doctor) => {
  if (!doctor || togglingId.value !== null) return

  togglingId.value = doctor.id
  const nextStatus = !doctor.is_active
  try {
    await doctorStore.updateDoctor(doctor.id, { is_active: nextStatus })
    toast.success(
      nextStatus
        ? `تم تفعيل ملف الطبيب (${doctor.full_name || ''}) بنجاح.`
        : `تم إيقاف ملف الطبيب (${doctor.full_name || ''}) بنجاح.`,
    )
  } catch {
    toast.error(doctorStore.error || 'فشل تغيير حالة ملف الطبيب.')
  } finally {
    togglingId.value = null
  }
}

// -- إدارة النافذة المنبثقة --
const isModalOpen = ref(false)
const doctorToEdit = ref(null)

const openCreateModal = () => {
  doctorToEdit.value = null
  isModalOpen.value = true
}

const openEditModal = (doctor) => {
  doctorToEdit.value = doctor
  isModalOpen.value = true
}

const onDoctorSaved = () => {
  handlePageChange(pagination.value?.current_page || 1)
}

// -- إدارة الحذف --
const isDeleteDialogOpen = ref(false)
const doctorToDelete = ref(null)

const openDeleteDialog = (doctor) => {
  doctorToDelete.value = doctor
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!doctorToDelete.value) return

  try {
    await doctorStore.deleteDoctor(doctorToDelete.value.id)
    toast.success('تم حذف ملف الطبيب بنجاح.')

    const targetPage =
      doctors.value.length === 1 && pagination.value?.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value?.current_page || 1

    await handlePageChange(targetPage)
  } catch {
    toast.error(doctorStore.error || 'فشل حذف ملف الطبيب.')
  } finally {
    isDeleteDialogOpen.value = false
    doctorToDelete.value = null
  }
}
</script>
