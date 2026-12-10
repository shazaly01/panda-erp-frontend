<!-- src/modules/clinic/views/schedules/DoctorSchedulesList.vue -->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12" dir="rtl">
    <!-- الترويسة -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">جداول دوام الأطباء الأسبوعية</h1>
        <p class="text-sm text-text-muted mt-1">
          تحديد أيام وأوقات تواجد الأطباء في كل مركز صحي لتنظيم الحجوزات وفتح الورديات اليومية.
        </p>
      </div>
      <AppButton
        v-if="clinicAuthStore.can('clinic.schedules.create')"
        @click="openCreateModal()"
        icon="plus"
      >
        إضافة موعد دوام
      </AppButton>
    </div>

    <!-- شريط الفلاتر وتبديل طريقة العرض -->
    <DoctorSchedulesFilter
      v-model:centerFilter="centerFilter"
      v-model:doctorFilter="doctorFilter"
      v-model:dayFilter="dayFilter"
      v-model:statusFilter="statusFilter"
      v-model:viewMode="viewMode"
      :centers="allCenters"
      :doctors="filteredDoctorsForFilterBar"
      @update:centerFilter="onCenterFilterChange"
      @update:doctorFilter="refreshData(1)"
      @update:dayFilter="refreshData(1)"
      @update:statusFilter="refreshData(1)"
      @update:viewMode="onViewModeChange"
      @reset-filters="resetFilters"
    />

    <!-- العرض الأول: الجدول الأسبوعي الشبكي -->
    <DoctorSchedulesWeeklyBoard
      v-if="viewMode === 'weekly'"
      :schedules-by-day="schedulesByDay"
      :selected-day-filter="dayFilter"
      :loading="loading"
      :toggling-id="togglingId"
      @add-for-day="openCreateModal"
      @edit="openEditModal"
      @delete="openDeleteDialog"
      @toggle-status="handleToggleStatus"
    />

    <!-- العرض الثاني: القائمة الجدولية -->
    <DoctorSchedulesTable
      v-else
      :schedules="schedules"
      :pagination="pagination"
      :loading="loading"
      :toggling-id="togglingId"
      @page-change="refreshData"
      @edit="openEditModal"
      @delete="openDeleteDialog"
      @toggle-status="handleToggleStatus"
    />

    <!-- نافذة إضافة / تعديل موعد الدوام -->
    <ScheduleModal
      v-if="isModalOpen"
      v-model="isModalOpen"
      :schedule-to-edit="scheduleToEdit"
      :preset-center-id="presetCenterId"
      :preset-doctor-id="presetDoctorId"
      :preset-day-of-week="presetDayOfWeek"
      @saved="onScheduleSaved"
    />

    <!-- حوار تأكيد الحذف -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف موعد الدوام"
      :message="`هل أنت متأكد من رغبتك في حذف موعد دوام الطبيب (${scheduleToDelete?.doctor?.full_name || ''}) ليوم (${scheduleToDelete?.day_name || ''})؟`"
      confirm-text="حذف نهائي"
      confirm-variant="danger"
      @confirmed="confirmDelete"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { useDoctorScheduleStore } from '@/modules/clinic/stores/doctorScheduleStore'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'
import { useDoctorStore } from '@/modules/clinic/stores/doctorStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import DoctorSchedulesFilter from './components/DoctorSchedulesFilter.vue'
import DoctorSchedulesWeeklyBoard from './components/DoctorSchedulesWeeklyBoard.vue'
import DoctorSchedulesTable from './components/DoctorSchedulesTable.vue'
import ScheduleModal from './components/ScheduleModal.vue'

// -- تهيئة الـ Stores --
const clinicAuthStore = useClinicAuthStore()
const scheduleStore = useDoctorScheduleStore()
const medicalCenterStore = useMedicalCenterStore()
const doctorStore = useDoctorStore()
const toast = useToast()

const { schedules, schedulesByDay, pagination, loading } = storeToRefs(scheduleStore)
const { allCenters } = storeToRefs(medicalCenterStore)
const { allDoctors } = storeToRefs(doctorStore)

// -- حالة العرض والفلاتر --
const viewMode = ref('weekly')
const centerFilter = ref(null)
const doctorFilter = ref(null)
const dayFilter = ref('')
const statusFilter = ref('')

// تصفية قائمة الأطباء في شريط الفلتر عند اختيار مركز صحي محدد
const filteredDoctorsForFilterBar = computed(() => {
  if (!centerFilter.value) return allDoctors.value || []
  return doctorStore.getDoctorsByCenter(centerFilter.value)
})

const buildQueryParams = (page = 1) => ({
  page,
  medical_center_id: centerFilter.value,
  doctor_id: doctorFilter.value,
  day_of_week: dayFilter.value,
  is_active: statusFilter.value,
})

const refreshData = async (page = 1) => {
  const params = buildQueryParams(page)
  try {
    if (viewMode.value === 'weekly') {
      await scheduleStore.fetchAllSchedules(params)
    } else {
      await scheduleStore.fetchSchedules(params)
    }
  } catch {
    toast.error(scheduleStore.error || 'حدث خطأ أثناء تحميل جداول دوام الأطباء.')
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
  refreshData(1)
}

const onViewModeChange = () => {
  refreshData(1)
}

const resetFilters = () => {
  centerFilter.value = null
  doctorFilter.value = null
  dayFilter.value = ''
  statusFilter.value = ''
  refreshData(1)
}

onMounted(async () => {
  await Promise.allSettled([
    refreshData(1),
    medicalCenterStore.fetchAllCenters(),
    doctorStore.fetchAllDoctors(),
  ])
})

// -- التبديل السريع لحالة التفعيل --
const togglingId = ref(null)

const handleToggleStatus = async (schedule) => {
  if (!schedule || togglingId.value !== null) return

  togglingId.value = schedule.id
  const nextStatus = !schedule.is_active
  try {
    await scheduleStore.updateSchedule(schedule.id, { is_active: nextStatus })
    toast.success(nextStatus ? 'تم تفعيل موعد الدوام بنجاح.' : 'تم إيقاف موعد الدوام بنجاح.')
  } catch {
    toast.error(scheduleStore.error || 'فشل تغيير حالة موعد الدوام.')
  } finally {
    togglingId.value = null
  }
}

// -- إدارة النافذة المنبثقة --
const isModalOpen = ref(false)
const scheduleToEdit = ref(null)
const presetCenterId = ref(null)
const presetDoctorId = ref(null)
const presetDayOfWeek = ref(null)

const openCreateModal = (dayOfWeek = null) => {
  scheduleToEdit.value = null
  presetCenterId.value = centerFilter.value || null
  presetDoctorId.value = doctorFilter.value || null
  presetDayOfWeek.value =
    dayOfWeek !== null && dayOfWeek !== undefined
      ? Number(dayOfWeek)
      : dayFilter.value !== ''
        ? Number(dayFilter.value)
        : 6
  isModalOpen.value = true
}

const openEditModal = (schedule) => {
  scheduleToEdit.value = schedule
  presetCenterId.value = null
  presetDoctorId.value = null
  presetDayOfWeek.value = null
  isModalOpen.value = true
}

const onScheduleSaved = () => {
  refreshData(pagination.value?.current_page || 1)
}

// -- إدارة الحذف --
const isDeleteDialogOpen = ref(false)
const scheduleToDelete = ref(null)

const openDeleteDialog = (schedule) => {
  scheduleToDelete.value = schedule
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!scheduleToDelete.value) return

  try {
    await scheduleStore.deleteSchedule(scheduleToDelete.value.id)
    toast.success('تم حذف موعد الدوام بنجاح.')

    const targetPage =
      schedules.value.length === 1 && pagination.value?.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value?.current_page || 1

    await refreshData(targetPage)
  } catch {
    toast.error(scheduleStore.error || 'فشل حذف موعد الدوام.')
  } finally {
    isDeleteDialogOpen.value = false
    scheduleToDelete.value = null
  }
}
</script>
