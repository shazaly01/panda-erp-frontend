// src/modules/clinic/stores/visitStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import visitService from '../services/visit.service'
import clinicShiftService from '../services/clinicShift.service'

export const useVisitStore = defineStore('clinicVisit', () => {
  // ==========================
  // 1. State
  // ==========================
  const visits = ref([])
  const queueVisits = ref([])
  const missingCardVisits = ref([])
  const currentVisit = ref(null)
  const pagination = ref(null)
  const loading = ref(false)
  const queueLoading = ref(false)
  const saving = ref(false)
  const actionLoading = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Getters (مقسمة حسب تبويبات شاشة الاستقبال وعيادة الطبيب)
  // ==========================

  // المريض الموجود حالياً داخل غرفة الكشف
  const inConsultationVisit = computed(
    () => queueVisits.value.find((visit) => visit.status === 'in_consultation') || null,
  )

  // هل غرفة الطبيب مشغولة حالياً بمريض؟
  const isConsultationRoomOccupied = computed(() => Boolean(inConsultationVisit.value))

  // الطابور النشط (المنتظرون + العائدون من المعمل بأولوية المراجعة)
  const activeWaitingQueue = computed(() =>
    queueVisits.value.filter(
      (visit) => visit.status === 'waiting' || visit.status === 'ready_for_review',
    ),
  )

  // الحجوزات المسبقة التي لم تسجل حضورها بعد (تظهر في تبويب حجوزات مسبقة بالاستقبال)
  const preBookedVisits = computed(() =>
    queueVisits.value.filter((visit) => visit.status === 'booked' || visit.status === 'confirmed'),
  )

  // المرضى المحوّلون للمعمل وبانتظار رفع النتائج (تبويب في المعمل)
  const pendingLabVisits = computed(() =>
    queueVisits.value.filter((visit) => visit.status === 'pending_lab'),
  )

  // المتأخرون والمكتملون في الوردية الحالية (تبويب متأخرون ومكتملون)
  const lateAndCompletedVisits = computed(() =>
    queueVisits.value.filter(
      (visit) => visit.status === 'skipped_late' || visit.status === 'completed',
    ),
  )

  // عدادات الحالة الفورية لشريط الاستقبال العلوي
  const queueCounters = computed(() => {
    const counters = {
      waiting: 0,
      ready_for_review: 0,
      in_consultation: 0,
      pending_lab: 0,
      completed: 0,
      pre_booked: 0,
      skipped_late: 0,
      cancelled: 0,
    }

    queueVisits.value.forEach((visit) => {
      if (visit.status === 'waiting') counters.waiting += 1
      else if (visit.status === 'ready_for_review') counters.ready_for_review += 1
      else if (visit.status === 'in_consultation') counters.in_consultation += 1
      else if (visit.status === 'pending_lab') counters.pending_lab += 1
      else if (visit.status === 'completed') counters.completed += 1
      else if (visit.status === 'booked' || visit.status === 'confirmed') counters.pre_booked += 1
      else if (visit.status === 'skipped_late') counters.skipped_late += 1
      else if (visit.status === 'cancelled' || visit.status === 'no_show') counters.cancelled += 1
    })

    return counters
  })

  // ==========================
  // 3. Helpers
  // ==========================
  const upsertInList = (listRef, item) => {
    if (!item || item.id === undefined || item.id === null) return
    const index = listRef.value.findIndex((entry) => Number(entry.id) === Number(item.id))
    if (index !== -1) {
      listRef.value[index] = {
        ...listRef.value[index],
        ...item,
      }
    }
  }

  const syncVisitAcrossLists = (visitItem) => {
    if (!visitItem || visitItem.id === undefined || visitItem.id === null) return

    upsertInList(visits, visitItem)
    upsertInList(queueVisits, visitItem)

    if (currentVisit.value && Number(currentVisit.value.id) === Number(visitItem.id)) {
      currentVisit.value = {
        ...currentVisit.value,
        ...visitItem,
      }
    }
  }

  // ==========================
  // 4. Actions
  // ==========================

  // جلب قائمة الزيارات العامة (مع الفلترة والترقيم)
  async function fetchVisits(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await visitService.get(params)
      const data = response.data?.data ?? response.data

      visits.value = Array.isArray(data) ? data : []
      pagination.value = response.data?.meta || response.data?.pagination || null

      return visits.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل سجل الزيارات'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب طابور الوردية مرتباً حسب أولوية الدخول من الباك إند (ordered_queue=1)
  async function fetchShiftQueue(params = {}, { silent = false } = {}) {
    if (!silent) {
      queueLoading.value = true
    }
    error.value = null
    try {
      const response = await visitService.get({
        all: 1,
        ordered_queue: 1,
        ...params,
      })
      const data = response.data?.data ?? response.data

      queueVisits.value = Array.isArray(data) ? data : []
      return queueVisits.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل طابور الزيارات'
      throw err
    } finally {
      if (!silent) {
        queueLoading.value = false
      }
    }
  }

  // جلب تفاصيل زيارة محددة
  async function fetchVisit(id) {
    loading.value = true
    error.value = null
    try {
      const response = await visitService.find(id)
      const data = response.data?.data ?? response.data

      currentVisit.value = data || null
      syncVisitAcrossLists(data)

      return currentVisit.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل تفاصيل الزيارة'
      throw err
    } finally {
      loading.value = false
    }
  }

  // تسجيل حجز جديد وإصدار رقم الدور
  async function createVisit(payload) {
    saving.value = true
    error.value = null
    try {
      const response = await visitService.create(payload)
      const created = response.data?.data ?? response.data

      if (created) {
        visits.value = [created, ...visits.value]
        queueVisits.value = [...queueVisits.value, created]
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تسجيل الحجز وإصدار رقم الدور'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تحديث بيانات الزيارة أو حفظ مسودة الكشف الطبي
  async function updateVisit(id, payload) {
    saving.value = true
    error.value = null
    try {
      const response = await visitService.update(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncVisitAcrossLists(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل حفظ بيانات الزيارة'
      throw err
    } finally {
      saving.value = false
    }
  }

  // حفظ تلقائي أثناء الكشف: لا يوقف أزرار الشاشة ولا تحديث الطابور
  async function autosaveVisit(id, payload) {
    const response = await visitService.update(id, payload)
    const updated = response.data?.data ?? response.data
    syncVisitAcrossLists(updated)
    return updated
  }

  // تأكيد الحجز المسبق
  async function confirmVisit(id) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await visitService.confirm(id)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncVisitAcrossLists(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تأكيد الحجز'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // تسجيل حضور المريض وإدخاله لطابور الانتظار
  async function checkInVisit(id) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await visitService.checkIn(id)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncVisitAcrossLists(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تسجيل حضور المريض'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // استدعاء المريض للدخول إلى غرفة الكشف
  async function callNextVisit(id) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await visitService.callNext(id)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncVisitAcrossLists(updated)
        currentVisit.value = updated
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل استدعاء المريض لغرفة الكشف'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // «التالي»: ينهي زيارة من في الغرفة ويستدعي من بعده، ويعيد { finished, called }
  async function advanceQueue(shiftId, currentVisitId = null) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await clinicShiftService.next(shiftId, currentVisitId)
      const { finished = null, called = null } = response.data?.data || {}

      syncVisitAcrossLists(finished)
      syncVisitAcrossLists(called)

      return { finished, called }
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل استدعاء المريض التالي'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // الزيارات المنتهية التي لم تُرفع صورة كرتها، والأحدث خروجاً أولاً
  async function fetchMissingCards(params = {}) {
    const response = await visitService.get({ all: 1, missing_card: 1, ...params })
    const data = response.data?.data ?? response.data
    const list = Array.isArray(data) ? data : []

    missingCardVisits.value = [...list].sort((a, b) =>
      String(b.exited_at || '').localeCompare(String(a.exited_at || '')),
    )
    return missingCardVisits.value
  }

  // تحويل المريض إلى المعمل / الأشعة
  async function sendVisitToLab(id, doctorNotes = null) {
    actionLoading.value = true
    error.value = null
    try {
      const payload = doctorNotes !== null ? { doctor_notes: doctorNotes } : {}
      const response = await visitService.sendToLab(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncVisitAcrossLists(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحويل المريض إلى المعمل'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // إرجاع المريض من المعمل بأولوية المراجعة إلى طابور الطبيب
  async function markVisitReadyForReview(id) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await visitService.readyForReview(id)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncVisitAcrossLists(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إرجاع المريض بأولوية المراجعة للطبيب'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // تأجيل دور المريض كمتأخر
  async function skipLateVisit(id) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await visitService.skipLate(id)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncVisitAcrossLists(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تأجيل دور المريض كمتأخر'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // إنهاء الكشف واعتماد الزيارة
  async function completeVisit(id, payload = {}) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await visitService.complete(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncVisitAcrossLists(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إنهاء الكشف واعتماد الزيارة'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // إلغاء الزيارة
  async function cancelVisit(id, cancelledReason = null) {
    actionLoading.value = true
    error.value = null
    try {
      const payload = cancelledReason !== null ? { cancelled_reason: cancelledReason } : {}
      const response = await visitService.cancel(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncVisitAcrossLists(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إلغاء الزيارة'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // تحديث ترتيب المريض في الطابور
  async function reorderVisit(id, sortOrder) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await visitService.reorder(id, sortOrder)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncVisitAcrossLists(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إعادة ترتيب الطابور'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // تنظيف البيانات المؤقتة
  function clearCurrentVisit() {
    currentVisit.value = null
  }

  function clearQueueVisits() {
    queueVisits.value = []
  }

  return {
    visits,
    queueVisits,
    missingCardVisits,
    currentVisit,
    pagination,
    loading,
    queueLoading,
    saving,
    actionLoading,
    error,
    inConsultationVisit,
    isConsultationRoomOccupied,
    activeWaitingQueue,
    preBookedVisits,
    pendingLabVisits,
    lateAndCompletedVisits,
    queueCounters,
    fetchVisits,
    fetchShiftQueue,
    fetchVisit,
    createVisit,
    updateVisit,
    autosaveVisit,
    confirmVisit,
    checkInVisit,
    callNextVisit,
    advanceQueue,
    fetchMissingCards,
    sendVisitToLab,
    markVisitReadyForReview,
    skipLateVisit,
    completeVisit,
    cancelVisit,
    reorderVisit,
    clearCurrentVisit,
    clearQueueVisits,
  }
})
