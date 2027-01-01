<!-- src/modules/clinic/views/consultation/components/ConsultationTopBar.vue -->
<template>
  <div class="dashboard-luminous-hero p-4 sm:p-5 space-y-3.5" dir="rtl">
    <!-- الصف الأول: هوية العيادة + أدوات الوردية + زر استدعاء التالي البارز -->
    <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
      <!-- هوية العيادة والطبيب -->
      <div class="flex items-start sm:items-center gap-3 min-w-0">
        <DoctorAvatar
          v-if="selectedShift?.doctor"
          :doctor="selectedShift.doctor"
          class="w-12 h-12"
        />
        <div
          v-else
          class="dashboard-icon-gem w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
          style="--accent-rgb: 16, 185, 129"
        >
          <ClipboardDocumentCheckIcon class="w-6 h-6" />
        </div>

        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-lg sm:text-xl font-extrabold text-text-primary tracking-tight">
              عيادة الطبيب وغرفة الكشف
            </h1>

            <AppBadge
              v-if="selectedShift"
              :variant="getStatusBadgeVariant(selectedShift.status)"
              size="sm"
              pill
              dot
            >
              {{ selectedShift.status_label || getStatusLabel(selectedShift.status) }}
            </AppBadge>

            <span
              v-if="roomNumber"
              class="px-2 py-0.5 rounded-md bg-surface-section border border-surface-border text-xs font-mono font-bold text-primary"
            >
              غرفة {{ roomNumber }}
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-text-muted mt-0.5">
            <span v-if="selectedShift?.doctor?.full_name" class="font-bold text-text-secondary">
              {{ withDoctorTitle(selectedShift.doctor.full_name) }}
            </span>
            <span v-if="selectedShift?.doctor?.specialty?.name" class="font-bold text-info">
              • {{ selectedShift.doctor.specialty.name }}
            </span>
            <span v-if="selectedShift?.medical_center?.name">
              • {{ selectedShift.medical_center.name }}
            </span>
            <span
              v-else-if="clinicAuthStore.activeCenter?.name && !clinicAuthStore.hasMultipleCenters"
            >
              {{ clinicAuthStore.activeCenter.name }}
            </span>
            <span v-if="selectedShift?.shift_label"> • {{ selectedShift.shift_label }} </span>
          </div>
        </div>
      </div>

      <!-- أدوات التحكم وزر الاستدعاء الرئيسي -->
      <div class="flex flex-wrap items-center gap-2">
        <!-- مبدّل المركز الصحي (عند تعدد المراكز فقط) -->
        <div v-if="clinicAuthStore.hasMultipleCenters" class="w-48 sm:w-52">
          <AppDropdown
            id="consultation-center-switcher"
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

        <!-- أزرار التحكم الصريحة بالوردية المختارة -->
        <template v-if="selectedShift">
          <button
            v-if="canOpenShift(selectedShift)"
            type="button"
            :disabled="busyShiftId === selectedShift.id"
            @click="$emit('open-shift', selectedShift)"
            class="h-[42px] px-3 rounded-lg text-xs font-extrabold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
          >
            <PlayIcon class="w-4 h-4" />
            <span>{{ selectedShift.status === 'paused' ? 'استئناف الوردية' : 'بدء الوردية' }}</span>
          </button>

          <button
            v-if="canPauseShift(selectedShift)"
            type="button"
            :disabled="busyShiftId === selectedShift.id"
            @click="$emit('pause-shift', selectedShift)"
            class="h-[42px] px-3 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            title="إيقاف استدعاء المرضى مؤقتاً أثناء الاستراحة"
          >
            <PauseIcon class="w-4 h-4" />
            <span class="hidden sm:inline">استراحة / إيقاف مؤقت</span>
          </button>

          <button
            v-if="canCloseShift(selectedShift)"
            type="button"
            :disabled="busyShiftId === selectedShift.id"
            @click="$emit('close-shift', selectedShift)"
            class="h-[42px] px-3 rounded-lg text-xs font-bold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            title="إغلاق الوردية نهاية الدوام"
          >
            <StopCircleIcon class="w-4 h-4" />
            <span class="hidden md:inline">إغلاق الوردية</span>
          </button>
        </template>

        <!-- مؤشر البث الحي + تحديث يدوي -->
        <button
          type="button"
          @click="$emit('toggle-auto-refresh')"
          class="h-[42px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer select-none"
          :class="
            autoRefreshEnabled
              ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/20'
              : 'bg-surface-section text-text-muted border-surface-border hover:text-text-primary'
          "
          :title="
            autoRefreshEnabled
              ? 'التحديث الصامت يعمل كل 15 ثانية (انقر للإيقاف)'
              : 'التحديث التلقائي متوقف (انقر للتفعيل)'
          "
        >
          <span
            class="w-2 h-2 rounded-full shrink-0"
            :class="autoRefreshEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'"
          ></span>
          <span class="hidden sm:inline">{{ autoRefreshEnabled ? 'بث حي' : 'يدوي' }}</span>
          <span
            v-if="lastUpdatedLabel"
            class="text-[10px] font-mono opacity-80 hidden md:inline"
            dir="ltr"
          >
            {{ lastUpdatedLabel }}
          </span>
        </button>

        <button
          type="button"
          :disabled="loading || queueLoading"
          @click="$emit('refresh')"
          class="h-[42px] w-[42px] rounded-lg border border-surface-border bg-surface-section text-text-primary hover:border-primary/70 hover:text-primary inline-flex items-center justify-center transition-all cursor-pointer disabled:opacity-50"
          title="تحديث الطابور الآن"
        >
          <ArrowPathIcon class="w-4 h-4" :class="{ 'animate-spin': loading || queueLoading }" />
        </button>

        <!-- الزر الرئيسي البارز: استدعاء المريض التالي -->
        <button
          v-if="selectedShift && canCallNext"
          type="button"
          :disabled="!canTriggerCallNext"
          @click="$emit('call-next', nextWaitingVisit)"
          class="h-[42px] px-4 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          :class="
            canTriggerCallNext
              ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/25 hover:-translate-y-0.5'
              : 'bg-surface-section text-text-muted border border-surface-border'
          "
          :title="callNextTooltip"
        >
          <ArrowRightOnRectangleIcon class="w-4 h-4 shrink-0" />
          <template v-if="callingNext">
            <span>جاري الاستدعاء...</span>
          </template>
          <template v-else-if="isRoomOccupied">
            <span>مريض داخل الغرفة</span>
          </template>
          <template v-else-if="selectedShift.status === 'paused'">
            <span>الوردية متوقفة</span>
          </template>
          <template v-else-if="nextWaitingVisit">
            <span>استدعاء التالي</span>
            <span
              class="px-1.5 py-0.5 rounded-md bg-white/20 text-white font-mono text-xs font-black"
              dir="ltr"
            >
              {{ nextWaitingVisit.queue_number }}
            </span>
          </template>
          <template v-else>
            <span>لا يوجد منتظرون</span>
          </template>
        </button>
      </div>
    </div>

    <!-- الصف الثاني: شريط تبديل الورديات (يظهر فقط عند تعدد الورديات المتاحة لعدم إزعاج الطبيب بوردية واحدة) -->
    <div
      v-if="shifts.length > 1"
      class="pt-3 border-t border-surface-border/70 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
    >
      <span class="text-[11px] font-bold text-text-muted shrink-0 pl-1">
        {{ clinicAuthStore.isDoctor ? 'وردياتي اليوم:' : 'اختر العيادة:' }}
      </span>

      <button
        v-for="shift in shifts"
        :key="shift.id"
        type="button"
        :aria-pressed="isSelected(shift)"
        @click="$emit('select-shift', shift)"
        class="px-3 py-1.5 rounded-xl border text-xs font-bold shrink-0 inline-flex items-center gap-2 transition-all cursor-pointer select-none"
        :class="
          isSelected(shift)
            ? 'bg-surface-section border-primary text-text-primary ring-2 ring-primary/20 shadow-xs'
            : 'bg-surface-section/75 border-surface-border text-text-secondary hover:border-primary/60 hover:text-text-primary'
        "
      >
        <span class="w-2 h-2 rounded-full shrink-0" :class="getStatusDotClass(shift.status)"></span>
        <DoctorAvatar :doctor="shift.doctor" class="w-7 h-7" />
        <span>{{ shift.doctor?.full_name || `طبيب #${shift.doctor_id}` }}</span>
        <span v-if="shift.shift_label" class="text-[11px] text-text-muted font-semibold">
          ({{ shift.shift_label }})
        </span>
      </button>
    </div>

    <!-- تنبيه هادئ في حال عدم وجود ورديات مفتوحة -->
    <div
      v-else-if="!loading && shifts.length === 0"
      class="p-3.5 rounded-xl bg-surface-section/90 border border-surface-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
    >
      <div class="flex items-center gap-2.5">
        <ClockIcon class="w-5 h-5 text-warning shrink-0" />
        <div>
          <p class="text-xs sm:text-sm font-extrabold text-text-primary">
            {{
              clinicAuthStore.isDoctor
                ? 'لا توجد وردية مفتوحة أو مجدولة لك اليوم حالياً'
                : 'لا توجد ورديات مفتوحة حالياً لهذا اليوم في هذا المركز'
            }}
          </p>
          <p class="text-[11px] text-text-muted mt-0.5">
            يمكن لموظف الاستقبال أو الإدارة فتح وردية اليوم لتبدأ قائمة المرضى بالظهور هنا تلقائياً.
          </p>
        </div>
      </div>

      <AppButton
        v-if="clinicAuthStore.can('clinic.shifts.view')"
        size="sm"
        @click="$emit('go-to-shifts')"
      >
        فتح إدارة الورديات
      </AppButton>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  ClipboardDocumentCheckIcon,
  ArrowPathIcon,
  PlayIcon,
  PauseIcon,
  StopCircleIcon,
  ClockIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import DoctorAvatar from '@/modules/clinic/components/DoctorAvatar.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import { withDoctorTitle } from '@/modules/clinic/doctorName'

const props = defineProps({
  shifts: { type: Array, default: () => [] },
  selectedShiftId: { type: [Number, String, null], default: null },
  selectedShift: { type: Object, default: null },
  nextWaitingVisit: { type: Object, default: null },
  isRoomOccupied: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  queueLoading: { type: Boolean, default: false },
  callingNext: { type: Boolean, default: false },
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
  'close-shift',
  'call-next',
  'go-to-shifts',
])

const clinicAuthStore = useClinicAuthStore()

const canCallNext = computed(() => clinicAuthStore.can('clinic.visits.call_next'))

const canTriggerCallNext = computed(() => {
  if (!props.selectedShift || !props.nextWaitingVisit) return false
  if (props.isRoomOccupied || props.callingNext) return false
  if (props.selectedShift.status === 'paused' || props.selectedShift.status === 'closed') {
    return false
  }
  return true
})

const callNextTooltip = computed(() => {
  if (props.isRoomOccupied) return 'أنهِ زيارة المريض الحالي أو حوّله للمعمل أولاً'
  if (props.selectedShift?.status === 'paused') return 'الوردية متوقفة مؤقتاً — استأنفها أولاً'
  if (props.selectedShift?.status === 'closed') return 'الوردية مغلقة'
  if (!props.nextWaitingVisit) return 'لا يوجد مرضى في طابور الانتظار حالياً'
  return `استدعاء المريض ${props.nextWaitingVisit.patient?.full_name || ''} (${props.nextWaitingVisit.queue_number})`
})

const roomNumber = computed(
  () =>
    props.selectedShift?.doctor?.center_assignment?.room_number ||
    props.selectedShift?.medical_center?.doctor_assignment?.room_number ||
    '',
)

const isSelected = (shift) =>
  props.selectedShiftId !== null && Number(shift.id) === Number(props.selectedShiftId)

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

const canCloseShift = (shift) =>
  shift.status !== 'closed' && clinicAuthStore.can('clinic.shifts.close')
</script>
