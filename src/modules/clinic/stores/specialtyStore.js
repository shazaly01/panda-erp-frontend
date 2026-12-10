// src/modules/clinic/stores/specialtyStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import specialtyService from '../services/specialty.service'

const sortSpecialtiesByOrder = (items) => {
  if (!Array.isArray(items)) return []

  return [...items].sort((a, b) => {
    const orderA = Number.isFinite(Number(a?.sort_order)) ? Number(a.sort_order) : 0
    const orderB = Number.isFinite(Number(b?.sort_order)) ? Number(b.sort_order) : 0
    if (orderA !== orderB) {
      return orderA - orderB
    }
    return Number(a?.id || 0) - Number(b?.id || 0)
  })
}

export const useSpecialtyStore = defineStore('clinicSpecialty', () => {
  // ==========================
  // 1. State
  // ==========================
  const specialties = ref([])
  const allSpecialties = ref([])
  const currentSpecialty = ref(null)
  const pagination = ref(null)
  const loading = ref(false)
  const saving = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Getters
  // ==========================
  const activeSpecialties = computed(() => {
    const source = allSpecialties.value.length > 0 ? allSpecialties.value : specialties.value
    return sortSpecialtiesByOrder(source.filter((specialty) => Boolean(specialty.is_active)))
  })

  const currentSpecialtyDoctors = computed(() =>
    Array.isArray(currentSpecialty.value?.doctors) ? currentSpecialty.value.doctors : [],
  )

  // ==========================
  // 3. Helpers
  // ==========================
  const upsertInList = (listRef, item, { resort = false } = {}) => {
    if (!item || item.id === undefined || item.id === null) return
    const index = listRef.value.findIndex((entry) => Number(entry.id) === Number(item.id))
    if (index !== -1) {
      listRef.value[index] = {
        ...listRef.value[index],
        ...item,
      }
      if (resort) {
        listRef.value = sortSpecialtiesByOrder(listRef.value)
      }
    }
  }

  const removeFromList = (listRef, id) => {
    listRef.value = listRef.value.filter((entry) => Number(entry.id) !== Number(id))
  }

  // ==========================
  // 4. Actions
  // ==========================

  // جلب قائمة التخصصات الطبية للجدول الرئيسي (مع التصفية والترقيم)
  async function fetchSpecialties(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await specialtyService.get(params)
      const data = response.data?.data ?? response.data

      specialties.value = Array.isArray(data) ? data : []
      pagination.value = response.data?.meta || response.data?.pagination || null

      return specialties.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل التخصصات الطبية'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب جميع التخصصات الطبية بدون ترقيم صفحات (للقوائم المنسدلة والفلاتر)
  async function fetchAllSpecialties(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await specialtyService.get({ all: 1, ...params })
      const data = response.data?.data ?? response.data

      allSpecialties.value = Array.isArray(data) ? sortSpecialtiesByOrder(data) : []
      return allSpecialties.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل قائمة التخصصات الطبية'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب تفاصيل تخصص طبي واحد مع الأطباء المرتبطين به
  async function fetchSpecialty(id) {
    loading.value = true
    error.value = null
    try {
      const response = await specialtyService.find(id)
      const data = response.data?.data ?? response.data

      currentSpecialty.value = data || null
      upsertInList(specialties, data)
      upsertInList(allSpecialties, data, { resort: true })

      return currentSpecialty.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل تفاصيل التخصص الطبي'
      throw err
    } finally {
      loading.value = false
    }
  }

  // إضافة تخصص طبي جديد
  async function createSpecialty(payload) {
    saving.value = true
    error.value = null
    try {
      const response = await specialtyService.create(payload)
      const created = response.data?.data ?? response.data

      if (created) {
        specialties.value = sortSpecialtiesByOrder([...specialties.value, created])
        if (allSpecialties.value.length > 0) {
          allSpecialties.value = sortSpecialtiesByOrder([...allSpecialties.value, created])
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إضافة التخصص الطبي'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تحديث بيانات تخصص طبي قائم
  async function updateSpecialty(id, payload) {
    saving.value = true
    error.value = null
    try {
      const response = await specialtyService.update(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        upsertInList(specialties, updated, { resort: true })
        upsertInList(allSpecialties, updated, { resort: true })
        if (currentSpecialty.value && Number(currentSpecialty.value.id) === Number(id)) {
          currentSpecialty.value = {
            ...currentSpecialty.value,
            ...updated,
          }
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحديث بيانات التخصص الطبي'
      throw err
    } finally {
      saving.value = false
    }
  }

  // حذف تخصص طبي
  async function deleteSpecialty(id) {
    saving.value = true
    error.value = null
    try {
      const response = await specialtyService.delete(id)
      removeFromList(specialties, id)
      removeFromList(allSpecialties, id)
      if (currentSpecialty.value && Number(currentSpecialty.value.id) === Number(id)) {
        currentSpecialty.value = null
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل حذف التخصص الطبي'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تنظيف التخصص المحدد حالياً
  function clearCurrentSpecialty() {
    currentSpecialty.value = null
  }

  return {
    specialties,
    allSpecialties,
    currentSpecialty,
    pagination,
    loading,
    saving,
    error,
    activeSpecialties,
    currentSpecialtyDoctors,
    fetchSpecialties,
    fetchAllSpecialties,
    fetchSpecialty,
    createSpecialty,
    updateSpecialty,
    deleteSpecialty,
    clearCurrentSpecialty,
  }
})
