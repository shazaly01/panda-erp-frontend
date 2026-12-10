<!-- src/modules/clinic/views/shifts/ClinicShiftsList.vue -->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12" dir="rtl">
    <!-- الترويسة -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">إدارة الورديات اليومية</h1>
        <p class="text-sm text-text-muted mt-1">
          إنشاء ورديات الأطباء اليومية، وفتحها لاستقبال المرضى في الطابور، أو إيقافها مؤقتاً
          وإغلاقها نهاية الدوام.
        </p>
      </div>
      <AppButton
        v-if="clinicAuthStore.can('clinic.shifts.create')"
        @click="openCreateModal"
        icon="plus"
      >
        إنشاء وردية جديدة
      </AppButton>
    </div>

    <!-- شريط الفلاتر والتاريخ السريع -->
    <ClinicShiftsFilter
      v-model:shiftDate="shiftDate"
      v-model:centerFilter="centerFilter"
      v-model:doctorFilter="doctorFilter"
      v-model:statusFilter="statusFilter"
      v-model:viewMode="viewMode"
      :centers="allCenters"
      :doctors="filteredDoctorsForFilterBar"
      @update:shiftDate="handlePageChange(1)"
      @update:centerFilter="onCenterFilterChange"
      @update:doctorFilter="handlePageChange(1)"
      @update:statusFilter="handlePageChange(1)"
    />

    <!-- عرض بطاقات التشغيل -->
    <ClinicShiftsBoard
      v-if="viewMode === 'cards'"
      :shifts="shifts"
      :pagination="pagination"
      :loading="loading"
      :busy-shift-id="busyShiftId"
      @page-change="handlePageChange"
      @edit="openEditModal"
      @open-shift="handleOpenShift"
      @pause-shift="handlePauseShift"
      @close-shift="openCloseDialog"
    />

    <!-- عرض القائمة الجدولية -->
    <ClinicShiftsTable
      v-else
      :shifts="shifts"
      :pagination="pagination"
      :loading="loading"
      :busy-shift-id="busyShiftId"
      @page-change="handlePageChange"
      @edit="openEditModal"
      @open-shift="handleOpenShift"
      @pause-shift="handlePauseShift"
      @close-shift="openCloseDialog"
    />

    <!-- نافذة إنشاء / تعديل الوردية -->
    <ShiftModal
      v-if="isModalOpen"
      v-model="isModalOpen"
      :shift-to-edit="shiftToEdit"
      :preset-center-id="centerFilter"
      :preset-doctor-id="doctorFilter"
      :preset-date="shiftDate"
      @saved="onShiftSaved"
    />

    <!-- حوار تأكيد إغلاق الوردية نهائياً -->
    <AppConfirmDialog
      v-model="isCloseDialogOpen"
      title="تأكيد إغلاق الوردية نهائياً"
      :message="`هل أنت متأكد من إغلاق وردية الطبيب (${shiftToClose?.doctor?.full_name || ''}) بتاريخ (${shiftToClose?.shift_date || ''})؟ لن يُسمح بإضافة حجوزات جديدة عليها بعد الإغلاق، ويشترط عدم وجود مريض داخل غرفة الكشف حالياً.`"
      confirm-text="إغلاق الوردية نهائياً"
      confirm-variant="danger"
      @confirmed="confirmCloseShift"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { useClinicShiftStore } from '@/modules/clinic/stores/clinicShiftStore'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'
import { useDoctorStore } from '@/modules/clinic/stores/doctorStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import ClinicShiftsFilter from './components/ClinicShiftsFilter.vue'
import ClinicShiftsBoard from './components/ClinicShiftsBoard.vue'
import ClinicShiftsTable from './components/ClinicShiftsTable.vue'
import ShiftModal from './components/ShiftModal.vue'

// -- تهيئة الـ Stores --
const clinicAuthStore = useClinicAuthStore()
const shiftStore = useClinicShiftStore()
const medicalCenterStore = useMedicalCenterStore()
const doctorStore = useDoctorStore()
const toast = useToast()

const { shifts, pagination, loading } = storeToRefs(shiftStore)
const { allCenters } = storeToRefs(medicalCenterStore)
const { allDoctors } = storeToRefs(doctorStore)

const getTodayDateString = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// -- الفلاتر وطريقة العرض --
const viewMode = ref('cards')
const shiftDate = ref(getTodayDateString())
const centerFilter = ref(null)
const doctorFilter = ref(null)
const statusFilter = ref('')

const filteredDoctorsForFilterBar = computed(() => {
  if (!centerFilter.value) return allDoctors.value || []
  return doctorStore.getDoctorsByCenter(centerFilter.value)
})

const handlePageChange = async (page = 1) => {
  const filters = {
    page,
    shift_date: shiftDate.value,
    medical_center_id: centerFilter.value,
    doctor_id: doctorFilter.value,
    status: statusFilter.value,
  }

  try {
    await shiftStore.fetchShifts(filters)
  } catch {
    toast.error(shiftStore.error || 'حدث خطأ أثناء تحميل ورديات العيادات.')
  }
}

const onCenterFilterChange = () => {
  if (centerFilter.value && doctorFilter.value) {
    const stillValid = filteredDoctorsForFilterBar.value.some(
      (d) => Number(d.id) === Number(doctorFilter.value),
    )
    if (!stillValid) {
      doctorFilter.value = null
    }
  }
  handlePageChange(1)
}

onMounted(async () => {
  await Promise.allSettled([
    handlePageChange(1),
    medicalCenterStore.fetchAllCenters(),
    doctorStore.fetchAllDoctors(),
  ])
})

// -- إجراءات دورة حياة الوردية (فتح / إيقاف مؤقت / إغلاق) --
const busyShiftId = ref(null)

const handleOpenShift = async (shift) => {
  if (!shift || busyShiftId.value !== null) return

  busyShiftId.value = shift.id
  try {
    await shiftStore.openShift(shift.id)
    toast.success(
      shift.status === 'paused'
        ? `تم استئناف وردية الطبيب (${shift.doctor?.full_name || ''}) بنجاح.`
        : `تم فتح وردية الطبيب (${shift.doctor?.full_name || ''}) واستقبال الطابور.`,
    )
  } catch {
    toast.error(shiftStore.error || 'فشل فتح وردية العيادة.')
  } finally {
    busyShiftId.value = null
  }
}

const handlePauseShift = async (shift) => {
  if (!shift || busyShiftId.value !== null) return

  busyShiftId.value = shift.id
  try {
    await shiftStore.pauseShift(shift.id)
    toast.success(`تم إيقاف وردية الطبيب (${shift.doctor?.full_name || ''}) مؤقتاً.`)
  } catch {
    toast.error(shiftStore.error || 'فشل إيقاف الوردية مؤقتاً.')
  } finally {
    busyShiftId.value = null
  }
}

// -- حوار تأكيد إغلاق الوردية --
const isCloseDialogOpen = ref(false)
const shiftToClose = ref(null)

const openCloseDialog = (shift) => {
  shiftToClose.value = shift
  isCloseDialogOpen.value = true
}

const confirmCloseShift = async () => {
  if (!shiftToClose.value) return

  const targetShift = shiftToClose.value
  busyShiftId.value = targetShift.id
  try {
    await shiftStore.closeShift(targetShift.id)
    toast.success(`تم إغلاق وردية الطبيب (${targetShift.doctor?.full_name || ''}) نهائياً.`)
  } catch {
    toast.error(shiftStore.error || 'تعذر إغلاق الوردية.')
  } finally {
    busyShiftId.value = null
    isCloseDialogOpen.value = false
    shiftToClose.value = null
  }
}

// -- إدارة نافذة الإنشاء والتعديل --
const isModalOpen = ref(false)
const shiftToEdit = ref(null)

const openCreateModal = () => {
  shiftToEdit.value = null
  isModalOpen.value = true
}

const openEditModal = (shift) => {
  shiftToEdit.value = shift
  isModalOpen.value = true
}

const onShiftSaved = () => {
  handlePageChange(pagination.value?.current_page || 1)
}
</script>
