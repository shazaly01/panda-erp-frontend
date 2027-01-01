<!-- src/modules/clinic/views/specialties/SpecialtiesList.vue -->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12" dir="rtl">
    <!-- الترويسة -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">التخصصات الطبية</h1>
        <p class="text-sm text-text-muted mt-1">
          إدارة قائمة التخصصات الطبية المعتمدة في العيادات وترتيب ظهورها للأطباء وتطبيق المرضى.
        </p>
      </div>
      <AppButton
        v-if="clinicAuthStore.can('clinic.specialties.create')"
        @click="openCreateModal"
        icon="plus"
      >
        إضافة تخصص طبي
      </AppButton>
    </div>

    <!-- شريط البحث والفلترة -->
    <SpecialtiesFilter
      v-model:searchQuery="searchQuery"
      v-model:statusFilter="statusFilter"
      @update:searchQuery="onSearch"
      @update:statusFilter="handlePageChange(1)"
    />

    <!-- جدول التخصصات -->
    <SpecialtiesTable
      :specialties="specialties"
      :pagination="pagination"
      :loading="loading"
      :toggling-id="togglingId"
      @page-change="handlePageChange"
      @edit="openEditModal"
      @edit-card="cardSpecialty = $event"
      @delete="openDeleteDialog"
      @toggle-status="handleToggleStatus"
    />

    <!-- نافذة الإضافة والتعديل -->
    <SpecialtyModal
      v-if="isModalOpen"
      v-model="isModalOpen"
      :specialty-to-edit="specialtyToEdit"
      @saved="onSpecialtySaved"
    />

    <SpecialtyCardModal
      v-if="cardSpecialty"
      :specialty="cardSpecialty"
      @close="cardSpecialty = null"
    />

    <!-- حوار تأكيد الحذف -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف التخصص الطبي"
      :message="`هل أنت متأكد من رغبتك في حذف التخصص (${specialtyToDelete?.name})؟ في حال وجود أطباء مرتبطين به يُنصح بتعطيله بدلاً من حذفه.`"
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
import { useSpecialtyStore } from '@/modules/clinic/stores/specialtyStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import SpecialtiesFilter from './components/SpecialtiesFilter.vue'
import SpecialtiesTable from './components/SpecialtiesTable.vue'
import SpecialtyCardModal from './components/SpecialtyCardModal.vue'
import SpecialtyModal from './components/SpecialtyModal.vue'

// -- تهيئة الـ Stores --
const clinicAuthStore = useClinicAuthStore()
const specialtyStore = useSpecialtyStore()
const toast = useToast()

const { specialties, pagination, loading } = storeToRefs(specialtyStore)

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
    is_active: statusFilter.value,
  }

  try {
    await specialtyStore.fetchSpecialties(filters)
  } catch {
    toast.error(specialtyStore.error || 'حدث خطأ أثناء تحميل التخصصات الطبية.')
  }
}

onMounted(() => {
  handlePageChange(1)
})

// -- التبديل السريع لحالة التفعيل (تفعيل / تعطيل) --
const togglingId = ref(null)

const handleToggleStatus = async (specialty) => {
  if (!specialty || togglingId.value !== null) return

  togglingId.value = specialty.id
  const nextStatus = !specialty.is_active
  try {
    await specialtyStore.updateSpecialty(specialty.id, { is_active: nextStatus })
    toast.success(
      nextStatus
        ? `تم تفعيل تخصص (${specialty.name}) بنجاح.`
        : `تم إيقاف تخصص (${specialty.name}) بنجاح.`,
    )
  } catch {
    toast.error(specialtyStore.error || 'فشل تغيير حالة التخصص الطبي.')
  } finally {
    togglingId.value = null
  }
}

// -- إدارة النافذة المنبثقة --
const isModalOpen = ref(false)
const specialtyToEdit = ref(null)
const cardSpecialty = ref(null)

const openCreateModal = () => {
  specialtyToEdit.value = null
  isModalOpen.value = true
}

const openEditModal = (specialty) => {
  specialtyToEdit.value = specialty
  isModalOpen.value = true
}

const onSpecialtySaved = () => {
  handlePageChange(pagination.value?.current_page || 1)
}

// -- إدارة الحذف --
const isDeleteDialogOpen = ref(false)
const specialtyToDelete = ref(null)

const openDeleteDialog = (specialty) => {
  specialtyToDelete.value = specialty
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!specialtyToDelete.value) return

  try {
    await specialtyStore.deleteSpecialty(specialtyToDelete.value.id)
    toast.success('تم حذف التخصص الطبي بنجاح.')

    const targetPage =
      specialties.value.length === 1 && pagination.value?.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value?.current_page || 1

    await handlePageChange(targetPage)
  } catch {
    toast.error(specialtyStore.error || 'فشل حذف التخصص الطبي.')
  } finally {
    isDeleteDialogOpen.value = false
    specialtyToDelete.value = null
  }
}
</script>
