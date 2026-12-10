// src/modules/clinic/stores/clinicShiftStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import clinicShiftService from '../services/clinicShift.service'

const OPEN_SHIFT_STATUSES = new Set(['scheduled', 'active', 'paused'])

export const useClinicShiftStore = defineStore('clinicShift', () => {
  // ==========================
  // 1. State
  // ==========================
  const shifts = ref([])
  const openShifts = ref([])
  const currentShift = ref(null)
  const pagination = ref(null)
  const loading = ref(false)
  const saving = ref(false)
  const actionLoading = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Getters
  // ==========================
  const activeShifts = computed(() => shifts.value.filter((shift) => shift.status === 'active'))

  const pausedShifts = computed(() => shifts.value.filter((shift) => shift.status === 'paused'))

  const scheduledShifts = computed(() =>
    shifts.value.filter((shift) => shift.status === 'scheduled'),
  )

  const closedShifts = computed(() => shifts.value.filter((shift) => shift.status === 'closed'))

  const currentShiftVisits = computed(() =>
    Array.isArray(currentShift.value?.visits) ? currentShift.value.visits : [],
  )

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

  const syncShiftAcrossCollections = (shiftItem) => {
    if (!shiftItem || shiftItem.id === undefined || shiftItem.id === null) return

    upsertInList(shifts, shiftItem)

    if (OPEN_SHIFT_STATUSES.has(shiftItem.status)) {
      const existsInOpen = openShifts.value.some(
        (entry) => Number(entry.id) === Number(shiftItem.id),
      )
      if (existsInOpen) {
        upsertInList(openShifts, shiftItem)
      }
    } else {
      openShifts.value = openShifts.value.filter(
        (entry) => Number(entry.id) !== Number(shiftItem.id),
      )
    }

    if (currentShift.value && Number(currentShift.value.id) === Number(shiftItem.id)) {
      currentShift.value = {
        ...currentShift.value,
        ...shiftItem,
      }
    }
  }

  // ==========================
  // 4. Actions
  // ==========================

  // جلب قائمة الورديات للشاشة الرئيسية (مع الفلترة والترقيم)
  async function fetchShifts(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await clinicShiftService.get(params)
      const data = response.data?.data ?? response.data

      shifts.value = Array.isArray(data) ? data : []
      pagination.value = response.data?.meta || response.data?.pagination || null

      return shifts.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل ورديات العيادات'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب الورديات المفتوحة/المتاحة فقط بدون ترقيم (لشريط اختيار الوردية في الاستقبال وعيادة الطبيب)
  async function fetchOpenShifts(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await clinicShiftService.get({
        all: 1,
        open_only: 1,
        ...params,
      })
      const data = response.data?.data ?? response.data

      openShifts.value = Array.isArray(data) ? data : []
      return openShifts.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل الورديات المفتوحة'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب تفاصيل وردية محددة مع طابور الزيارات المرتبط بها
  async function fetchShift(id) {
    loading.value = true
    error.value = null
    try {
      const response = await clinicShiftService.find(id)
      const data = response.data?.data ?? response.data

      currentShift.value = data || null
      syncShiftAcrossCollections(data)

      return currentShift.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل تفاصيل الوردية'
      throw err
    } finally {
      loading.value = false
    }
  }

  // إنشاء وردية عيادة جديدة
  async function createShift(payload) {
    saving.value = true
    error.value = null
    try {
      const response = await clinicShiftService.create(payload)
      const created = response.data?.data ?? response.data

      if (created) {
        shifts.value = [created, ...shifts.value]
        if (OPEN_SHIFT_STATUSES.has(created.status)) {
          openShifts.value = [created, ...openShifts.value]
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إنشاء وردية العيادة'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تحديث بيانات وردية قائمة
  async function updateShift(id, payload) {
    saving.value = true
    error.value = null
    try {
      const response = await clinicShiftService.update(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncShiftAcrossCollections(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحديث بيانات الوردية'
      throw err
    } finally {
      saving.value = false
    }
  }

  // فتح وبدء الوردية
  async function openShift(id) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await clinicShiftService.open(id)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncShiftAcrossCollections(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل فتح وردية العيادة'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // إيقاف الوردية مؤقتاً
  async function pauseShift(id) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await clinicShiftService.pause(id)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncShiftAcrossCollections(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إيقاف وردية العيادة مؤقتاً'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // إغلاق الوردية نهائياً
  async function closeShift(id) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await clinicShiftService.close(id)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncShiftAcrossCollections(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إغلاق وردية العيادة'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // تنظيف الوردية المحددة حالياً
  function clearCurrentShift() {
    currentShift.value = null
  }

  return {
    shifts,
    openShifts,
    currentShift,
    pagination,
    loading,
    saving,
    actionLoading,
    error,
    activeShifts,
    pausedShifts,
    scheduledShifts,
    closedShifts,
    currentShiftVisits,
    fetchShifts,
    fetchOpenShifts,
    fetchShift,
    createShift,
    updateShift,
    openShift,
    pauseShift,
    closeShift,
    clearCurrentShift,
  }
})
