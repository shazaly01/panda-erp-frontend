// src/modules/clinic/stores/doctorStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import doctorService from '../services/doctor.service'

export const useDoctorStore = defineStore('clinicDoctor', () => {
  // ==========================
  // 1. State
  // ==========================
  const doctors = ref([])
  const allDoctors = ref([])
  const currentDoctor = ref(null)
  const pagination = ref(null)
  const loading = ref(false)
  const saving = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Getters
  // ==========================
  const activeDoctors = computed(() => {
    const source = allDoctors.value.length > 0 ? allDoctors.value : doctors.value
    return source.filter((doctor) => Boolean(doctor.is_active))
  })

  const currentDoctorCenters = computed(() => {
    if (!currentDoctor.value) return []
    if (Array.isArray(currentDoctor.value.medical_centers)) {
      return currentDoctor.value.medical_centers
    }
    if (Array.isArray(currentDoctor.value.medicalCenters)) {
      return currentDoctor.value.medicalCenters
    }
    return []
  })

  const currentDoctorSchedules = computed(() =>
    Array.isArray(currentDoctor.value?.schedules) ? currentDoctor.value.schedules : [],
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

  // فلترة الأطباء النشطين التابعين لمركز صحي محدد من القائمة المحمّلة
  const getDoctorsByCenter = (centerId) => {
    const numericCenterId = Number(centerId)
    if (!numericCenterId) return activeDoctors.value

    return activeDoctors.value.filter((doctor) => {
      const centersList = Array.isArray(doctor.medical_centers)
        ? doctor.medical_centers
        : Array.isArray(doctor.medicalCenters)
          ? doctor.medicalCenters
          : []

      return centersList.some((center) => Number(center.id) === numericCenterId)
    })
  }

  // ==========================
  // 4. Actions
  // ==========================

  // جلب قائمة الأطباء للجدول الرئيسي (مع التصفية والترقيم)
  async function fetchDoctors(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await doctorService.get(params)
      const data = response.data?.data ?? response.data

      doctors.value = Array.isArray(data) ? data : []
      pagination.value = response.data?.meta || response.data?.pagination || null

      return doctors.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل قائمة الأطباء'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب جميع الأطباء بدون ترقيم صفحات (للقوائم المنسدلة والفلاتر)
  async function fetchAllDoctors(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await doctorService.get({ all: 1, ...params })
      const data = response.data?.data ?? response.data

      allDoctors.value = Array.isArray(data) ? data : []
      return allDoctors.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل قائمة الأطباء الكاملة'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب تفاصيل ملف طبيب واحد مع المراكز وجداول الدوام المرتبطة به
  async function fetchDoctor(id) {
    loading.value = true
    error.value = null
    try {
      const response = await doctorService.find(id)
      const data = response.data?.data ?? response.data

      currentDoctor.value = data || null
      upsertInList(doctors, data)
      upsertInList(allDoctors, data)

      return currentDoctor.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل تفاصيل ملف الطبيب'
      throw err
    } finally {
      loading.value = false
    }
  }

  // إضافة ملف طبيب جديد وربطه بالمراكز الصحية
  async function createDoctor(payload) {
    saving.value = true
    error.value = null
    try {
      const response = await doctorService.create(payload)
      const created = response.data?.data ?? response.data

      if (created) {
        doctors.value = [created, ...doctors.value]
        if (allDoctors.value.length > 0) {
          allDoctors.value = [created, ...allDoctors.value]
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إضافة ملف الطبيب'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تحديث بيانات ملف طبيب قائم ومراكزه المرتبطة
  async function updateDoctor(id, payload) {
    saving.value = true
    error.value = null
    try {
      const response = await doctorService.update(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        upsertInList(doctors, updated)
        upsertInList(allDoctors, updated)
        if (currentDoctor.value && Number(currentDoctor.value.id) === Number(id)) {
          currentDoctor.value = {
            ...currentDoctor.value,
            ...updated,
          }
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحديث بيانات الطبيب'
      throw err
    } finally {
      saving.value = false
    }
  }

  // حفظ صورة الطبيب، أو حذفها إذا كان الملف null
  async function savePhoto(id, file) {
    saving.value = true
    error.value = null
    try {
      const response = file
        ? await doctorService.uploadPhoto(id, file)
        : await doctorService.deletePhoto(id)
      const updated = response.data?.data

      upsertInList(doctors, updated)
      upsertInList(allDoctors, updated)
      return updated
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل حفظ صورة الطبيب'
      throw err
    } finally {
      saving.value = false
    }
  }

  // حذف ملف طبيب
  async function deleteDoctor(id) {
    saving.value = true
    error.value = null
    try {
      const response = await doctorService.delete(id)
      removeFromList(doctors, id)
      removeFromList(allDoctors, id)
      if (currentDoctor.value && Number(currentDoctor.value.id) === Number(id)) {
        currentDoctor.value = null
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل حذف ملف الطبيب'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تنظيف ملف الطبيب المحدد حالياً
  function clearCurrentDoctor() {
    currentDoctor.value = null
  }

  return {
    doctors,
    allDoctors,
    currentDoctor,
    pagination,
    loading,
    saving,
    error,
    activeDoctors,
    currentDoctorCenters,
    currentDoctorSchedules,
    getDoctorsByCenter,
    fetchDoctors,
    fetchAllDoctors,
    fetchDoctor,
    createDoctor,
    updateDoctor,
    savePhoto,
    deleteDoctor,
    clearCurrentDoctor,
  }
})
