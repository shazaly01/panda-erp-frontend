// src/modules/clinic/stores/medicalCenterStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import medicalCenterService from '../services/medicalCenter.service'

export const useMedicalCenterStore = defineStore('clinicMedicalCenter', () => {
  // ==========================
  // 1. State
  // ==========================
  const centers = ref([])
  const allCenters = ref([])
  const currentCenter = ref(null)
  const pagination = ref(null)
  const loading = ref(false)
  const saving = ref(false)
  const staffLoading = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Getters
  // ==========================
  const activeCenters = computed(() => {
    const source = allCenters.value.length > 0 ? allCenters.value : centers.value
    return source.filter((center) => Boolean(center.is_active))
  })

  const currentCenterStaff = computed(() =>
    Array.isArray(currentCenter.value?.staff) ? currentCenter.value.staff : [],
  )

  const currentCenterDoctors = computed(() =>
    Array.isArray(currentCenter.value?.doctors) ? currentCenter.value.doctors : [],
  )

  const currentCenterSchedules = computed(() =>
    Array.isArray(currentCenter.value?.schedules) ? currentCenter.value.schedules : [],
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

  const removeFromList = (listRef, id) => {
    listRef.value = listRef.value.filter((entry) => Number(entry.id) !== Number(id))
  }

  // ==========================
  // 4. Actions
  // ==========================

  // جلب قائمة المراكز الصحية للجدول الرئيسي (مع التصفية والترقيم)
  async function fetchCenters(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await medicalCenterService.get(params)
      const data = response.data?.data ?? response.data

      centers.value = Array.isArray(data) ? data : []
      pagination.value = response.data?.meta || response.data?.pagination || null

      return centers.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل المراكز الصحية'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب جميع المراكز الصحية بدون ترقيم صفحات (للقوائم المنسدلة والفلاتر)
  async function fetchAllCenters(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await medicalCenterService.get({ all: 1, ...params })
      const data = response.data?.data ?? response.data

      allCenters.value = Array.isArray(data) ? data : []
      return allCenters.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل قائمة المراكز الصحية'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب تفاصيل مركز صحي واحد مع الطاقم والأطباء وجداول الدوام
  async function fetchCenter(id) {
    loading.value = true
    error.value = null
    try {
      const response = await medicalCenterService.find(id)
      const data = response.data?.data ?? response.data

      currentCenter.value = data || null
      upsertInList(centers, data)
      upsertInList(allCenters, data)

      return currentCenter.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل تفاصيل المركز الصحي'
      throw err
    } finally {
      loading.value = false
    }
  }

  // إضافة مركز صحي جديد
  async function createCenter(payload) {
    saving.value = true
    error.value = null
    try {
      const response = await medicalCenterService.create(payload)
      const created = response.data?.data ?? response.data

      if (created) {
        centers.value = [created, ...centers.value]
        if (allCenters.value.length > 0) {
          allCenters.value = [created, ...allCenters.value]
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إضافة المركز الصحي'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تحديث بيانات مركز صحي قائم
  async function updateCenter(id, payload) {
    saving.value = true
    error.value = null
    try {
      const response = await medicalCenterService.update(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        upsertInList(centers, updated)
        upsertInList(allCenters, updated)
        if (currentCenter.value && Number(currentCenter.value.id) === Number(id)) {
          currentCenter.value = {
            ...currentCenter.value,
            ...updated,
          }
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحديث بيانات المركز الصحي'
      throw err
    } finally {
      saving.value = false
    }
  }

  // مزامنة طاقم المركز الصحي بالكامل
  async function syncCenterStaff(id, staffPayload) {
    staffLoading.value = true
    error.value = null
    try {
      const response = await medicalCenterService.syncStaff(id, staffPayload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        upsertInList(centers, updated)
        upsertInList(allCenters, updated)
        if (currentCenter.value && Number(currentCenter.value.id) === Number(id)) {
          currentCenter.value = {
            ...currentCenter.value,
            ...updated,
          }
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحديث طاقم المركز الصحي'
      throw err
    } finally {
      staffLoading.value = false
    }
  }

  // حذف مركز صحي
  async function deleteCenter(id) {
    saving.value = true
    error.value = null
    try {
      const response = await medicalCenterService.delete(id)
      removeFromList(centers, id)
      removeFromList(allCenters, id)
      if (currentCenter.value && Number(currentCenter.value.id) === Number(id)) {
        currentCenter.value = null
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل حذف المركز الصحي'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تنظيف المركز المحدد حالياً
  function clearCurrentCenter() {
    currentCenter.value = null
  }

  return {
    centers,
    allCenters,
    currentCenter,
    pagination,
    loading,
    saving,
    staffLoading,
    error,
    activeCenters,
    currentCenterStaff,
    currentCenterDoctors,
    currentCenterSchedules,
    fetchCenters,
    fetchAllCenters,
    fetchCenter,
    createCenter,
    updateCenter,
    syncCenterStaff,
    deleteCenter,
    clearCurrentCenter,
  }
})
