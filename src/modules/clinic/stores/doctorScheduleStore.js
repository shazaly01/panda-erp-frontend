// src/modules/clinic/stores/doctorScheduleStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import doctorScheduleService from '../services/doctorSchedule.service'

const sortSchedules = (items) => {
  if (!Array.isArray(items)) return []

  return [...items].sort((a, b) => {
    const dayA = Number(a?.day_of_week ?? 0)
    const dayB = Number(b?.day_of_week ?? 0)
    if (dayA !== dayB) {
      return dayA - dayB
    }

    const startA = String(a?.start_time || '')
    const startB = String(b?.start_time || '')
    if (startA !== startB) {
      return startA.localeCompare(startB)
    }

    return Number(a?.id || 0) - Number(b?.id || 0)
  })
}

export const useDoctorScheduleStore = defineStore('clinicDoctorSchedule', () => {
  // ==========================
  // 1. State
  // ==========================
  const schedules = ref([])
  const allSchedules = ref([])
  const currentSchedule = ref(null)
  const pagination = ref(null)
  const loading = ref(false)
  const saving = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Getters
  // ==========================
  const activeSchedules = computed(() => {
    const source = allSchedules.value.length > 0 ? allSchedules.value : schedules.value
    return sortSchedules(source.filter((schedule) => Boolean(schedule.is_active)))
  })

  // تجميع جداول الدوام المعروضة حسب رقم اليوم (day_of_week) لعرض الشبكة الأسبوعية
  const schedulesByDay = computed(() => {
    const source = allSchedules.value.length > 0 ? allSchedules.value : schedules.value
    const grouped = {}

    sortSchedules(source).forEach((schedule) => {
      const dayKey = Number(schedule.day_of_week)
      if (!grouped[dayKey]) {
        grouped[dayKey] = []
      }
      grouped[dayKey].push(schedule)
    })

    return grouped
  })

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
        listRef.value = sortSchedules(listRef.value)
      }
    }
  }

  const removeFromList = (listRef, id) => {
    listRef.value = listRef.value.filter((entry) => Number(entry.id) !== Number(id))
  }

  // استخراج فترات دوام طبيب محدد (واختيارياً في مركز محدد) من القائمة المحمّلة
  const getDoctorSchedules = (doctorId, medicalCenterId = null) => {
    const numericDoctorId = Number(doctorId)
    const numericCenterId =
      medicalCenterId !== null && medicalCenterId !== undefined && medicalCenterId !== ''
        ? Number(medicalCenterId)
        : null

    const source = allSchedules.value.length > 0 ? allSchedules.value : schedules.value

    return sortSchedules(
      source.filter((schedule) => {
        const matchesDoctor = !numericDoctorId || Number(schedule.doctor_id) === numericDoctorId
        const matchesCenter =
          numericCenterId === null || Number(schedule.medical_center_id) === numericCenterId
        return matchesDoctor && matchesCenter
      }),
    )
  }

  // ==========================
  // 4. Actions
  // ==========================

  // جلب قائمة جداول الدوام (مع التصفية والترقيم)
  async function fetchSchedules(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await doctorScheduleService.get(params)
      const data = response.data?.data ?? response.data

      schedules.value = Array.isArray(data) ? sortSchedules(data) : []
      pagination.value = response.data?.meta || response.data?.pagination || null

      return schedules.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل جداول دوام الأطباء'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب جميع جداول الدوام بدون ترقيم صفحات (لعرض الشبكة الأسبوعية الكاملة للطبيب أو المركز)
  async function fetchAllSchedules(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await doctorScheduleService.get({ all: 1, ...params })
      const data = response.data?.data ?? response.data

      allSchedules.value = Array.isArray(data) ? sortSchedules(data) : []
      return allSchedules.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل جداول الدوام الكاملة'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب تفاصيل فترة دوام محددة
  async function fetchSchedule(id) {
    loading.value = true
    error.value = null
    try {
      const response = await doctorScheduleService.find(id)
      const data = response.data?.data ?? response.data

      currentSchedule.value = data || null
      upsertInList(schedules, data, { resort: true })
      upsertInList(allSchedules, data, { resort: true })

      return currentSchedule.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل تفاصيل موعد الدوام'
      throw err
    } finally {
      loading.value = false
    }
  }

  // إضافة فترة دوام أسبوعية جديدة
  async function createSchedule(payload) {
    saving.value = true
    error.value = null
    try {
      const response = await doctorScheduleService.create(payload)
      const created = response.data?.data ?? response.data

      if (created) {
        schedules.value = sortSchedules([...schedules.value, created])
        if (allSchedules.value.length > 0) {
          allSchedules.value = sortSchedules([...allSchedules.value, created])
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إضافة موعد دوام الطبيب'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تحديث فترة دوام قائمة
  async function updateSchedule(id, payload) {
    saving.value = true
    error.value = null
    try {
      const response = await doctorScheduleService.update(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        upsertInList(schedules, updated, { resort: true })
        upsertInList(allSchedules, updated, { resort: true })
        if (currentSchedule.value && Number(currentSchedule.value.id) === Number(id)) {
          currentSchedule.value = {
            ...currentSchedule.value,
            ...updated,
          }
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحديث موعد دوام الطبيب'
      throw err
    } finally {
      saving.value = false
    }
  }

  // حذف فترة دوام
  async function deleteSchedule(id) {
    saving.value = true
    error.value = null
    try {
      const response = await doctorScheduleService.delete(id)
      removeFromList(schedules, id)
      removeFromList(allSchedules, id)
      if (currentSchedule.value && Number(currentSchedule.value.id) === Number(id)) {
        currentSchedule.value = null
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل حذف موعد دوام الطبيب'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تنظيف فترة الدوام المحددة حالياً
  function clearCurrentSchedule() {
    currentSchedule.value = null
  }

  return {
    schedules,
    allSchedules,
    currentSchedule,
    pagination,
    loading,
    saving,
    error,
    activeSchedules,
    schedulesByDay,
    getDoctorSchedules,
    fetchSchedules,
    fetchAllSchedules,
    fetchSchedule,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    clearCurrentSchedule,
  }
})
