<!-- src/modules/clinic/views/consultation/DoctorConsultationView.vue -->
<template>
  <div class="space-y-5 max-w-[1600px] mx-auto pb-12" dir="rtl">
    <!-- 1. الشريط العلوي للعيادة والوردية وزر استدعاء المريض التالي -->
    <ConsultationTopBar
      :shifts="openShifts"
      :selected-shift-id="selectedShiftId"
      :selected-shift="selectedShift"
      :next-waiting-visit="nextWaitingVisit"
      :is-room-occupied="isConsultationRoomOccupied"
      :loading="shiftsLoading"
      :queue-loading="queueLoading"
      :calling-next="callingNext"
      :busy-shift-id="busyShiftId"
      :last-updated-label="lastUpdatedLabel"
      :auto-refresh-enabled="autoRefreshEnabled"
      @select-shift="handleSelectShift"
      @change-center="handleChangeCenter"
      @refresh="handleManualRefresh"
      @toggle-auto-refresh="toggleAutoRefresh"
      @open-shift="handleOpenShift"
      @pause-shift="handlePauseShift"
      @close-shift="openCloseShiftDialog"
      @call-next="handleCallNext"
      @go-to-shifts="goToShiftsPage"
    />

    <!-- 2. مساحة العمل المقسومة: 25% طابور العيادة المصغّر / 75% ورقة الكشف الرقمية -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <!-- العمود الجانبي الضيق (25% = 3 من 12): طابور العيادة المصغّر -->
      <div class="lg:col-span-3 lg:sticky lg:top-4 order-2 lg:order-1">
        <DoctorMiniQueue
          :selected-shift="selectedShift"
          :waiting-queue="activeWaitingQueue"
          :pending-lab-visits="pendingLabVisits"
          :finished-visits="finishedVisits"
          :is-room-occupied="isConsultationRoomOccupied"
          :loading="queueLoading"
          :calling-visit-id="callingVisitId"
          @call-visit="handleCallNext"
          @edit-finished="finishedVisitId = $event.id"
        />
      </div>

      <!-- مساحة الكشف الرئيسية (75% = 9 من 12): المريض داخل الغرفة -->
      <div class="lg:col-span-9 order-1 lg:order-2">
        <ConsultationWorkspace
          ref="workspaceRef"
          :selected-shift="selectedShift"
          :visit="inConsultationVisit"
          :next-waiting-visit="nextWaitingVisit"
          :visit-records="patientRecords"
          :history-summary-count="historySummaryCount"
          :pending-patient-records-count="pendingPatientRecordsCount"
          :last-visit="lastVisit"
          :action-loading="visitActionLoading || finishing"
          :calling-next="callingNext"
          :busy-shift="busyShiftId !== null"
          @call-next="handleCallNext"
          @open-shift="handleOpenShift"
          @open-send-to-lab="openSendToLabModal"
          @complete-visit="handleCompleteVisit"
          @open-history="openHistoryDrawer"
          @open-upload-prescription="openUploadPrescriptionModal"
          @preview-record="openRecordPreview"
          @patient-updated="handlePatientUpdated"
        />
      </div>
    </div>

    <!-- 3. الدرج الجانبي المنزلق للسجل المرضي والمرفقات دون مغادرة الكشف -->
    <PatientHistoryDrawer
      v-model="isHistoryDrawerOpen"
      :patient="inConsultationVisit?.patient || null"
      :history-data="patientHistory"
      :visits="currentPatientVisits"
      :records="currentPatientMedicalRecords"
      :current-visit-id="inConsultationVisit?.id || null"
      :loading="historyLoading"
      @preview-record="openRecordPreview"
    />

    <!-- 4. نافذة التحويل السريع للمعمل / الأشعة -->
    <SendToLabModal
      v-model="isSendToLabModalOpen"
      :visit="visitForLab"
      :initial-notes="initialLabNotes"
      :loading="sendingToLab"
      @confirm="confirmSendToLab"
    />

    <!-- 5. نافذة معاينة واعتماد المرفقات الطبية (صور و PDF) -->
    <MedicalRecordPreviewModal
      v-if="isPreviewModalOpen"
      v-model="isPreviewModalOpen"
      :record="recordToPreview"
      @verified="handleRecordVerified"
    />

    <!-- 6. نافذة إرفاق روشتة أو تقرير طبي للزيارة الحالية -->
    <MedicalRecordUploadModal
      v-if="isUploadPrescriptionOpen"
      v-model="isUploadPrescriptionOpen"
      :preset-patient="inConsultationVisit?.patient || null"
      :preset-visit-id="inConsultationVisit?.id || null"
      :preset-center-id="
        inConsultationVisit?.medical_center_id || selectedShift?.medical_center_id || null
      "
      :preset-doctor-id="inConsultationVisit?.doctor_id || selectedShift?.doctor_id || null"
      preset-category="prescription"
      @saved="handlePrescriptionUploaded"
    />

    <!-- تعديل كشف من انتهى اليوم -->
    <FinishedVisitDialog :visit="finishedVisit" @close="finishedVisitId = null" />

    <!-- 7. حوار تأكيد إغلاق الوردية نهاية الدوام -->
    <AppConfirmDialog
      v-model="isCloseShiftDialogOpen"
      title="تأكيد إغلاق الوردية نهائياً"
      :message="`هل أنت متأكد من إغلاق وردية (${shiftToClose?.doctor?.full_name || ''}) بتاريخ (${shiftToClose?.shift_date || ''})؟ لن يُسمح باستدعاء مرضى جدد بعد الإغلاق، ويشترط خلو غرفة الكشف حالياً.`"
      @confirmed="confirmCloseShift"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'

import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { useClinicShiftStore } from '@/modules/clinic/stores/clinicShiftStore'
import { useVisitStore } from '@/modules/clinic/stores/visitStore'
import { usePatientStore } from '@/modules/clinic/stores/patientStore'
import { useMedicalRecordStore } from '@/modules/clinic/stores/medicalRecordStore'
import { resendUnsavedVisits } from '@/modules/clinic/composables/useVisitAutosave'

import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import MedicalRecordPreviewModal from '@/modules/clinic/views/medical-records/components/MedicalRecordPreviewModal.vue'
import MedicalRecordUploadModal from '@/modules/clinic/views/medical-records/components/MedicalRecordUploadModal.vue'
import ConsultationTopBar from './components/ConsultationTopBar.vue'
import DoctorMiniQueue from './components/DoctorMiniQueue.vue'
import FinishedVisitDialog from './components/FinishedVisitDialog.vue'
import ConsultationWorkspace from './components/ConsultationWorkspace.vue'
import PatientHistoryDrawer from './components/PatientHistoryDrawer.vue'
import SendToLabModal from './components/SendToLabModal.vue'

const POLL_INTERVAL_MS = 15000

const route = useRoute()
const router = useRouter()
const toast = useToast()

const clinicAuthStore = useClinicAuthStore()
const shiftStore = useClinicShiftStore()
const visitStore = useVisitStore()
const patientStore = usePatientStore()
const medicalRecordStore = useMedicalRecordStore()

const { openShifts, loading: shiftsLoading } = storeToRefs(shiftStore)
const {
  queueLoading,
  saving: visitSaving,
  actionLoading: visitActionLoading,
  inConsultationVisit,
  isConsultationRoomOccupied,
  activeWaitingQueue,
  pendingLabVisits,
  lateAndCompletedVisits,
} = storeToRefs(visitStore)

const { patientHistory, historyLoading, currentPatientVisits, currentPatientMedicalRecords } =
  storeToRefs(patientStore)

const { patientRecords } = storeToRefs(medicalRecordStore)

// ==========================
// المراجع والحالة المحلية
// ==========================
const workspaceRef = ref(null)

const selectedShiftId = ref(null)
const busyShiftId = ref(null)
const callingVisitId = ref(null)
const callingNext = ref(false)

const autoRefreshEnabled = ref(true)
const lastUpdatedLabel = ref('')

// الدرج الجانبي والنوافذ
const isHistoryDrawerOpen = ref(false)
const isSendToLabModalOpen = ref(false)
const visitForLab = ref(null)
const initialLabNotes = ref('')
const sendingToLab = ref(false)
const finishing = ref(false)

const isPreviewModalOpen = ref(false)
const recordToPreview = ref(null)

const isUploadPrescriptionOpen = ref(false)

const isCloseShiftDialogOpen = ref(false)
const shiftToClose = ref(null)

// ==========================
// المساعدات والحسابات
// ==========================
const getTodayDateString = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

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

const nextWaitingVisit = computed(() => activeWaitingQueue.value[0] || null)

// من انتهى كشفهم اليوم، والأحدث خروجاً أولاً
const finishedVisits = computed(() =>
  lateAndCompletedVisits.value
    .filter((visit) => visit.status === 'completed')
    .sort((a, b) => String(b.exited_at || '').localeCompare(String(a.exited_at || ''))),
)
const finishedVisitId = ref(null)
const finishedVisit = computed(
  () => finishedVisits.value.find((visit) => visit.id === finishedVisitId.value) || null,
)

const lastVisit = computed(
  () =>
    currentPatientVisits.value.find(
      (visit) =>
        visit.status === 'completed' &&
        Number(visit.id) !== Number(inConsultationVisit.value?.id) &&
        Number(visit.patient_id) === Number(inConsultationVisit.value?.patient_id),
    ) || null,
)

const historySummaryCount = computed(
  () => currentPatientVisits.value.length + currentPatientMedicalRecords.value.length,
)

const pendingPatientRecordsCount = computed(
  () =>
    currentPatientMedicalRecords.value.filter((r) => r.verification_status === 'pending').length,
)

const hasAnyOverlayOpen = computed(
  () =>
    isHistoryDrawerOpen.value ||
    isSendToLabModalOpen.value ||
    isPreviewModalOpen.value ||
    isUploadPrescriptionOpen.value ||
    isCloseShiftDialogOpen.value,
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
// تحميل السجل المرضي ومرفقات الزيارة الحالية تلقائياً
// ==========================
const loadActiveConsultationContext = async (visitObj) => {
  if (!visitObj?.id || !visitObj?.patient_id) {
    patientStore.clearPatientHistory()
    medicalRecordStore.clearPatientRecords()
    return
  }

  await Promise.allSettled([
    patientStore.fetchPatientHistory(visitObj.patient_id),
    medicalRecordStore.fetchPatientOrVisitRecords({ visit_id: visitObj.id }),
  ])
}

watch(
  () => [inConsultationVisit.value?.id, inConsultationVisit.value?.clinic_shift_id],
  async ([newVisitId, newShiftId], [oldVisitId, oldShiftId]) => {
    if (newVisitId === oldVisitId) return
    // الاستقبال أدخل التالي والطبيب ما زال يختار: ننبهه حتى لا يسجل على المريض الخطأ
    if (
      newVisitId &&
      oldVisitId &&
      newShiftId === oldShiftId &&
      !finishing.value &&
      !callingNext.value
    ) {
      toast.warning(
        `دخل المريض التالي: ${inConsultationVisit.value.patient?.full_name || ''}. السابق محفوظ في «انتهوا اليوم».`,
        { timeout: 10000 },
      )
    }
    isHistoryDrawerOpen.value = false
    if (inConsultationVisit.value) {
      await loadActiveConsultationContext(inConsultationVisit.value)
    } else {
      patientStore.clearPatientHistory()
      medicalRecordStore.clearPatientRecords()
    }
  },
)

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
      toast.error(extractErrorMessage(err, visitStore.error || 'تعذر تحميل طابور العيادة.'))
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

  // إذا كان المستخدم طبيباً، نفلتر الورديات بملفه الطبي تلقائياً دون أي خطوة إضافية
  if (clinicAuthStore.isDoctor && clinicAuthStore.doctorProfile?.id) {
    params.doctor_id = Number(clinicAuthStore.doctorProfile.id)
  }

  try {
    await shiftStore.fetchOpenShifts(params)
    const chosen = pickBestShift(preferredShiftId)
    if (chosen) {
      await loadShiftQueue({ silent })
      if (inConsultationVisit.value) {
        await loadActiveConsultationContext(inConsultationVisit.value)
      }
    }
  } catch (err) {
    if (!silent) {
      toast.error(extractErrorMessage(err, shiftStore.error || 'تعذر تحميل ورديات العيادة.'))
    }
  }
}

// ==========================
// التحديث التلقائي الصامت كل 15 ثانية
// ==========================
let pollTimer = null

const runSilentPoll = async () => {
  if (
    !autoRefreshEnabled.value ||
    document.hidden ||
    selectedShiftId.value === null ||
    hasAnyOverlayOpen.value ||
    callingNext.value ||
    busyShiftId.value !== null ||
    visitSaving.value ||
    visitActionLoading.value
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
// التهيئة ومراقبة تغيير المركز أو الرابط
// ==========================
onMounted(async () => {
  if (!clinicAuthStore.clinicContext) {
    try {
      await clinicAuthStore.fetchMe()
    } catch {
      // المتابعة بالبيانات المخزنة محلياً إن وجدت
    }
  }

  const queryShiftId = route.query.shift_id ? Number(route.query.shift_id) : null
  await loadOpenShiftsAndQueue({ preferredShiftId: queryShiftId })

  resendUnsavedVisits(inConsultationVisit.value?.id)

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
    await loadOpenShiftsAndQueue()
  },
)

// ==========================
// أحداث الشريط العلوي والوردية
// ==========================
const handleSelectShift = async (shift) => {
  if (!shift || Number(shift.id) === Number(selectedShiftId.value)) return
  selectedShiftId.value = Number(shift.id)
  await loadShiftQueue()
}

const handleChangeCenter = (centerId) => {
  clinicAuthStore.setActiveCenter(centerId)
}

const handleManualRefresh = async () => {
  await loadOpenShiftsAndQueue({ preferredShiftId: selectedShiftId.value })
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
        ? 'تم استئناف الوردية بنجاح.'
        : 'تم بدء الوردية واستقبال المرضى بنجاح.',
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
    toast.success('تم إيقاف الوردية مؤقتاً للاستراحة.')
  } catch (err) {
    toast.error(extractErrorMessage(err, shiftStore.error || 'تعذر إيقاف الوردية مؤقتاً.'))
  } finally {
    busyShiftId.value = null
  }
}

const openCloseShiftDialog = (shift) => {
  if (!shift) return
  if (isConsultationRoomOccupied.value) {
    toast.warning(
      'يوجد مريض داخل غرفة الكشف حالياً — أنهِ زيارته أو حوّله للمعمل قبل إغلاق الوردية.',
    )
    return
  }
  shiftToClose.value = shift
  isCloseShiftDialogOpen.value = true
}

const confirmCloseShift = async () => {
  const target = shiftToClose.value
  shiftToClose.value = null
  isCloseShiftDialogOpen.value = false
  if (!target || busyShiftId.value !== null) return

  busyShiftId.value = target.id
  try {
    await shiftStore.closeShift(target.id)
    toast.success('تم إغلاق الوردية نهائياً.')
    selectedShiftId.value = null
    visitStore.clearQueueVisits()
    await loadOpenShiftsAndQueue()
  } catch (err) {
    toast.error(extractErrorMessage(err, shiftStore.error || 'تعذر إغلاق الوردية.'))
  } finally {
    busyShiftId.value = null
  }
}

// ==========================
// استدعاء المريض التالي أو مريض محدد من الطابور
// ==========================
const handleCallNext = async (targetVisit) => {
  const visitToCall = targetVisit || nextWaitingVisit.value
  if (!visitToCall || callingNext.value) return

  callingNext.value = true
  callingVisitId.value = visitToCall.id
  try {
    const wasScheduledShift = selectedShift.value?.status === 'scheduled'
    await visitStore.callNextVisit(visitToCall.id)
    toast.success(
      `تم استدعاء المريض (${visitToCall.patient?.full_name || ''}) — رقم ${visitToCall.queue_number}`,
    )
    await loadShiftQueue({ silent: true })

    if (wasScheduledShift) {
      await loadOpenShiftsAndQueue({ preferredShiftId: selectedShiftId.value, silent: true })
    }
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر استدعاء المريض للدخول.'))
  } finally {
    callingNext.value = false
    callingVisitId.value = null
  }
}

// ==========================
// التحويل للمعمل + إنهاء الكشف
// ==========================
const openSendToLabModal = ({ visit, currentDoctorNotes }) => {
  visitForLab.value = visit
  initialLabNotes.value = currentDoctorNotes || ''
  isSendToLabModalOpen.value = true
}

const confirmSendToLab = async ({ visit, doctorNotes }) => {
  if (!visit?.id || sendingToLab.value) return
  sendingToLab.value = true
  const unsaved = await workspaceRef.value.takeUnsaved()
  try {
    // ما لم يُحفظ بعد يُحفظ قبل خروج المريض، والملاحظات كما كُتبت في نافذة التحويل
    if (Object.keys(unsaved.payload).length > 0) {
      await visitStore.updateVisit(visit.id, unsaved.payload)
    }
    await visitStore.sendVisitToLab(visit.id, doctorNotes)
    unsaved.done()

    toast.success(`تم تحويل (${visit.patient?.full_name || ''}) إلى المعمل — الغرفة جاهزة للتالي.`)
    isSendToLabModalOpen.value = false
    visitForLab.value = null

    await loadShiftQueue({ silent: true })
  } catch (err) {
    unsaved.release()
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر تحويل المريض إلى المعمل.'))
  } finally {
    sendingToLab.value = false
  }
}

const handleCompleteVisit = async ({ visit, callNext }) => {
  if (!visit?.id || finishing.value) return
  finishing.value = true
  const unsaved = await workspaceRef.value.takeUnsaved()

  try {
    await visitStore.completeVisit(visit.id, unsaved.payload)
    unsaved.done()
  } catch (err) {
    // قد يكون الاستقبال أنهاها قبله: ما كتبه الطبيب يُحفظ في الزيارة على كل حال
    await unsaved.release()
    await loadShiftQueue({ silent: true })
    finishing.value = false
    toast.error(extractErrorMessage(err, visitStore.error || 'تعذر إنهاء الكشف واعتماد الزيارة.'))
    return
  }

  try {
    if (callNext && nextWaitingVisit.value) {
      const { called } = await visitStore.advanceQueue(selectedShiftId.value, null)
      toast.success(`دخل التالي: ${called?.patient?.full_name || ''}`)
    } else {
      toast.success(`انتهى كشف (${visit.patient?.full_name || ''}).`)
    }
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'انتهى الكشف، وتعذر استدعاء التالي.'))
  } finally {
    await loadShiftQueue({ silent: true })
    finishing.value = false
  }
}

// ==========================
// الدرج الجانبي ومعاينة/رفع المرفقات وتحديث ملف المريض
// ==========================
const openHistoryDrawer = async () => {
  isHistoryDrawerOpen.value = true
  if (inConsultationVisit.value?.patient_id && !patientHistory.value) {
    await loadActiveConsultationContext(inConsultationVisit.value)
  }
}

const openRecordPreview = (record) => {
  if (!record) return
  recordToPreview.value = record
  isPreviewModalOpen.value = true
}

const handleRecordVerified = async () => {
  if (inConsultationVisit.value) {
    await loadActiveConsultationContext(inConsultationVisit.value)
  }
}

const openUploadPrescriptionModal = () => {
  if (!inConsultationVisit.value) return
  isUploadPrescriptionOpen.value = true
}

const handlePrescriptionUploaded = async () => {
  if (inConsultationVisit.value) {
    await Promise.allSettled([
      loadActiveConsultationContext(inConsultationVisit.value),
      loadShiftQueue({ silent: true }),
    ])
  }
}

const handlePatientUpdated = async () => {
  if (inConsultationVisit.value) {
    await Promise.allSettled([
      loadShiftQueue({ silent: true }),
      loadActiveConsultationContext(inConsultationVisit.value),
    ])
  }
}
</script>
