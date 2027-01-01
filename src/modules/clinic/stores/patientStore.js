// src/modules/clinic/stores/patientStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import patientService from '../services/patient.service'

export const usePatientStore = defineStore('clinicPatient', () => {
  // ==========================
  // 1. State
  // ==========================
  const patients = ref([])
  const searchResults = ref([])
  const currentPatient = ref(null)
  const patientHistory = ref(null)
  const pagination = ref(null)
  const loading = ref(false)
  const searchLoading = ref(false)
  const historyLoading = ref(false)
  const saving = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Getters
  // ==========================
  const currentPatientVisits = computed(() =>
    Array.isArray(patientHistory.value?.visits) ? patientHistory.value.visits : [],
  )

  const currentPatientMedicalRecords = computed(() =>
    Array.isArray(patientHistory.value?.medical_records)
      ? patientHistory.value.medical_records
      : [],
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

  // جلب قائمة المرضى لدليل الملفات الرئيسي (مع الفلترة والترقيم)
  async function fetchPatients(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await patientService.get(params)
      const data = response.data?.data ?? response.data

      patients.value = Array.isArray(data) ? data : []
      pagination.value = response.data?.meta || response.data?.pagination || null

      return patients.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل سجل المرضى'
      throw err
    } finally {
      loading.value = false
    }
  }

  // بحث سريع عن مريض بالهاتف أو الاسم أو رقم الملف (مخصص لصندوق الحجز السريع في الاستقبال)
  async function searchPatients(searchTerm, extraParams = {}) {
    const trimmed = String(searchTerm ?? '').trim()
    if (!trimmed) {
      searchResults.value = []
      return []
    }

    searchLoading.value = true
    error.value = null
    try {
      const response = await patientService.get({
        search: trimmed,
        per_page: 20,
        ...extraParams,
      })
      const data = response.data?.data ?? response.data

      searchResults.value = Array.isArray(data) ? data : []
      return searchResults.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل البحث عن المريض'
      throw err
    } finally {
      searchLoading.value = false
    }
  }

  // جلب بيانات ملف مريض محدد
  async function fetchPatient(id) {
    loading.value = true
    error.value = null
    try {
      const response = await patientService.find(id)
      const data = response.data?.data ?? response.data

      currentPatient.value = data || null
      upsertInList(patients, data)
      upsertInList(searchResults, data)

      return currentPatient.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل بيانات ملف المريض'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب التاريخ المرضي الشامل للمريض (الزيارات والمرفقات الطبية للدرج الجانبي وملف المريض)
  async function fetchPatientHistory(id) {
    historyLoading.value = true
    error.value = null
    try {
      const response = await patientService.getHistory(id)
      const data = response.data?.data ?? response.data

      patientHistory.value = data || null
      const patient = data?.patient
      if (patient?.id) {
        currentPatient.value = {
          ...(currentPatient.value && Number(currentPatient.value.id) === Number(patient.id)
            ? currentPatient.value
            : {}),
          ...patient,
        }
      }

      return patientHistory.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل السجل المرضي للمريض'
      throw err
    } finally {
      historyLoading.value = false
    }
  }

  // فتح ملف مريض جديد
  async function createPatient(payload) {
    saving.value = true
    error.value = null
    try {
      const response = await patientService.create(payload)
      const created = response.data?.data ?? response.data

      if (created) {
        patients.value = [created, ...patients.value]
        currentPatient.value = created
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل فتح ملف المريض'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تحديث بيانات ملف مريض قائم
  async function updatePatient(id, payload) {
    saving.value = true
    error.value = null
    try {
      const response = await patientService.update(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        upsertInList(patients, updated)
        upsertInList(searchResults, updated)
        if (currentPatient.value && Number(currentPatient.value.id) === Number(id)) {
          currentPatient.value = {
            ...currentPatient.value,
            ...updated,
          }
        }
        if (Number(patientHistory.value?.patient?.id) === Number(id)) {
          patientHistory.value = {
            ...patientHistory.value,
            patient: { ...patientHistory.value.patient, ...updated },
          }
        }
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحديث بيانات ملف المريض'
      throw err
    } finally {
      saving.value = false
    }
  }

  // حذف ملف مريض
  async function deletePatient(id) {
    saving.value = true
    error.value = null
    try {
      const response = await patientService.delete(id)
      removeFromList(patients, id)
      removeFromList(searchResults, id)
      if (currentPatient.value && Number(currentPatient.value.id) === Number(id)) {
        currentPatient.value = null
      }
      if (Number(patientHistory.value?.patient?.id) === Number(id)) {
        patientHistory.value = null
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل حذف ملف المريض'
      throw err
    } finally {
      saving.value = false
    }
  }

  // تنظيف البيانات المؤقتة
  function clearCurrentPatient() {
    currentPatient.value = null
  }

  function clearPatientHistory() {
    patientHistory.value = null
  }

  function clearSearchResults() {
    searchResults.value = []
  }

  return {
    patients,
    searchResults,
    currentPatient,
    patientHistory,
    pagination,
    loading,
    searchLoading,
    historyLoading,
    saving,
    error,
    currentPatientVisits,
    currentPatientMedicalRecords,
    fetchPatients,
    searchPatients,
    fetchPatient,
    fetchPatientHistory,
    createPatient,
    updatePatient,
    deletePatient,
    clearCurrentPatient,
    clearPatientHistory,
    clearSearchResults,
  }
})
