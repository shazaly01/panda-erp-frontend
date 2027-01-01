<!-- src/modules/clinic/views/shifts/components/ClinicShiftsTable.vue -->
<template>
  <AppCard>
    <AppTable :headers="tableHeaders" :items="shifts" :is-loading="loading">
      <!-- 1. التاريخ والفترة -->
      <template #cell-shift_date="{ item }">
        <div class="flex flex-col gap-1 py-1 text-right" dir="rtl">
          <span class="font-mono text-xs font-extrabold text-text-primary" dir="ltr">
            {{ item.shift_date }}
          </span>
          <span v-if="item.shift_label" class="text-[11px] font-semibold text-text-muted">
            {{ item.shift_label }}
          </span>
        </div>
      </template>

      <!-- 2. الطبيب والمركز -->
      <template #cell-doctor_center="{ item }">
        <div class="flex items-center gap-2.5 text-right" dir="rtl">
          <DoctorAvatar :doctor="item.doctor" class="w-9 h-9" />
          <div class="flex flex-col gap-0.5 min-w-0">
            <span class="font-bold text-xs sm:text-sm text-text-primary">
              {{ item.doctor?.full_name || `طبيب #${item.doctor_id}` }}
            </span>
            <span class="text-[11px] text-text-muted">
              {{ item.medical_center?.name || `مركز #${item.medical_center_id}` }}
              <template v-if="item.doctor?.specialty?.name">
                — <strong class="text-info">{{ item.doctor.specialty.name }}</strong>
              </template>
            </span>
          </div>
        </div>
      </template>

      <!-- 3. التوقيت المجدول -->
      <template #cell-scheduled_time="{ item }">
        <div class="flex justify-center">
          <span
            v-if="item.scheduled_start_time || item.scheduled_end_time"
            class="px-2 py-0.5 rounded bg-surface-ground border border-surface-border text-xs font-mono font-bold text-text-secondary"
            dir="ltr"
          >
            {{ formatTime(item.scheduled_start_time) }} - {{ formatTime(item.scheduled_end_time) }}
          </span>
          <span v-else class="text-xs text-text-muted">مفتوح</span>
        </div>
      </template>

      <!-- 4. عدد الزيارات -->
      <template #cell-visits_count="{ item }">
        <div class="flex justify-center">
          <AppBadge variant="primary" size="xs" pill> {{ item.visits_count ?? 0 }} زيارة </AppBadge>
        </div>
      </template>

      <!-- 5. حالة الوردية -->
      <template #cell-status="{ item }">
        <div class="flex justify-center">
          <AppBadge :variant="getStatusBadgeVariant(item.status)" size="xs" pill>
            {{ item.status_label || getStatusLabel(item.status) }}
          </AppBadge>
        </div>
      </template>

      <!-- 6. الإجراءات والتحكم بالوردية -->
      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end gap-1.5" @click.stop>
          <button
            v-if="canOpenShift(item)"
            type="button"
            :disabled="busyShiftId === item.id"
            @click="$emit('open-shift', item)"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-success text-white hover:bg-success/90 transition-colors cursor-pointer disabled:opacity-50"
          >
            {{ item.status === 'paused' ? 'استئناف' : 'فتح' }}
          </button>

          <button
            v-if="canPauseShift(item)"
            type="button"
            :disabled="busyShiftId === item.id"
            @click="$emit('pause-shift', item)"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-warning/15 text-warning border border-warning/40 hover:bg-warning/25 transition-colors cursor-pointer disabled:opacity-50"
          >
            إيقاف مؤقت
          </button>

          <button
            v-if="canCloseShift(item)"
            type="button"
            :disabled="busyShiftId === item.id"
            @click="$emit('close-shift', item)"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-danger/10 text-danger border border-danger/35 hover:bg-danger/20 transition-colors cursor-pointer disabled:opacity-50"
          >
            إغلاق
          </button>

          <button
            v-if="item.status !== 'closed' && clinicAuthStore.can('clinic.shifts.update')"
            @click="$emit('edit', item)"
            class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
            title="تعديل بيانات الوردية"
            type="button"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>
        </div>
      </template>
    </AppTable>

    <AppPagination :meta="pagination" @page-change="$emit('page-change', $event)" />
  </AppCard>
</template>

<script setup>
import { computed } from 'vue'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import DoctorAvatar from '@/modules/clinic/components/DoctorAvatar.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

defineProps({
  shifts: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  busyShiftId: { type: [Number, String], default: null },
})

defineEmits(['page-change', 'edit', 'open-shift', 'pause-shift', 'close-shift'])

const clinicAuthStore = useClinicAuthStore()

const statusLabels = {
  scheduled: 'مجدولة',
  active: 'نشطة',
  paused: 'متوقفة مؤقتاً',
  closed: 'مغلقة',
}

const getStatusLabel = (status) => statusLabels[status] || status

const getStatusBadgeVariant = (status) => {
  if (status === 'active') return 'success'
  if (status === 'scheduled') return 'info'
  if (status === 'paused') return 'warning'
  return 'secondary'
}

const canOpenShift = (shift) =>
  (shift.status === 'scheduled' || shift.status === 'paused') &&
  clinicAuthStore.can('clinic.shifts.open')

const canPauseShift = (shift) =>
  shift.status === 'active' &&
  (clinicAuthStore.can('clinic.shifts.open') || clinicAuthStore.can('clinic.shifts.update'))

const canCloseShift = (shift) =>
  shift.status !== 'closed' && clinicAuthStore.can('clinic.shifts.close')

const formatTime = (timeStr) => {
  if (!timeStr) return '--:--'
  return String(timeStr).slice(0, 5)
}

const tableHeaders = computed(() => [
  { key: 'shift_date', label: 'التاريخ والفترة', class: 'w-[145px]' },
  { key: 'doctor_center', label: 'الطبيب والمركز الصحي', class: 'min-w-[210px]' },
  { key: 'scheduled_time', label: 'الوقت المجدول', class: 'w-[140px] text-center' },
  { key: 'visits_count', label: 'الزيارات', class: 'w-[105px] text-center' },
  { key: 'status', label: 'الحالة', class: 'w-[130px] text-center' },
  { key: 'actions', label: 'إجراءات التشغيل', class: 'text-left min-w-[210px]' },
])
</script>
