<!-- src/modules/clinic/views/reception/components/QueueVisitCard.vue -->
<template>
  <div
    class="rounded-xl bg-surface-card border border-surface-border border-r-4 p-3.5 transition-all"
    :class="[
      cardAccentClass,
      isBusy ? 'opacity-65 pointer-events-none' : 'hover:border-primary/50',
    ]"
    dir="rtl"
  >
    <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
      <!-- الجزء الأيمن: رقم الدور + أزرار الترتيب + بيانات المريض -->
      <div class="flex items-start gap-3 min-w-0 flex-1">
        <!-- أزرار إعادة الترتيب (تظهر في الطابور النشط فقط) -->
        <div
          v-if="showReorderControls && canReorder"
          class="flex flex-col items-center gap-1 pt-0.5 shrink-0"
        >
          <button
            type="button"
            :disabled="isFirst || isBusy || reorderDisabled"
            @click="$emit('move-up', visit)"
            class="w-7 h-7 rounded-lg border border-surface-border bg-surface-section text-text-secondary hover:text-primary hover:border-primary/70 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            :title="
              reorderDisabled ? 'امسح بحث الطابور أولاً لإعادة الترتيب' : 'تقديم الدور للأعلى'
            "
          >
            <ChevronUpIcon class="w-4 h-4" />
          </button>

          <button
            type="button"
            :disabled="isLast || isBusy || reorderDisabled"
            @click="$emit('move-down', visit)"
            class="w-7 h-7 rounded-lg border border-surface-border bg-surface-section text-text-secondary hover:text-primary hover:border-primary/70 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            :title="
              reorderDisabled ? 'امسح بحث الطابور أولاً لإعادة الترتيب' : 'تأخير الدور للأسفل'
            "
          >
            <ChevronDownIcon class="w-4 h-4" />
          </button>
        </div>

        <!-- شارة رقم الدور البارزة -->
        <div
          class="min-w-[74px] px-2.5 py-2 rounded-xl border text-center shrink-0 flex flex-col items-center justify-center shadow-2xs"
          :class="queueTicketClass"
        >
          <span
            class="font-mono text-base sm:text-lg font-black leading-none tracking-wide"
            dir="ltr"
          >
            {{ visit.queue_number }}
          </span>
          <span class="text-[10px] font-bold mt-1 opacity-90 whitespace-nowrap">
            {{ bookingSourceShortLabel }}
          </span>
        </div>

        <!-- هوية المريض وتفاصيل الزيارة -->
        <div class="min-w-0 flex-1 space-y-1.5">
          <!-- السطر الأول: الاسم + شارات الحالة والأولوية -->
          <div class="flex flex-wrap items-center gap-1.5">
            <h3 class="text-sm sm:text-base font-extrabold text-text-primary truncate max-w-full">
              {{ visit.patient?.full_name || `مريض #${visit.patient_id}` }}
            </h3>

            <!-- شارة الحالة الموحدة -->
            <span
              v-if="visit.status === 'ready_for_review'"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold border bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-500/40"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse"></span>
              <span>{{ visit.status_label || 'جاهز للمراجعة بأولوية' }}</span>
            </span>

            <AppBadge v-else :variant="statusBadgeVariant" size="sm" pill dot>
              {{ visit.status_label || fallbackStatusLabel }}
            </AppBadge>

            <!-- شارة طوارئ بارزة -->
            <AppBadge v-if="visit.booking_source === 'emergency'" variant="danger" size="xs" pill>
              طوارئ
            </AppBadge>

            <!-- شارة تطبيق المريض -->
            <AppBadge v-else-if="visit.booking_source === 'app'" variant="info" size="xs" pill>
              تطبيق
            </AppBadge>

            <!-- شارة عدد المرفقات الطبية إن وُجدت -->
            <span
              v-if="Number(visit.medical_records_count || 0) > 0"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-surface-ground border border-surface-border text-text-secondary"
            >
              <PaperClipIcon class="w-3 h-3 text-info" />
              <span>{{ visit.medical_records_count }} مرفق</span>
            </span>
          </div>

          <!-- السطر الثاني: رقم الملف + الهاتف + الجنس/العمر + الأوقات -->
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-text-muted">
            <span
              v-if="visit.patient?.file_number"
              class="font-mono font-bold text-text-secondary bg-surface-ground px-1.5 py-0.5 rounded text-[11px]"
              dir="ltr"
            >
              {{ visit.patient.file_number }}
            </span>

            <span v-if="visit.patient?.phone" class="font-mono font-bold" dir="ltr">
              {{ visit.patient.phone }}
            </span>

            <span v-if="visit.patient?.gender_label">
              {{ visit.patient.gender_label }}
              <template v-if="visit.patient?.age !== null && visit.patient?.age !== undefined">
                ({{ visit.patient.age }} سنة)
              </template>
            </span>

            <span
              v-if="timeMetaLabel"
              class="inline-flex items-center gap-1 text-[11px] font-semibold"
            >
              <ClockIcon class="w-3.5 h-3.5 opacity-75" />
              <span>{{ timeMetaLabel }}</span>
            </span>
          </div>

          <!-- السطر الثالث: الشكوى المختصرة -->
          <p
            v-if="visit.chief_complaint"
            class="text-xs text-text-secondary bg-surface-ground/70 px-2.5 py-1.5 rounded-lg border border-surface-border/60"
          >
            <span class="font-bold text-text-muted">الشكوى: </span>
            <span class="font-semibold">{{ visit.chief_complaint }}</span>
          </p>

          <!-- ملاحظات الطبيب حول الفحص المطلوب (تظهر بارزة في تبويب المعمل) -->
          <div
            v-if="visit.status === 'pending_lab' && visit.doctor_notes"
            class="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/30 text-xs text-sky-900 dark:text-sky-200 flex items-start gap-2"
          >
            <BeakerIcon class="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <div>
              <span class="font-extrabold">الفحص / الملاحظة المطلوبة من الطبيب: </span>
              <span class="font-semibold">{{ visit.doctor_notes }}</span>
            </div>
          </div>

          <!-- تنبيه طبي خطير (حساسية / موانع) -->
          <div
            v-if="visit.patient?.medical_alerts"
            class="px-2.5 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/35 text-[11px] text-rose-700 dark:text-rose-300 flex items-start gap-1.5"
          >
            <ExclamationTriangleIcon class="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              <strong class="font-extrabold">تنبيه طبي:</strong>
              {{ visit.patient.medical_alerts }}
            </span>
          </div>

          <!-- التشخيص المختصر أو سبب الإلغاء للزيارات المنتهية -->
          <p
            v-if="visit.status === 'completed' && visit.diagnosis"
            class="text-[11px] text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/25"
          >
            <span class="font-extrabold">التشخيص: </span>
            <span class="font-semibold">{{ visit.diagnosis }}</span>
          </p>

          <p
            v-if="visit.status === 'cancelled' && visit.cancelled_reason"
            class="text-[11px] text-rose-700 dark:text-rose-300 bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/25"
          >
            <span class="font-extrabold">سبب الإلغاء: </span>
            <span>{{ visit.cancelled_reason }}</span>
          </p>
        </div>
      </div>

      <!-- الجزء الأيسر: أزرار الإجراءات الصريحة حسب حالة الزيارة -->
      <div
        v-if="hasAnyAction"
        class="flex flex-wrap sm:flex-col items-stretch sm:items-end justify-end gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-border/60 shrink-0"
      >
        <!-- 1. أزرار الطابور النشط (waiting / ready_for_review) -->
        <template v-if="visit.status === 'waiting' || visit.status === 'ready_for_review'">
          <button
            v-if="canCallNext"
            type="button"
            :disabled="isBusy || isCallNextBlocked"
            @click="$emit('call-next', visit)"
            class="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            :title="callNextTooltip"
          >
            <ArrowRightOnRectangleIcon class="w-3.5 h-3.5" />
            <span>إدخال للطبيب</span>
          </button>

          <div class="flex items-center gap-1.5">
            <button
              v-if="canSkipLate"
              type="button"
              :disabled="isBusy"
              @click="$emit('skip-late', visit)"
              class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-surface-section text-text-secondary border border-surface-border hover:border-amber-500/60 hover:text-amber-700 dark:hover:text-amber-300 inline-flex items-center gap-1 transition-all cursor-pointer disabled:opacity-45"
              title="تأجيل دور المريض كمتأخر لحين حضوره"
            >
              <ClockIcon class="w-3.5 h-3.5" />
              <span>تأجيل متأخر</span>
            </button>

            <button
              v-if="canCancel"
              type="button"
              :disabled="isBusy"
              @click="$emit('cancel', visit)"
              class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 inline-flex items-center gap-1 transition-all cursor-pointer disabled:opacity-45"
              title="إلغاء الزيارة"
            >
              <XMarkIcon class="w-3.5 h-3.5" />
              <span>إلغاء</span>
            </button>
          </div>
        </template>

        <!-- 2. أزرار الحجوزات المسبقة (booked / confirmed) -->
        <template v-else-if="visit.status === 'booked' || visit.status === 'confirmed'">
          <button
            v-if="canCheckIn"
            type="button"
            :disabled="isBusy"
            @click="$emit('check-in', visit)"
            class="px-3.5 py-1.5 rounded-lg text-xs font-extrabold bg-primary text-white hover:bg-primary-dark shadow-xs inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-45"
          >
            <CheckCircleIcon class="w-4 h-4" />
            <span>تسجيل حضور</span>
          </button>

          <div class="flex items-center gap-1.5">
            <button
              v-if="visit.status === 'booked' && canConfirm"
              type="button"
              :disabled="isBusy"
              @click="$emit('confirm', visit)"
              class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-500/12 text-sky-700 dark:text-sky-300 border border-sky-500/35 hover:bg-sky-500/20 inline-flex items-center gap-1 transition-all cursor-pointer disabled:opacity-45"
              title="تأكيد الموعد مسبقاً قبل الوصول"
            >
              <CheckIcon class="w-3.5 h-3.5" />
              <span>تأكيد</span>
            </button>

            <button
              v-if="canCancel"
              type="button"
              :disabled="isBusy"
              @click="$emit('cancel', visit)"
              class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 inline-flex items-center gap-1 transition-all cursor-pointer disabled:opacity-45"
            >
              <XMarkIcon class="w-3.5 h-3.5" />
              <span>إلغاء</span>
            </button>
          </div>
        </template>

        <!-- 3. أزرار دورة المعمل المدمجة (pending_lab) -->
        <template v-else-if="visit.status === 'pending_lab'">
          <button
            v-if="canUploadLabResult"
            type="button"
            :disabled="isBusy"
            @click="$emit('upload-lab-result', visit)"
            class="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-purple-600 text-white hover:bg-purple-700 shadow-xs inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-45"
          >
            <ArrowUpTrayIcon class="w-3.5 h-3.5" />
            <span>رفع نتيجة وإرجاع للطبيب</span>
          </button>

          <div class="flex items-center gap-1.5">
            <button
              v-if="canReadyForReview"
              type="button"
              :disabled="isBusy"
              @click="$emit('ready-for-review', visit)"
              class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-purple-500/12 text-purple-700 dark:text-purple-300 border border-purple-500/35 hover:bg-purple-500/20 inline-flex items-center gap-1 transition-all cursor-pointer disabled:opacity-45"
              title="إرجاع المريض لمقدمة الطابور بدون رفع ملف (في حال كانت النتيجة ورقية فقط)"
            >
              <ArrowUturnRightIcon class="w-3.5 h-3.5" />
              <span>إرجاع بدون ملف</span>
            </button>

            <button
              v-if="canCancel"
              type="button"
              :disabled="isBusy"
              @click="$emit('cancel', visit)"
              class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 inline-flex items-center gap-1 transition-all cursor-pointer disabled:opacity-45"
            >
              <XMarkIcon class="w-3.5 h-3.5" />
              <span>إلغاء</span>
            </button>
          </div>
        </template>

        <!-- 4. أزرار المتأخرين (skipped_late) -->
        <template v-else-if="visit.status === 'skipped_late'">
          <button
            v-if="canCheckIn"
            type="button"
            :disabled="isBusy"
            @click="$emit('check-in', visit)"
            class="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-primary text-white hover:bg-primary-dark shadow-xs inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-45"
          >
            <ArrowUturnRightIcon class="w-3.5 h-3.5" />
            <span>عاد المريض — إدراج بالطابور</span>
          </button>

          <button
            v-if="canCancel"
            type="button"
            :disabled="isBusy"
            @click="$emit('cancel', visit)"
            class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 inline-flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-45"
          >
            <XMarkIcon class="w-3.5 h-3.5" />
            <span>إلغاء</span>
          </button>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  ChevronUpIcon,
  ChevronDownIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  BeakerIcon,
  PaperClipIcon,
  CheckCircleIcon,
  CheckIcon,
  XMarkIcon,
  ArrowUpTrayIcon,
  ArrowUturnRightIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  visit: { type: Object, required: true },
  isBusy: { type: Boolean, default: false },
  isFirst: { type: Boolean, default: false },
  isLast: { type: Boolean, default: false },
  showReorderControls: { type: Boolean, default: false },
  reorderDisabled: { type: Boolean, default: false },
  isRoomOccupied: { type: Boolean, default: false },
  shiftStatus: { type: String, default: 'active' },
})

defineEmits([
  'check-in',
  'confirm',
  'call-next',
  'skip-late',
  'cancel',
  'move-up',
  'move-down',
  'upload-lab-result',
  'ready-for-review',
])

const clinicAuthStore = useClinicAuthStore()

// ==========================
// الصلاحيات
// ==========================
const canCheckIn = computed(() => clinicAuthStore.can('clinic.visits.check_in'))
const canConfirm = computed(() => clinicAuthStore.can('clinic.visits.update'))
const canCallNext = computed(() => clinicAuthStore.can('clinic.visits.call_next'))
const canSkipLate = computed(() => clinicAuthStore.can('clinic.visits.update'))
const canCancel = computed(() => clinicAuthStore.can('clinic.visits.cancel'))
const canReorder = computed(() => clinicAuthStore.can('clinic.visits.update'))
const canUploadLabResult = computed(() => clinicAuthStore.can('clinic.medical_records.create'))
const canReadyForReview = computed(
  () =>
    clinicAuthStore.can('clinic.visits.update') ||
    clinicAuthStore.can('clinic.medical_records.create'),
)

const isCallNextBlocked = computed(
  () => props.isRoomOccupied || props.shiftStatus === 'paused' || props.shiftStatus === 'closed',
)

const callNextTooltip = computed(() => {
  if (props.shiftStatus === 'closed') return 'الوردية مغلقة'
  if (props.shiftStatus === 'paused') return 'الوردية متوقفة مؤقتاً — استأنفها أولاً'
  if (props.isRoomOccupied) return 'غرفة الطبيب مشغولة بمريض آخر حالياً'
  return 'استدعاء المريض للدخول إلى غرفة الكشف'
})

const hasAnyAction = computed(() => {
  const s = props.visit.status
  if (s === 'waiting' || s === 'ready_for_review') {
    return canCallNext.value || canSkipLate.value || canCancel.value
  }
  if (s === 'booked' || s === 'confirmed') {
    return canCheckIn.value || (s === 'booked' && canConfirm.value) || canCancel.value
  }
  if (s === 'pending_lab') {
    return canUploadLabResult.value || canReadyForReview.value || canCancel.value
  }
  if (s === 'skipped_late') {
    return canCheckIn.value || canCancel.value
  }
  return false
})

// ==========================
// تنسيقات الحالات الموحدة
// ==========================
const statusLabelsMap = {
  booked: 'محجوز مسبقاً',
  confirmed: 'مؤكد',
  waiting: 'في الانتظار',
  ready_for_review: 'جاهز للمراجعة بأولوية',
  in_consultation: 'داخل غرفة الطبيب',
  pending_lab: 'في المعمل / الأشعة',
  skipped_late: 'متأخر',
  completed: 'مكتمل',
  cancelled: 'ملغي',
  no_show: 'لم يحضر',
}

const fallbackStatusLabel = computed(
  () => statusLabelsMap[props.visit.status] || props.visit.status,
)

const statusBadgeVariant = computed(() => {
  switch (props.visit.status) {
    case 'waiting':
      return 'warning'
    case 'booked':
    case 'confirmed':
    case 'pending_lab':
      return 'info'
    case 'in_consultation':
    case 'completed':
      return 'success'
    case 'cancelled':
    case 'no_show':
      return 'danger'
    default:
      return 'neutral'
  }
})

const cardAccentClass = computed(() => {
  if (props.visit.booking_source === 'emergency' && props.visit.is_in_active_queue) {
    return 'border-r-rose-500'
  }
  switch (props.visit.status) {
    case 'ready_for_review':
      return 'border-r-purple-500'
    case 'waiting':
      return 'border-r-amber-500'
    case 'pending_lab':
      return 'border-r-sky-500'
    case 'booked':
    case 'confirmed':
      return 'border-r-sky-400'
    case 'completed':
      return 'border-r-emerald-400'
    case 'skipped_late':
      return 'border-r-slate-400'
    default:
      return 'border-r-surface-border'
  }
})

const queueTicketClass = computed(() => {
  if (props.visit.booking_source === 'emergency') {
    return 'bg-rose-500/12 border-rose-500/40 text-rose-700 dark:text-rose-300'
  }
  if (props.visit.status === 'ready_for_review') {
    return 'bg-purple-500/15 border-purple-500/40 text-purple-700 dark:text-purple-300'
  }
  if (props.visit.status === 'pending_lab') {
    return 'bg-sky-500/12 border-sky-500/35 text-sky-700 dark:text-sky-300'
  }
  if (props.visit.status === 'waiting') {
    return 'bg-amber-500/12 border-amber-500/35 text-amber-800 dark:text-amber-300'
  }
  if (props.visit.status === 'completed') {
    return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
  }
  return 'bg-surface-ground border-surface-border text-text-primary'
})

const bookingSourceShortLabel = computed(() => {
  if (props.visit.booking_source === 'emergency') return 'حالة طارئة'
  if (props.visit.booking_source === 'app') return 'تطبيق'
  return 'حضور مباشر'
})

// ==========================
// تنسيق الأوقات السياقية
// ==========================
const extractClock = (dateTimeStr) => {
  if (!dateTimeStr) return ''
  const parts = String(dateTimeStr).split(' ')
  if (parts[1]) return parts[1].slice(0, 5)
  return String(dateTimeStr).slice(11, 16)
}

const timeMetaLabel = computed(() => {
  if (props.visit.status === 'completed' && props.visit.exited_at) {
    return `اكتمل ${extractClock(props.visit.exited_at)}`
  }
  if (props.visit.check_in_at) {
    return `حضور ${extractClock(props.visit.check_in_at)}`
  }
  if (props.visit.confirmed_at) {
    return `تأكيد ${extractClock(props.visit.confirmed_at)}`
  }
  if (props.visit.created_at) {
    return `حجز ${extractClock(props.visit.created_at)}`
  }
  return ''
})
</script>
