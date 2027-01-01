<!-- src/modules/clinic/views/reception/components/ReceptionShiftBar.vue -->
<template>
  <div class="dashboard-luminous-hero p-4 sm:p-5 space-y-4" dir="rtl">
    <!-- الصف الأول: العنوان + مبدّل المركز الصحي + أدوات التحديث والورديات -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div class="flex items-start sm:items-center gap-3">
        <div
          class="dashboard-icon-gem w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
        >
          <QueueListIcon class="w-6 h-6" />
        </div>

        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-lg sm:text-xl font-extrabold text-text-primary tracking-tight">
              الاستقبال والطابور الحي
            </h1>

            <AppBadge
              v-if="clinicAuthStore.activeCenter && !clinicAuthStore.hasMultipleCenters"
              variant="primary"
              size="sm"
              pill
            >
              {{ clinicAuthStore.activeCenter.name }}
            </AppBadge>
          </div>

          <p class="text-xs text-text-muted mt-0.5">
            اختر الوردية المفتوحة لإصدار أرقام الدور، تأكيد حضور حجوزات التطبيق، ومتابعة نتائج
            المعمل لحظياً.
          </p>
        </div>
      </div>

      <!-- أدوات التحكم اليمنى/اليسرى -->
      <div class="flex flex-wrap items-center gap-2">
        <!-- مبدّل المركز الصحي (يظهر عند تعدد المراكز المصرح بها فقط) -->
        <div v-if="clinicAuthStore.hasMultipleCenters" class="w-52 sm:w-56">
          <AppDropdown
            id="reception-center-switcher"
            :model-value="clinicAuthStore.activeCenterId"
            @update:model-value="$emit('change-center', $event)"
            :options="clinicAuthStore.accessibleCenters"
            option-label="name"
            option-value="id"
            placeholder="اختر المركز الصحي..."
            :show-clear="false"
            :filter="clinicAuthStore.accessibleCenters.length > 5"
          />
        </div>

        <!-- تبديل التحديث التلقائي الصامت -->
        <button
          type="button"
          @click="$emit('toggle-auto-refresh')"
          class="h-[42px] px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer select-none"
          :class="
            autoRefreshEnabled
              ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/20'
              : 'bg-surface-section text-text-muted border-surface-border hover:text-text-primary'
          "
          :title="
            autoRefreshEnabled
              ? 'التحديث الصامت يعمل تلقائياً كل 15 ثانية (انقر للإيقاف)'
              : 'التحديث التلقائي متوقف (انقر للتفعيل)'
          "
        >
          <span
            class="w-2 h-2 rounded-full shrink-0"
            :class="autoRefreshEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'"
          ></span>
          <span>{{ autoRefreshEnabled ? 'بث حي (15ث)' : 'تحديث يدوي' }}</span>
          <span
            v-if="lastUpdatedLabel"
            class="text-[11px] font-mono opacity-80 hidden sm:inline"
            dir="ltr"
          >
            {{ lastUpdatedLabel }}
          </span>
        </button>

        <!-- زر التحديث الفوري -->
        <button
          type="button"
          :disabled="loading || queueLoading"
          @click="$emit('refresh')"
          class="h-[42px] px-3 rounded-lg border border-surface-border bg-surface-section text-text-primary hover:border-primary/70 hover:text-primary text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
          title="تحديث الورديات والطابور الآن"
        >
          <ArrowPathIcon class="w-4 h-4" :class="{ 'animate-spin': loading || queueLoading }" />
          <span class="hidden sm:inline">تحديث</span>
        </button>

        <!-- اختصار إدارة الورديات -->
        <button
          v-if="clinicAuthStore.can('clinic.shifts.view')"
          type="button"
          @click="$emit('go-to-shifts')"
          class="h-[42px] px-3 rounded-lg border border-surface-border bg-surface-section text-text-secondary hover:border-primary/70 hover:text-primary text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer"
          title="الانتقال إلى إدارة الورديات اليومية"
        >
          <CalendarDaysIcon class="w-4 h-4" />
          <span class="hidden md:inline">إدارة الورديات</span>
        </button>
      </div>
    </div>

    <!-- الصف الثاني: شريط بطاقات الورديات المفتوحة لليوم -->
    <div v-if="loading && shifts.length === 0" class="flex items-center gap-3 overflow-x-auto pb-1">
      <div
        v-for="n in 3"
        :key="n"
        class="h-20 w-64 shrink-0 rounded-xl bg-surface-section/80 border border-surface-border dashboard-shimmer"
      ></div>
    </div>

    <!-- حالة عدم وجود ورديات مفتوحة -->
    <div
      v-else-if="shifts.length === 0"
      class="p-4 rounded-xl bg-surface-section/90 border border-surface-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
    >
      <div class="flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-xl bg-warning/15 text-warning flex items-center justify-center shrink-0"
        >
          <ClockIcon class="w-5 h-5" />
        </div>
        <div>
          <p class="text-sm font-extrabold text-text-primary">
            لا توجد ورديات مفتوحة أو مجدولة حالياً لهذا اليوم
          </p>
          <p class="text-xs text-text-muted mt-0.5">
            افتح وردية لطبيب من شاشة إدارة الورديات اليومية لبدء استقبال المرضى وإصدار أرقام
            الطابور.
          </p>
        </div>
      </div>

      <AppButton
        v-if="clinicAuthStore.can('clinic.shifts.view')"
        size="sm"
        @click="$emit('go-to-shifts')"
      >
        فتح شاشة الورديات
      </AppButton>
    </div>

    <!-- قائمة بطاقات الورديات المفتوحة -->
    <div v-else class="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1">
      <button
        v-for="shift in shifts"
        :key="shift.id"
        type="button"
        :aria-pressed="isSelected(shift)"
        @click="$emit('select-shift', shift)"
        class="min-w-[235px] max-w-[285px] shrink-0 text-right p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 select-none"
        :class="
          isSelected(shift)
            ? 'bg-surface-section border-primary ring-2 ring-primary/25 shadow-md'
            : 'bg-surface-section/85 border-surface-border hover:border-primary/60'
        "
      >
        <div class="flex items-start justify-between gap-2">
          <DoctorAvatar :doctor="shift.doctor" class="w-10 h-10" />
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <span
                class="w-2.5 h-2.5 rounded-full shrink-0"
                :class="getStatusDotClass(shift.status)"
              ></span>
              <span class="text-sm font-extrabold text-text-primary truncate">
                {{ shift.doctor?.full_name || `طبيب #${shift.doctor_id}` }}
              </span>
            </div>
            <p class="text-[11px] font-semibold text-text-muted truncate mt-0.5 pr-4">
              {{ shift.doctor?.specialty?.name || 'عيادة عامة' }}
              <template v-if="getRoomNumber(shift)"> • غرفة {{ getRoomNumber(shift) }}</template>
            </p>
          </div>

          <span
            class="px-2 py-0.5 rounded-full text-[11px] font-mono font-extrabold shrink-0"
            :class="
              isSelected(shift)
                ? 'bg-primary text-white'
                : 'bg-surface-ground text-text-secondary border border-surface-border'
            "
          >
            {{ getShiftVisitsCount(shift) }}
          </span>
        </div>

        <div class="flex items-center justify-between gap-2 text-[11px]">
          <span class="font-bold text-text-secondary truncate">
            {{ shift.shift_label || 'وردية اليوم' }}
            <template v-if="shift.scheduled_start_time">
              <span class="font-mono text-text-muted" dir="ltr">
                ({{ formatTime(shift.scheduled_start_time) }})
              </span>
            </template>
          </span>

          <AppBadge :variant="getStatusBadgeVariant(shift.status)" size="xs" pill>
            {{ shift.status_label || getStatusLabel(shift.status) }}
          </AppBadge>
        </div>
      </button>
    </div>

    <!-- الصف الثالث: شريط التحكم السريع بالوردية المختارة + عدادات الطابور اللحظية -->
    <div
      v-if="selectedShift"
      class="pt-3 border-t border-surface-border/70 flex flex-col xl:flex-row xl:items-center justify-between gap-3"
    >
      <!-- حالة الوردية المختارة وأزرار التحكم السياقية -->
      <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center gap-2 pl-2 border-l border-surface-border/70">
          <span class="text-xs font-bold text-text-muted">الوردية النشطة:</span>
          <DoctorAvatar :doctor="selectedShift.doctor" class="w-8 h-8" />
          <span class="text-xs sm:text-sm font-extrabold text-text-primary">
            {{ selectedShift.doctor?.full_name || `طبيب #${selectedShift.doctor_id}` }}
          </span>
          <span
            v-if="selectedShift.shift_date"
            class="text-[11px] font-mono font-bold text-text-muted bg-surface-section px-2 py-0.5 rounded border border-surface-border"
            dir="ltr"
          >
            {{ selectedShift.shift_date }}
          </span>
        </div>

        <!-- فتح أو استئناف الوردية -->
        <button
          v-if="canOpenShift(selectedShift)"
          type="button"
          :disabled="busyShiftId === selectedShift.id"
          @click="$emit('open-shift', selectedShift)"
          class="px-3 py-1.5 rounded-lg text-xs font-bold bg-success text-white hover:bg-success/90 shadow-xs inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
        >
          <PlayIcon class="w-3.5 h-3.5" />
          <span>{{ selectedShift.status === 'paused' ? 'استئناف الوردية' : 'بدء الوردية' }}</span>
        </button>

        <!-- إيقاف مؤقت للوردية -->
        <button
          v-if="canPauseShift(selectedShift)"
          type="button"
          :disabled="busyShiftId === selectedShift.id"
          @click="$emit('pause-shift', selectedShift)"
          class="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
        >
          <PauseIcon class="w-3.5 h-3.5" />
          <span>إيقاف مؤقت</span>
        </button>

        <span
          v-if="selectedShift.status === 'paused'"
          class="text-[11px] font-bold text-amber-700 dark:text-amber-300"
        >
          الاستقبال مستمر • استدعاء الغرفة متوقف مؤقتاً
        </span>
      </div>

      <!-- عدادات الحالة الفورية -->
      <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <div
          class="px-2.5 py-1 rounded-lg bg-amber-500/12 border border-amber-500/30 flex items-center gap-1.5 text-xs"
        >
          <span class="w-2 h-2 rounded-full bg-amber-500"></span>
          <span class="font-semibold text-text-secondary">منتظرون:</span>
          <span class="font-mono font-extrabold text-amber-700 dark:text-amber-300">
            {{ activeWaitingTotal }}
          </span>
        </div>

        <div
          v-if="counters.ready_for_review > 0"
          class="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/35 flex items-center gap-1.5 text-xs"
        >
          <span class="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
          <span class="font-semibold text-purple-700 dark:text-purple-300">أولوية مراجعة:</span>
          <span class="font-mono font-extrabold text-purple-700 dark:text-purple-300">
            {{ counters.ready_for_review }}
          </span>
        </div>

        <div
          class="px-2.5 py-1 rounded-lg bg-emerald-500/12 border border-emerald-500/30 flex items-center gap-1.5 text-xs"
        >
          <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span class="font-semibold text-text-secondary">داخل الكشف:</span>
          <span class="font-mono font-extrabold text-emerald-700 dark:text-emerald-300">
            {{ counters.in_consultation }}
          </span>
        </div>

        <div
          class="px-2.5 py-1 rounded-lg bg-sky-500/12 border border-sky-500/30 flex items-center gap-1.5 text-xs"
        >
          <span class="w-2 h-2 rounded-full bg-sky-500"></span>
          <span class="font-semibold text-text-secondary">في المعمل:</span>
          <span class="font-mono font-extrabold text-sky-700 dark:text-sky-300">
            {{ counters.pending_lab }}
          </span>
        </div>

        <div
          class="px-2.5 py-1 rounded-lg bg-surface-section border border-surface-border flex items-center gap-1.5 text-xs"
        >
          <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span class="font-semibold text-text-secondary">مكتمل:</span>
          <span class="font-mono font-extrabold text-text-primary">
            {{ counters.completed }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  QueueListIcon,
  ArrowPathIcon,
  CalendarDaysIcon,
  ClockIcon,
  PlayIcon,
  PauseIcon,
} from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import DoctorAvatar from '@/modules/clinic/components/DoctorAvatar.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'

const props = defineProps({
  shifts: { type: Array, default: () => [] },
  selectedShiftId: { type: [Number, String, null], default: null },
  selectedShift: { type: Object, default: null },
  counters: {
    type: Object,
    default: () => ({
      waiting: 0,
      ready_for_review: 0,
      in_consultation: 0,
      pending_lab: 0,
      completed: 0,
      pre_booked: 0,
      skipped_late: 0,
      cancelled: 0,
    }),
  },
  liveShiftVisitsCount: { type: Number, default: null },
  loading: { type: Boolean, default: false },
  queueLoading: { type: Boolean, default: false },
  busyShiftId: { type: [Number, String, null], default: null },
  lastUpdatedLabel: { type: String, default: '' },
  autoRefreshEnabled: { type: Boolean, default: true },
})

defineEmits([
  'select-shift',
  'change-center',
  'refresh',
  'toggle-auto-refresh',
  'open-shift',
  'pause-shift',
  'go-to-shifts',
])

const clinicAuthStore = useClinicAuthStore()

const activeWaitingTotal = computed(
  () => Number(props.counters?.waiting || 0) + Number(props.counters?.ready_for_review || 0),
)

const isSelected = (shift) =>
  props.selectedShiftId !== null && Number(shift.id) === Number(props.selectedShiftId)

const getShiftVisitsCount = (shift) => {
  if (isSelected(shift) && props.liveShiftVisitsCount !== null) {
    return props.liveShiftVisitsCount
  }
  return shift.visits_count ?? 0
}

const getRoomNumber = (shift) =>
  shift.doctor?.center_assignment?.room_number ||
  shift.medical_center?.doctor_assignment?.room_number ||
  ''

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
  return 'neutral'
}

const getStatusDotClass = (status) => {
  if (status === 'active') return 'bg-emerald-500 animate-pulse'
  if (status === 'scheduled') return 'bg-sky-500'
  if (status === 'paused') return 'bg-amber-500'
  return 'bg-slate-400'
}

const canOpenShift = (shift) =>
  (shift.status === 'scheduled' || shift.status === 'paused') &&
  clinicAuthStore.can('clinic.shifts.open')

const canPauseShift = (shift) =>
  shift.status === 'active' &&
  (clinicAuthStore.can('clinic.shifts.open') || clinicAuthStore.can('clinic.shifts.update'))

const formatTime = (timeStr) => {
  if (!timeStr) return ''
  return String(timeStr).slice(0, 5)
}
</script>
