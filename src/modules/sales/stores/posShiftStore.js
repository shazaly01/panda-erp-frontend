// src/modules/sales/stores/posShiftStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import posShiftService from '../services/posShift.service'

export const usePosShiftStore = defineStore('salesPosShift', () => {
  // ==========================
  // 1. State
  // ==========================
  const shifts = ref([])
  const pagination = ref(null)
  const currentShift = ref(null)
  const selectedShift = ref(null)
  const reconcileSummary = ref(null)

  const loading = ref(false)
  const submitting = ref(false)
  const error = ref(null)
  const validationErrors = ref(null)
  const hasCheckedCurrentShift = ref(false)

  // ==========================
  // 2. Getters
  // ==========================
  const hasOpenShift = computed(() =>
    Boolean(currentShift.value && currentShift.value.status === 'open'),
  )

  const activeTerminal = computed(() => currentShift.value?.terminal || null)

  // ==========================
  // 3. Helpers
  // ==========================
  function cleanFilters(filters = {}) {
    return Object.keys(filters).reduce((acc, key) => {
      const value = filters[key]
      if (value !== null && value !== undefined && value !== '') {
        acc[key] = value
      }
      return acc
    }, {})
  }

  // ==========================
  // 4. Actions
  // ==========================

  /**
   * جلب سجل الورديات لشاشة الإدارة والمتابعة مع الترقيم والفلترة
   */
  async function fetchShifts(page = 1, filters = {}) {
    loading.value = true
    error.value = null
    const cleaned = cleanFilters(filters)

    try {
      const response = await posShiftService.get({ page, ...cleaned })
      shifts.value = response.data?.data || []
      pagination.value = response.data?.meta || null
      return shifts.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل في تحميل سجل الورديات.'
      shifts.value = []
      pagination.value = null
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * التحقق من وجود وردية مفتوحة حالياً للمستخدم المسجّل
   */
  async function fetchCurrentShift(params = {}) {
    loading.value = true
    error.value = null
    const cleaned = cleanFilters(params)

    try {
      const response = await posShiftService.getCurrent(cleaned)
      const shiftData = response.data?.data || null
      currentShift.value = shiftData
      hasCheckedCurrentShift.value = true
      return shiftData
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل في التحقق من الوردية الحالية.'
      currentShift.value = null
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * فتح وردية جديدة على نقطة بيع محددة
   */
  async function openShift(payload) {
    submitting.value = true
    error.value = null
    validationErrors.value = null

    try {
      const response = await posShiftService.open(payload)
      const openedShift = response.data?.data || null
      currentShift.value = openedShift
      hasCheckedCurrentShift.value = true
      return openedShift
    } catch (err) {
      if (err.response?.status === 422) {
        validationErrors.value = err.response.data?.errors || null
      }
      error.value = err.response?.data?.message || 'فشل في فتح الوردية.'
      console.error(err)
      throw err
    } finally {
      submitting.value = false
    }
  }

  /**
   * جلب تفاصيل وردية محددة
   */
  async function fetchShift(id) {
    loading.value = true
    error.value = null
    selectedShift.value = null

    try {
      const response = await posShiftService.find(id)
      selectedShift.value = response.data?.data || null
      return selectedShift.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل في تحميل تفاصيل الوردية.'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * استخراج ملخص مطابقة مبالغ الوردية قبل الإغلاق
   */
  async function reconcileShift(id) {
    loading.value = true
    error.value = null
    reconcileSummary.value = null

    try {
      const response = await posShiftService.reconcile(id)
      reconcileSummary.value = response.data?.data || null
      return reconcileSummary.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل في استخراج ملخص مطابقة الوردية.'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * إغلاق الوردية وتسجيل النقد الفعلي بالدرج
   */
  async function closeShift(id, payload) {
    submitting.value = true
    error.value = null
    validationErrors.value = null

    try {
      const response = await posShiftService.close(id, payload)
      const closedShift = response.data?.data || null

      if (currentShift.value?.id === id) {
        currentShift.value = null
      }

      if (closedShift) {
        selectedShift.value = closedShift
        const index = shifts.value.findIndex((item) => item.id === id)
        if (index !== -1) {
          shifts.value[index] = closedShift
        }
      }

      reconcileSummary.value = null
      return closedShift
    } catch (err) {
      if (err.response?.status === 422) {
        validationErrors.value = err.response.data?.errors || null
      }
      error.value = err.response?.data?.message || 'فشل في إغلاق الوردية.'
      console.error(err)
      throw err
    } finally {
      submitting.value = false
    }
  }

  function resetValidationErrors() {
    validationErrors.value = null
  }

  function clearReconcileSummary() {
    reconcileSummary.value = null
  }

  function resetStore() {
    shifts.value = []
    pagination.value = null
    currentShift.value = null
    selectedShift.value = null
    reconcileSummary.value = null
    error.value = null
    validationErrors.value = null
    hasCheckedCurrentShift.value = false
  }

  return {
    // State
    shifts,
    pagination,
    currentShift,
    selectedShift,
    reconcileSummary,
    loading,
    submitting,
    error,
    validationErrors,
    hasCheckedCurrentShift,

    // Getters
    hasOpenShift,
    activeTerminal,

    // Actions
    fetchShifts,
    fetchCurrentShift,
    openShift,
    fetchShift,
    reconcileShift,
    closeShift,
    resetValidationErrors,
    clearReconcileSummary,
    resetStore,
  }
})
