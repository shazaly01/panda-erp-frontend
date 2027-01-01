<!-- src/modules/clinic/views/reception/ReceptionQueueView.vue -->
<template>
  <div class="space-y-5 max-w-[1600px] mx-auto pb-12" dir="rtl">
    <!-- 1. الشريط العلوي لاختيار الوردية المفتوحة، المركز، والعدادات اللحظية -->
    <ReceptionShiftBar
      :shifts="openShifts"
      :selected-shift-id="selectedShiftId"
      :selected-shift="selectedShift"
      :counters="queueCounters"
      :live-shift-visits-count="selectedShift ? queueVisits.length : null"
      :loading="shiftsLoading"
      :queue-loading="queueLoading"
      :busy-shift-id="busyShiftId"
      :last-updated-label="lastUpdatedLabel"
      :auto-refresh-enabled="autoRefreshEnabled"
      @select-shift="handleSelectShift"
      @change-center="handleChangeCenter"
      @refresh="handleManualRefresh"
      @toggle-auto-refresh="toggleAutoRefresh"
      @open-shift="handleOpenShift"
      @pause-shift="handlePauseShift"
      @go-to-shifts="goToShiftsPage"
    />

    <!-- على التاب بالطول: الدور أولاً، والحجز يُفتح بزر -->
    <button
      type="button"
      class="lg:hidden w-full h-12 rounded-xl text-base font-extrabold text-primary bg-primary/10 border border-primary/40 inline-flex items-center justify-center gap-2 cursor-pointer"
      @click="isBookingOpen = !isBookingOpen"
    >
      <component :is="isBookingOpen ? XMarkIcon : UserPlusIcon" class="w-5 h-5" />
      <span>{{ isBookingOpen ? 'إغلاق الحجز' : 'حجز جديد' }}</span>
    </button>

    <!-- 2. مساحة العمل المقسومة (Split-Screen: 35% حجز سريع / 65% الطابور الحي) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <!-- العمود الأيمن (35% تقريباً = 4 من 12): صندوق الحجز السريع في 10 ثوانٍ -->
      <div
        class="lg:block lg:col-span-4 lg:sticky lg:top-4"
        :class="isBookingOpen ? 'block' : 'hidden'"
      >
        <QuickBookingPanel
          ref="quickBookingRef"
          :selected-shift="selectedShift"
          :queue-visits="queueVisits"
          @booked="handleVisitBooked"
          @book-appointment="openAppointment"
          @change-appointment="openAppointmentChange"
          @cancel-appointment="openCancelModal"
        />
      </div>

      <!-- العمود الأيسر (65% تقريباً = 8 من 12): الطابور الحي + المعمل المدمج -->
      <div class="lg:col-span-8">
        <LiveQueueBoard
          ref="liveQueueBoardRef"
          :selected-shift="selectedShift"
          :in-consultation-visit="inConsultationVisit"
          :active-waiting-queue="activeWaitingQueue"
          :pre-booked-visits="preBookedVisits"
          :pending-lab-visits="pendingLabVisits"
          :late-and-completed-visits="lateAndCompletedVisits"
          :loading="queueLoading"
          :busy-visit-id="busyVisitId"
          @next="handleNext"
          @send-to-lab="handleSendToLab"
          @review-link="linkReviewRef.openForPatient($event.patient_id)"
          @edit-card="visitCardRef.open($event)"
          @follow-up="openFollowUp"
          @change-appointment="openAppointmentChange"
          @check-in="handleCheckIn"
          @confirm="handleConfirmVisit"
          @call-next="handleCallNext"
          @skip-late="handleSkipLate"
          @cancel="openCancelModal"
          @move-up="handleMoveUp"
          @move-down="handleMoveDown"
          @upload-lab-result="openLabUploadModal"
          @ready-for-review="openDirectReviewConfirm"
        >
          <template #after-room>
            <FollowUpPrompt
              v-if="followUpVisit"
              :visit="followUpVisit"
              :can-postpone="canSetFollowUpDate"
              :saving="savingFollowUp"
              @book="openFollowUp"
              @postpone="saveFollowUpDate"
              @dismiss="followUpVisit = null"
            />
            <MissingCardsPanel
              v-if="canCaptureCards"
              :visits="missingCardVisits"
              @capture="cardCaptureRef.capture($event)"
            />
          </template>
        </LiveQueueBoard>
      </div>
    </div>

    <CardCapture ref="cardCaptureRef" @saved="handleCardSaved" />
    <VisitCardDialog ref="visitCardRef" @saved="handleVisitCardSaved" />
    <AppointmentDialog ref="appointmentRef" @saved="handleAppointmentSaved" />
    <LinkReviewDialog ref="linkReviewRef" @resolved="loadShiftQueue({ silent: true })" />

    <AppConfirmDialog
      v-model="isEarlyNextConfirmOpen"
      title="هل خرج المريض فعلاً؟"
      :message="`دخل (${inConsultationVisit?.patient?.full_name || ''}) قبل أقل من دقيقتين. التأكيد ينهي زيارته.`"
      @confirmed="advanceQueue"
    />

    <!-- 3. نافذة إلغاء الزيارة مع سبب اختياري -->
    <VisitCancelModal
      v-model="isCancelModalOpen"
      :visit="visitToCancel"
      :loading="cancellingVisit"
      @confirm="confirmCancelVisit"
    />

    <!-- 4. نافذة رفع نتيجة المعمل/الأشعة المعاد استخدامها من الأرشيف الطبي -->
    <MedicalRecordUploadModal
      v-if="isLabUploadModalOpen"
      v-model="isLabUploadModalOpen"
      :preset-patient="labUploadVisit?.patient || null"
      :preset-visit-id="labUploadVisit?.id || null"
      :preset-center-id="
        labUploadVisit?.medical_center_id || selectedShift?.medical_center_id || null
      "
      :preset-doctor-id="labUploadVisit?.doctor_id || selectedShift?.doctor_id || null"
      preset-category="lab"
      @saved="handleLabResultUploaded"
    />

    <!-- 5. حوار تأكيد الإرجاع المباشر للطبيب بدون رفع ملف -->
    <AppConfirmDialog
      v-model="isDirectReviewConfirmOpen"
      title="إرجاع المريض للطبيب بدون ملف مرفق"
      :message="`هل تريد إعادة المريض (${visitForDirectReview?.patient?.full_name || ''}) رقم (${visitForDirectReview?.queue_number || ''}) إلى مقدمة طابور الطبيب بأولوية المراجعة دون رفع صورة للنتيجة؟`"
      @confirmed="confirmDirectReadyForReview"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { UserPlusIcon, XMarkIcon } from '@heroicons/vue/24/outline'

import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { useClinicShiftStore } from '@/modules/clinic/stores/clinicShiftStore'
import { useVisitStore } from '@/modules/clinic/stores/visitStore'

import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import { formatDay, toDateString } from '@/modules/clinic/dates'
import VisitCardDialog from '@/modules/clinic/components/VisitCardDialog.vue'
import LinkReviewDialog from '@/modules/clinic/views/patients/components/LinkReviewDialog.vue'
import MedicalRecordUploadModal from '@/modules/clinic/views/medical-records/components/MedicalRecordUploadModal.vue'
import ReceptionShiftBar from './components/ReceptionShiftBar.vue'
import QuickBookingPanel from './components/QuickBookingPanel.vue'
import LiveQueueBoard from './components/LiveQueueBoard.vue'
import VisitCancelModal from './components/VisitCancelModal.vue'
import AppointmentDialog from './components/AppointmentDialog.vue'
import CardCapture from './components/CardCapture.vue'
import FollowUpPrompt from './components/FollowUpPrompt.vue'
import MissingCardsPanel from './components/MissingCardsPanel.vue'

const POLL_INTERVAL_MS = 15000
const EARLY_NEXT_MS = 2 * 60 * 1000

const route = useRoute()
const router = useRouter()
const toast = useToast()

const clinicAuthStore = useClinicAuthStore()
const shiftStore = useClinicShiftStore()
const visitStore = useVisitStore()

const { openShifts, loading: shiftsLoading } = storeToRefs(shiftStore)
const {
  queueVisits,
  queueLoading,
  inConsultationVisit,
  activeWaitingQueue,
  preBookedVisits,
  pendingLabVisits,
  lateAndCompletedVisits,
  queueCounters,
  missingCardVisits,
} = storeToRefs(visitStore)

// ==========================
// المراجع والحالة المحلية
// ==========================
const quickBookingRef = ref(null)
const liveQueueBoardRef = ref(null)
const cardCaptureRef = ref(null)
const appointmentRef = ref(null)
const linkReviewRef = ref(null)
const visitCardRef = ref(null)

// من حُفظ كرته للتو وما زال أمام الموظف
const followUpVisit = ref(null)
const savingFollowUp = ref(false)

const isBookingOpen = ref(false)
const isEarlyNextConfirmOpen = ref(false)

// آخر من أدخله هذا الجهاز ووقت إدخاله بساعته، فلا يتأثر السؤال باختلاف ساعة الخادم
const lastEntered = ref({ visitId: null, at: 0 })

const canCaptureCards = computed(() => clinicAuthStore.can('clinic.medical_records.create'))

const selectedShiftId = ref(null)
const busyShiftId = ref(null)
const busyVisitId = ref(null)

const autoRefreshEnabled = ref(true)
const lastUpdatedLabel = ref('')

// نوافذ الإلغاء ودورة المعمل
const isCancelModalOpen = ref(false)
const visitToCancel = ref(null)
const cancellingVisit = ref(false)

const isLabUploadModalOpen = ref(false)
const labUploadVisit = ref(null)

const isDirectReviewConfirmOpen = ref(false)
const visitForDirectReview = ref(null)

// ==========================
// المساعدات والحسابات
// ==========================
const getTodayDateString = () => toDateString(new Date())

const formatNowClock = () => {
  const now = new Date()
  const h = String(now.getHours()).padStart(2, '0')
  const m = String(now.getMinutes()).padStart(2, '0')
  const s = String(now.getSeconds()).padStart(2, '0')
  return `${h}:${m}:${s}`
}

const selectedShift = computed(() => {
  if (selectedShiftId.value === null) return null
  return (
    openShifts.value.find((shift) => Number(shift.id) === Number(selectedShiftId.value)) || null
  )
})

const hasAnyModalOpen = computed(
  () =>
    isCancelModalOpen.value ||
    isLabUploadModalOpen.value ||
    isDirectReviewConfirmOpen.value ||
    isEarlyNextConfirmOpen.value,
)

const extractErrorMessage = (err, fallback) => {
  const validationErrors = err?.response?.data?.errors
  if (validationErrors && typeof validationErrors === 'object') {
    const firstFieldErrors = Object.values(validationErrors)[0]
    if (Array.isArray(firstFieldErrors) && firstFieldErrors[0]) {
      return firstFieldErrors[0]
    }
  }
  return err?.response?.data?.message || fallback
}

// ==========================
// تحميل الورديات والطابور
// ==========================
const pickBestShift = (preferredShiftId = null) => {
  const list = openShifts.value || []
  if (list.length === 0) {
    selectedShiftId.value = null
    visitStore.clearQueueVisits()
    return null
  }

  if (preferredShiftId) {
    const byPreferred = list.find((s) => Number(s.id) === Number(preferredShiftId))
    if (byPreferred) {
      selectedShiftId.value = Number(byPreferred.id)
      return byPreferred
    }
  }

  if (selectedShiftId.value !== null) {
    const existing = list.find((s) => Number(s.id) === Number(selectedShiftId.value))
    if (existing) {
      return existing
    }
  }

  const firstActive = list.find((s) => s.status === 'active') || list[0]
  selectedShiftId.value = Number(firstActive.id)
  return firstActive
}

const loadShiftQueue = async ({ silent = false } = {}) => {
  if (selectedShiftId.value === null) {
    visitStore.clearQueueVisits()
    return
  }

  try {
    await visitStore.fetchShiftQueue({ clinic_shift_id: Number(selectedShiftId.value) }, { silent })
    lastUpdatedLabel.value = formatNowClock()
  } catch (err) {
    if (!silent) {
      toast.error(extractErrorMessage(err, visitStore.error || 'تعذر تحميل طابور الوردية.'))
    }
  }
}

const loadOpenShiftsAndQueue = async ({ preferredShiftId = null, silent = false } = {}) => {
  const params = {
    shift_date: getTodayDateString(),
  }

  if (clinicAuthStore.activeCenterId) {
    params.medical_center_id = Number(clinicAuthStore.activeCenterId)
  }

  try {
    await shiftStore.fetchOpenShifts(params)
    const chosen = pickBestShift(preferredShiftId)
    if (chosen) {
      await loadShiftQueue({ silent })
    }
  } catch (err) {
    if (!silent) {
      toast.error(extractErrorMessage(err, shiftStore.error || 'تعذر تحميل ورديات اليوم المفتوحة.'))
    }
  }
}

// كروت اليوم وأمس لكل ورديات المركز، حتى المغلقة منها
const loadMissingCards = async () => {
  if (!canCaptureCards.value) return

  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)

  try {
    await visitStore.fetchMissingCards({
      medical_center_id: clinicAuthStore.activeCenterId || null,
      from_date: toDateString(yesterday),
    })
  } catch {
    // قائمة مساعدة: تبقى كما كانت وتُحدَّث مع خروج المريض التالي، ولا تقطع عمل الدور
  }
}

// تتغير القائمة كلما انتهت زيارة، سواء من هذا الجهاز أو من شاشة الطبيب
watch(
  () => queueCounters.value.completed,
  () => {
    followUpVisit.value = null
    loadMissingCards()
  },
)

// ==========================
// التحديث التلقائي الصامت كل 15 ثانية
// ==========================
let pollTimer = null

const runSilentPoll = async () => {
  if (
    !autoRefreshEnabled.value ||
    document.hidden ||
    selectedShiftId.value === null ||
    hasAnyModalOpen.value ||
    busyVisitId.value !== null ||
    busyShiftId.value !== null
  ) {
    return
  }

  await loadShiftQueue({ silent: true })
}

const startPolling = () => {
  stopPolling()
  pollTimer = setInterval(runSilentPoll, POLL_INTERVAL_MS)
}

const stopPolling = () => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

const handleVisibilityChange = () => {
  if (!document.hidden && autoRefreshEnabled.value && selectedShiftId.value !== null) {
    runSilentPoll()
  }
}

const toggleAutoRefresh = () => {
  autoRefreshEnabled.value = !autoRefreshEnabled.value
  if (autoRefreshEnabled.value) {
    startPolling()
    toast.info('تم تفعيل التحديث الحي التلقائي كل 15 ثانية.')
  } else {
    stopPolling()
    toast.info('تم إيقاف التحديث التلقائي — يمكنك التحديث يدوياً عند الحاجة.')
  }
}

// ==========================
// التهيئة ومراقبة تغيير المركز أو رابط الوردية
// ==========================
onMounted(async () => {
  if (!clinicAuthStore.clinicContext) {
    try {
      await clinicAuthStore.fetchMe()
    } catch {
      // يتابع بالجلسة الحالية إن تعذر التحديث
    }
  }

  const queryShiftId = route.query.shift_id ? Number(route.query.shift_id) : null
  await Promise.all([
    loadOpenShiftsAndQueue({ preferredShiftId: queryShiftId }),
    loadMissingCards(),
  ])

  document.addEventListener('visibilitychange', handleVisibilityChange)
  if (autoRefreshEnabled.value) {
    startPolling()
  }
})

onBeforeUnmount(() => {
  stopPolling()
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})

watch(
  () => clinicAuthStore.activeCenterId,
  async (newCenterId, oldCenterId) => {
    if (newCenterId === oldCenterId) return
    selectedShiftId.value = null
    visitStore.clearQueueVisits()
    await Promise.all([loadOpenShiftsAndQueue(), loadMissingCards()])
  },
)

watch(
  () => route.query.shift_id,
  async (newShiftId) => {
    if (!newShiftId) return
    const numericId = Number(newShiftId)
    if (!Number.isFinite(numericId) || numericId === Number(selectedShiftId.value)) return
    const match = openShifts.value.find((s) => Number(s.id) === numericId)
    if (match) {
      await handleSelectShift(match)
    } else {
      await loadOpenShiftsAndQueue({ preferredShiftId: numericId })
    }
  },
)

// ==========================
// أحداث شريط الورديات والمركز
// ==========================
const handleSelectShift = async (shift) => {
  if (!shift) return
  if (Number(shift.id) === Number(selectedShiftId.value)) return
  selectedShiftId.value = Number(shift.id)
  await loadShiftQueue()
  quickBookingRef.value?.focusSearch?.()
}

const handleChangeCenter = (centerId) => {
  clinicAuthStore.setActiveCenter(centerId)
}

const handleManualRefresh = async () => {
  await Promise.all([
    loadOpenShiftsAndQueue({ preferredShiftId: selectedShiftId.value }),
    loadMissingCards(),
  ])
}

const goToShiftsPage = () => {
  router.push({ name: 'ClinicShiftsList' })
}

const handleOpenShift = async (shift) => {
  if (!shift || busyShiftId.value !== null) return
  busyShiftId.value = shift.id
  try {
    await shiftStore.openShift(shift.id)
    toast.success(
      shift.status === 'paused'
        ? `تم استئناف وردية (${shift.doctor?.full_name || ''}) بنجاح.`
        : `تم بدء وردية (${shift.doctor?.full_name || ''}) واستقبال المرضى.`,
    )
  } catch (err) {
    toast.error(extractErrorMessage(err, shiftStore.error || 'تعذر فتح الوردية.'))
  } finally {
    busyShiftId.value = null
  }
}

const handlePauseShift = async (shift) => {
  if (!shift || busyShiftId.value !== null) return
  busyShiftId.value = shift.id
  try {
    await shiftStore.pauseShift(shift.id)
    toast.success(`تم إيقاف وردية (${shift.doctor?.full_name || ''}) مؤقتاً.`)
  } catch (err) {
    toast.error(extractErrorMessage(err, shiftStore.error || 'تعذر إيقاف الوردية مؤقتاً.'))
  } finally {
    busyShiftId.value = null
  }
}

// ==========================
// حدث اكتمال الحجز السريع
// ==========================
const handleVisitBooked = async (createdVisit) => {
  isBookingOpen.value = false
  await loadShiftQueue({ silent: true })

  // توجيه التبويب المناسب تلقائياً حسب نوع الحجز
  if (createdVisit?.status === 'booked' || createdVisit?.status === 'confirmed') {
    liveQueueBoardRef.value?.switchTab?.('pre_booked')
  } else {
    liveQueueBoardRef.value?.switchTab?.('active')
  }
}

// ==========================
// المواعيد: حجز ليوم قادم، مراجعة بعد الكرت، وتغيير موعد
// ==========================
const canBook = computed(() => clinicAuthStore.can('clinic.visits.create'))
const canSetFollowUpDate = computed(() => clinicAuthStore.can('clinic.visits.update'))

// ما فُتح من صندوق الحجز يفرّغه بعد الحفظ، وغيره لا يمس ما يكتبه الموظف فيه
let isBookingFromPanel = false

const openAppointment = ({ patient, chiefComplaint = null, answers = [], specialtyId = null }) => {
  const centerId = selectedShift.value?.medical_center_id || clinicAuthStore.activeCenterId
  if (!centerId) {
    toast.error('اختر المركز من الأعلى أولاً.')
    return
  }
  isBookingFromPanel = true
  appointmentRef.value.open({
    patient,
    chiefComplaint,
    answers,
    specialtyId,
    centerId,
    doctorId: selectedShift.value?.doctor_id,
  })
}

const openFollowUp = (visit) => {
  isBookingFromPanel = false
  appointmentRef.value.open({
    patient: visit.patient,
    centerId: visit.medical_center_id,
    doctorId: visit.doctor_id,
    doctorDate: visit.follow_up_date,
    isFollowUp: true,
  })
}

// يغادر دون موعد: نحفظ تاريخ مراجعته، فيذكّره به التطبيق ويحجز بنفسه
const saveFollowUpDate = async ({ visit, date }) => {
  if (savingFollowUp.value) return
  savingFollowUp.value = true
  try {
    await visitStore.updateVisit(visit.id, { follow_up_date: date })
    toast.success(`حُفظت مراجعة (${visit.patient?.full_name || ''}): ${formatDay(date)}.`)
    if (followUpVisit.value?.id === visit.id) followUpVisit.value = null
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر حفظ تاريخ المراجعة.'))
  } finally {
    savingFollowUp.value = false
  }
}

const openAppointmentChange = (visit) => {
  isBookingFromPanel = false
  appointmentRef.value.open({
    patient: visit.patient,
    visit,
    centerId: visit.medical_center_id,
    doctorId: visit.doctor_id,
  })
}

const handleCardSaved = (visit) => {
  followUpVisit.value = canBook.value ? visit : null
  loadMissingCards()
}

// كتابة التشخيص تُغني عن صورة الكرت، فتتغير قائمة الكروت الناقصة
const handleVisitCardSaved = async () => {
  await Promise.all([loadShiftQueue({ silent: true }), loadMissingCards()])
}

const handleAppointmentSaved = async () => {
  followUpVisit.value = null
  if (isBookingFromPanel) {
    isBookingOpen.value = false
    quickBookingRef.value?.reset()
  } else {
    quickBookingRef.value?.reloadAppointments()
  }
  await loadShiftQueue({ silent: true })
}

// ==========================
// إجراءات الطابور الحي
// ==========================
const handleCheckIn = async (visit) => {
  if (!visit || busyVisitId.value !== null) return
  busyVisitId.value = visit.id
  try {
    await visitStore.checkInVisit(visit.id)
    toast.success(`تم تسجيل حضور (${visit.patient?.full_name || ''}) وإدراجه في الطابور النشط.`)
    await loadShiftQueue({ silent: true })
    liveQueueBoardRef.value?.switchTab?.('active')
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر تسجيل حضور المريض.'))
  } finally {
    busyVisitId.value = null
  }
}

const handleConfirmVisit = async (visit) => {
  if (!visit || busyVisitId.value !== null) return
  busyVisitId.value = visit.id
  try {
    await visitStore.confirmVisit(visit.id)
    toast.success(`تم تأكيد موعد (${visit.patient?.full_name || ''}) بنجاح.`)
    await loadShiftQueue({ silent: true })
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر تأكيد الحجز.'))
  } finally {
    busyVisitId.value = null
  }
}

const handleCallNext = async (visit) => {
  if (!visit || busyVisitId.value !== null) return
  busyVisitId.value = visit.id
  try {
    const wasScheduledShift = selectedShift.value?.status === 'scheduled'
    await visitStore.callNextVisit(visit.id)
    lastEntered.value = { visitId: visit.id, at: Date.now() }
    toast.success(`تم استدعاء (${visit.patient?.full_name || ''}) للدخول إلى غرفة الطبيب.`)
    await loadShiftQueue({ silent: true })

    // إذا كانت الوردية مجدولة، الباك إند يحولها إلى active تلقائياً عند أول استدعاء
    if (wasScheduledShift) {
      await loadOpenShiftsAndQueue({ preferredShiftId: selectedShiftId.value, silent: true })
    }
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر استدعاء المريض لغرفة الكشف.'))
  } finally {
    busyVisitId.value = null
  }
}

// «التالي»: الخروج بعد أقل من دقيقتين غالباً ضغطة بالخطأ، فنسأل أولاً
const handleNext = (visit) => {
  if (!visit || busyVisitId.value !== null) return

  const { visitId, at } = lastEntered.value
  if (visitId === visit.id && Date.now() - at < EARLY_NEXT_MS) {
    isEarlyNextConfirmOpen.value = true
    return
  }

  advanceQueue()
}

const advanceQueue = async () => {
  const current = inConsultationVisit.value
  if (!current || busyVisitId.value !== null) return

  busyVisitId.value = current.id
  try {
    const { called } = await visitStore.advanceQueue(selectedShiftId.value, current.id)
    if (called) {
      lastEntered.value = { visitId: called.id, at: Date.now() }
      toast.success(`تم استدعاء (${called.patient?.full_name || ''}) للدخول.`)
    } else {
      toast.success(`خرج (${current.patient?.full_name || ''}) وانتهت زيارته.`)
    }
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر استدعاء المريض التالي.'))
  } finally {
    // حتى عند الخطأ: قد يكون الطلب وصل وضاع رده، أو تغيّر الدور من جهاز آخر
    await loadShiftQueue({ silent: true })
    busyVisitId.value = null
  }
}

const handleSendToLab = async (visit) => {
  if (!visit || busyVisitId.value !== null) return
  busyVisitId.value = visit.id
  try {
    await visitStore.sendVisitToLab(visit.id)
    toast.success(`خرج (${visit.patient?.full_name || ''}) للفحص، ويعود بأولوية بعد النتيجة.`)
    await loadShiftQueue({ silent: true })
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر تحويل المريض للفحص.'))
  } finally {
    busyVisitId.value = null
  }
}

const handleSkipLate = async (visit) => {
  if (!visit || busyVisitId.value !== null) return
  busyVisitId.value = visit.id
  try {
    await visitStore.skipLateVisit(visit.id)
    toast.info(`تم تأجيل دور (${visit.patient?.full_name || ''}) كمتأخر لحين حضوره.`)
    await loadShiftQueue({ silent: true })
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر تأجيل دور المريض.'))
  } finally {
    busyVisitId.value = null
  }
}

// ==========================
// إعادة ترتيب الطابور (↑ / ↓) بحساب sort_order الدقيق
// ==========================
const computeNewSortOrder = (list, currentIndex, direction) => {
  if (direction === 'up') {
    if (currentIndex <= 0) return null
    if (currentIndex === 1) {
      const topSort = Number(list[0]?.sort_order ?? 100)
      return Number((topSort - 10).toFixed(4))
    }
    const prevSort = Number(list[currentIndex - 2]?.sort_order ?? 0)
    const targetSort = Number(list[currentIndex - 1]?.sort_order ?? 0)
    if (prevSort < targetSort) {
      return Number(((prevSort + targetSort) / 2).toFixed(4))
    }
    return Number((targetSort - 0.5).toFixed(4))
  }

  if (currentIndex >= list.length - 1) return null
  if (currentIndex === list.length - 2) {
    const lastSort = Number(list[list.length - 1]?.sort_order ?? 100)
    return Number((lastSort + 10).toFixed(4))
  }
  const targetSort = Number(list[currentIndex + 1]?.sort_order ?? 0)
  const nextSort = Number(list[currentIndex + 2]?.sort_order ?? 0)
  if (targetSort < nextSort) {
    return Number(((targetSort + nextSort) / 2).toFixed(4))
  }
  return Number((targetSort + 0.5).toFixed(4))
}

const reorderInQueue = async (visit, direction) => {
  if (!visit || busyVisitId.value !== null) return

  const list = activeWaitingQueue.value
  const currentIndex = list.findIndex((item) => Number(item.id) === Number(visit.id))
  if (currentIndex === -1) return

  const newSortOrder = computeNewSortOrder(list, currentIndex, direction)
  if (newSortOrder === null || !Number.isFinite(newSortOrder)) return

  busyVisitId.value = visit.id
  try {
    await visitStore.reorderVisit(visit.id, newSortOrder)
    await loadShiftQueue({ silent: true })
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر إعادة ترتيب الطابور.'))
  } finally {
    busyVisitId.value = null
  }
}

const handleMoveUp = ({ visit }) => reorderInQueue(visit, 'up')
const handleMoveDown = ({ visit }) => reorderInQueue(visit, 'down')

// ==========================
// إلغاء الزيارة
// ==========================
const openCancelModal = (visit) => {
  visitToCancel.value = visit
  isCancelModalOpen.value = true
}

const confirmCancelVisit = async ({ visit, reason }) => {
  if (!visit || cancellingVisit.value) return
  cancellingVisit.value = true
  busyVisitId.value = visit.id
  try {
    await visitStore.cancelVisit(visit.id, reason)
    toast.success(`تم إلغاء زيارة (${visit.patient?.full_name || ''}) بنجاح.`)
    isCancelModalOpen.value = false
    visitToCancel.value = null
    quickBookingRef.value?.reloadAppointments()
    await loadShiftQueue({ silent: true })
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر إلغاء الزيارة.'))
  } finally {
    cancellingVisit.value = false
    busyVisitId.value = null
  }
}

// ==========================
// دورة المعمل المدمجة (رفع نتيجة وإرجاع بأولوية للطبيب)
// ==========================
const openLabUploadModal = (visit) => {
  labUploadVisit.value = visit
  isLabUploadModalOpen.value = true
}

const handleLabResultUploaded = async () => {
  const targetVisit = labUploadVisit.value
  labUploadVisit.value = null

  if (!targetVisit?.id) return

  busyVisitId.value = targetVisit.id
  try {
    await visitStore.markVisitReadyForReview(targetVisit.id)
    toast.success(
      `تمت إعادة (${targetVisit.patient?.full_name || ''}) إلى مقدمة طابور الطبيب بأولوية المراجعة.`,
    )
    await loadShiftQueue({ silent: true })
    liveQueueBoardRef.value?.switchTab?.('active')
  } catch (err) {
    toast.error(
      extractErrorMessage(
        err,
        visitStore.error ||
          'تم حفظ نتيجة الفحص في الأرشيف، لكن تعذر إرجاع المريض للطابور تلقائياً.',
      ),
    )
  } finally {
    busyVisitId.value = null
  }
}

const openDirectReviewConfirm = (visit) => {
  visitForDirectReview.value = visit
  isDirectReviewConfirmOpen.value = true
}

const confirmDirectReadyForReview = async () => {
  const targetVisit = visitForDirectReview.value
  visitForDirectReview.value = null

  if (!targetVisit?.id || busyVisitId.value !== null) return

  busyVisitId.value = targetVisit.id
  try {
    await visitStore.markVisitReadyForReview(targetVisit.id)
    toast.success(
      `تمت إعادة (${targetVisit.patient?.full_name || ''}) إلى مقدمة طابور الطبيب بأولوية المراجعة.`,
    )
    await loadShiftQueue({ silent: true })
    liveQueueBoardRef.value?.switchTab?.('active')
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر إرجاع المريض بأولوية المراجعة.'))
  } finally {
    busyVisitId.value = null
  }
}
</script>
