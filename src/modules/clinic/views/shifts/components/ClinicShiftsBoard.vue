<!-- src/modules/clinic/views/shifts/components/ClinicShiftsBoard.vue -->
<template>
  <div class="space-y-4" dir="rtl">
    <!-- حالة التحميل -->
    <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <div
        v-for="n in 6"
        :key="n"
        class="h-60 rounded-2xl bg-surface-section border border-surface-border dashboard-shimmer"
      ></div>
    </div>

    <!-- حالة عدم وجود ورديات -->
    <AppCard v-else-if="shifts.length === 0">
      <div class="py-12 text-center space-y-2">
        <p class="text-base font-bold text-text-secondary">
          لا توجد ورديات مطابقة لمعايير البحث الحالية
        </p>
        <p class="text-xs text-text-muted">
          يمكنك إنشاء وردية جديدة للطبيب عبر زر (إنشاء وردية جديدة) في الأعلى أو تغيير التاريخ.
        </p>
      </div>
    </AppCard>

    <!-- شبكة بطاقات الورديات -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <div
        v-for="shift in shifts"
        :key="shift.id"
        class="rounded-2xl bg-surface-section border border-surface-border border-t-4 shadow-sm overflow-hidden flex flex-col justify-between transition-all"
        :class="getCardTopBorderClass(shift.status)"
      >
        <!-- الجزء العلوي: الحالة + التاريخ + بيانات الطبيب والمركز -->
        <div class="p-4 space-y-3">
          <!-- شريط الحالة والتاريخ -->
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <AppBadge :variant="getStatusBadgeVariant(shift.status)" size="sm" pill>
                {{ shift.status_label || getStatusLabel(shift.status) }}
              </AppBadge>

              <span
                v-if="shift.shift_label"
                class="text-xs font-bold text-text-secondary truncate max-w-[140px]"
              >
                {{ shift.shift_label }}
              </span>
            </div>

            <span
              class="px-2 py-0.5 rounded-md bg-surface-ground border border-surface-border text-xs font-mono font-bold text-text-secondary"
              dir="ltr"
            >
              {{ shift.shift_date }}
            </span>
          </div>

          <!-- الطبيب والتخصص والمركز -->
          <div class="space-y-1">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <DoctorAvatar :doctor="shift.doctor" class="w-10 h-10" />
                <h3 class="text-sm sm:text-base font-extrabold text-text-primary truncate">
                  {{ shift.doctor?.full_name || `طبيب #${shift.doctor_id}` }}
                </h3>
              </div>

              <AppBadge variant="primary" size="xs" pill>
                {{ shift.visits_count ?? 0 }} زيارة
              </AppBadge>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
              <span v-if="shift.doctor?.specialty?.name" class="font-bold text-info">
                {{ shift.doctor.specialty.name }}
              </span>
              <span v-if="shift.doctor?.specialty?.name && shift.medical_center?.name">•</span>
              <span v-if="shift.medical_center?.name" class="font-semibold text-text-secondary">
                {{ shift.medical_center.name }}
              </span>
              <span
                v-if="getRoomNumber(shift)"
                class="px-1.5 py-0.2 rounded bg-primary/10 text-primary font-mono text-[11px] font-bold"
              >
                {{ getRoomNumber(shift) }}
              </span>
            </div>
          </div>

          <!-- الأوقات المجدولة والفعلية -->
          <div
            class="p-2.5 rounded-xl bg-surface-card/80 border border-surface-border/80 grid grid-cols-2 gap-2 text-[11px]"
          >
            <div>
              <span class="text-text-muted block">الوقت المجدول:</span>
              <span class="font-mono font-bold text-text-primary" dir="ltr">
                <template v-if="shift.scheduled_start_time || shift.scheduled_end_time">
                  {{ formatTime(shift.scheduled_start_time) }} -
                  {{ formatTime(shift.scheduled_end_time) }}
                </template>
                <template v-else>مفتوح / غير محدد</template>
              </span>
            </div>

            <div>
              <span class="text-text-muted block">التشغيل الفعلي:</span>
              <span class="font-mono font-bold text-text-primary" dir="ltr">
                <template v-if="shift.actual_start_time">
                  {{ formatDateTimeClock(shift.actual_start_time) }}
                  <template v-if="shift.actual_end_time">
                    → {{ formatDateTimeClock(shift.actual_end_time) }}
                  </template>
                </template>
                <template v-else>لم تبدأ بعد</template>
              </span>
            </div>
          </div>

          <!-- ملاحظات إن وجدت -->
          <p v-if="shift.notes" class="text-[11px] text-text-muted line-clamp-2 pr-1">
            {{ shift.notes }}
          </p>
        </div>

        <!-- الجزء السفلي: أزرار التحكم الصريحة في دورة حياة الوردية -->
        <div
          class="px-4 py-3 bg-surface-header/45 border-t border-surface-border flex flex-wrap items-center justify-between gap-2"
        >
          <div class="flex flex-wrap items-center gap-1.5">
            <!-- فتح / استئناف الوردية -->
            <button
              v-if="canOpenShift(shift)"
              type="button"
              :disabled="busyShiftId === shift.id"
              @click="$emit('open-shift', shift)"
              class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-success text-white hover:bg-success/90 shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <span>{{ shift.status === 'paused' ? '▶ استئناف الوردية' : '▶ فتح الوردية' }}</span>
            </button>

            <!-- إيقاف مؤقت -->
            <button
              v-if="canPauseShift(shift)"
              type="button"
              :disabled="busyShiftId === shift.id"
              @click="$emit('pause-shift', shift)"
              class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-warning/15 text-warning border border-warning/40 hover:bg-warning/25 transition-all cursor-pointer disabled:opacity-50"
            >
              <span>❚❚ إيقاف مؤقت</span>
            </button>

            <!-- إغلاق نهائي -->
            <button
              v-if="canCloseShift(shift)"
              type="button"
              :disabled="busyShiftId === shift.id"
              @click="$emit('close-shift', shift)"
              class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-danger/10 text-danger border border-danger/35 hover:bg-danger/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <span>■ إغلاق</span>
            </button>

            <span v-if="shift.status === 'closed'" class="text-[11px] font-bold text-text-muted">
              وردية مغلقة نهائياً
            </span>
          </div>

          <!-- أدوات الاختصار والتعديل -->
          <div class="flex items-center gap-1.5">
            <!-- اختصار فتح طابور هذه الوردية مباشرة -->
            <button
              v-if="canOpenQueue(shift)"
              type="button"
              :disabled="busyShiftId === shift.id"
              @click="openShiftQueue(shift)"
              class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-primary/10 text-primary border border-primary/35 hover:bg-primary hover:text-white transition-all cursor-pointer disabled:opacity-50"
              title="فتح الطابور الحي لهذه الوردية مباشرة"
            >
              <QueueListIcon class="w-3.5 h-3.5" />
              <span>فتح الطابور</span>
            </button>

            <!-- زر التعديل -->
            <button
              v-if="shift.status !== 'closed' && clinicAuthStore.can('clinic.shifts.update')"
              type="button"
              :disabled="busyShiftId === shift.id"
              @click="$emit('edit', shift)"
              class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              title="تعديل بيانات الوردية"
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
        </div>
      </div>
    </div>

    <AppPagination :meta="pagination" @page-change="$emit('page-change', $event)" />
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { QueueListIcon } from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import DoctorAvatar from '@/modules/clinic/components/DoctorAvatar.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppPagination from '@/components/ui/AppPagination.vue'

defineProps({
  shifts: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  busyShiftId: { type: [Number, String], default: null },
})

defineEmits(['page-change', 'edit', 'open-shift', 'pause-shift', 'close-shift'])

const router = useRouter()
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

const getCardTopBorderClass = (status) => {
  if (status === 'active') return 'border-t-success'
  if (status === 'scheduled') return 'border-t-info'
  if (status === 'paused') return 'border-t-warning'
  return 'border-t-surface-border'
}

const canOpenShift = (shift) =>
  (shift.status === 'scheduled' || shift.status === 'paused') &&
  clinicAuthStore.can('clinic.shifts.open')

const canPauseShift = (shift) =>
  shift.status === 'active' &&
  (clinicAuthStore.can('clinic.shifts.open') || clinicAuthStore.can('clinic.shifts.update'))

const canCloseShift = (shift) =>
  shift.status !== 'closed' && clinicAuthStore.can('clinic.shifts.close')

const canOpenQueue = (shift) =>
  shift.status !== 'closed' && clinicAuthStore.can('clinic.visits.view')

const openShiftQueue = (shift) => {
  if (!shift?.id) return
  if (shift.medical_center_id && clinicAuthStore.hasMultipleCenters) {
    clinicAuthStore.setActiveCenter(shift.medical_center_id)
  }
  router.push({
    name: 'ClinicReceptionQueue',
    query: { shift_id: String(shift.id) },
  })
}

const getRoomNumber = (shift) =>
  shift.doctor?.center_assignment?.room_number ||
  shift.medical_center?.doctor_assignment?.room_number ||
  ''

const formatTime = (timeStr) => {
  if (!timeStr) return '--:--'
  return String(timeStr).slice(0, 5)
}

const formatDateTimeClock = (dateTimeStr) => {
  if (!dateTimeStr) return '--:--'
  const parts = String(dateTimeStr).split(' ')
  if (parts[1]) return parts[1].slice(0, 5)
  return String(dateTimeStr).slice(11, 16) || String(dateTimeStr)
}
</script>
