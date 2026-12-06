// src/modules/sales/stores/posTerminalStore.js
import { defineStore } from 'pinia'
import { ref } from 'vue'
import posTerminalService from '../services/posTerminal.service'
import { useAuthStore } from '@/stores/authStore'

export const usePosTerminalStore = defineStore('salesPosTerminal', () => {
  // ==========================
  // 1. State
  // ==========================
  const terminals = ref([])
  const availableTerminals = ref([])
  const defaultTerminalId = ref(null)
  const pagination = ref(null)
  const currentTerminal = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const validationErrors = ref(null)

  // ==========================
  // 2. Helpers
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
  // 3. Actions
  // ==========================

  /**
   * جلب قائمة نقاط البيع لشاشة الإدارة مع الترقيم والفلترة
   */
  async function fetchTerminals(page = 1, filters = {}) {
    loading.value = true
    error.value = null
    const cleaned = cleanFilters(filters)

    try {
      const response = await posTerminalService.get({ page, ...cleaned })
      terminals.value = response.data?.data || []
      pagination.value = response.data?.meta || null
      return terminals.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل في تحميل قائمة نقاط البيع.'
      terminals.value = []
      pagination.value = null
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * جلب نقاط البيع النشطة والمصرّح بها للمستخدم الحالي (تُستخدم عند فتح الوردية)
   */
  async function fetchAvailableTerminals(params = {}) {
    loading.value = true
    error.value = null
    const cleaned = cleanFilters(params)

    try {
      const response = await posTerminalService.getAvailable(cleaned)
      availableTerminals.value = response.data?.data || []

      const serverDefaultId = response.data?.meta?.default_pos_terminal_id ?? null
      defaultTerminalId.value = serverDefaultId ? Number(serverDefaultId) : null

      // مزامنة القيمة الحية مع جلسة المستخدم المحلية إن اختلفت
      const authStore = useAuthStore()
      if (authStore.user && authStore.user.default_pos_terminal_id !== defaultTerminalId.value) {
        authStore.user = {
          ...authStore.user,
          default_pos_terminal_id: defaultTerminalId.value,
        }
        localStorage.setItem('user', JSON.stringify(authStore.user))
      }

      return availableTerminals.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل في تحميل نقاط البيع المتاحة.'
      availableTerminals.value = []
      defaultTerminalId.value = null
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * جلب تفاصيل نقطة بيع محددة
   */
  async function fetchTerminal(id) {
    loading.value = true
    error.value = null
    currentTerminal.value = null

    try {
      const response = await posTerminalService.find(id)
      currentTerminal.value = response.data?.data || null
      return currentTerminal.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل في تحميل بيانات نقطة البيع.'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * إنشاء نقطة بيع جديدة
   */
  async function createTerminal(payload) {
    loading.value = true
    error.value = null
    validationErrors.value = null

    try {
      const response = await posTerminalService.create(payload)
      currentTerminal.value = response.data?.data || null
      return response.data
    } catch (err) {
      if (err.response?.status === 422) {
        validationErrors.value = err.response.data?.errors || null
      }
      error.value = err.response?.data?.message || 'فشل في إضافة نقطة البيع.'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * تحديث بيانات نقطة بيع موجودة
   */
  async function updateTerminal(id, payload) {
    loading.value = true
    error.value = null
    validationErrors.value = null

    try {
      const response = await posTerminalService.update(id, payload)
      const updated = response.data?.data || null
      currentTerminal.value = updated

      if (updated) {
        const index = terminals.value.findIndex((item) => item.id === id)
        if (index !== -1) {
          terminals.value[index] = updated
        }
      }

      return response.data
    } catch (err) {
      if (err.response?.status === 422) {
        validationErrors.value = err.response.data?.errors || null
      }
      error.value = err.response?.data?.message || 'فشل في تحديث بيانات نقطة البيع.'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * حذف نقطة بيع (مع التقاط رسالة المنع 422 إذا ارتبطت بورديات سابقة)
   */
  async function deleteTerminal(id) {
    loading.value = true
    error.value = null

    try {
      const response = await posTerminalService.delete(id)
      if (currentTerminal.value?.id === id) {
        currentTerminal.value = null
      }
      terminals.value = terminals.value.filter((item) => item.id !== id)
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل في حذف نقطة البيع.'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  function resetValidationErrors() {
    validationErrors.value = null
  }

  function resetCurrentTerminal() {
    currentTerminal.value = null
  }

  function resetStore() {
    terminals.value = []
    availableTerminals.value = []
    defaultTerminalId.value = null
    pagination.value = null
    currentTerminal.value = null
    error.value = null
    validationErrors.value = null
  }

  return {
    terminals,
    availableTerminals,
    defaultTerminalId,
    pagination,
    currentTerminal,
    loading,
    error,
    validationErrors,
    fetchTerminals,
    fetchAvailableTerminals,
    fetchTerminal,
    createTerminal,
    updateTerminal,
    deleteTerminal,
    resetValidationErrors,
    resetCurrentTerminal,
    resetStore,
  }
})
