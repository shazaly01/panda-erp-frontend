// src/modules/clinic/stores/medicalRecordStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import medicalRecordService from '../services/medicalRecord.service'

const extractFilenameFromHeaders = (headers = {}, fallbackName = 'medical-record') => {
  const disposition = headers['content-disposition'] || headers['Content-Disposition'] || ''
  if (!disposition) return fallbackName

  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match && utf8Match[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim())
    } catch {
      return utf8Match[1].trim()
    }
  }

  const asciiMatch = disposition.match(/filename="?([^";]+)"?/i)
  if (asciiMatch && asciiMatch[1]) {
    return asciiMatch[1].trim()
  }

  return fallbackName
}

const triggerBrowserDownload = (blob, filename) => {
  const blobUrl = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = blobUrl
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(blobUrl)
}

export const useMedicalRecordStore = defineStore('clinicMedicalRecord', () => {
  // ==========================
  // 1. State
  // ==========================
  const records = ref([])
  const patientRecords = ref([])
  const currentRecord = ref(null)
  const pagination = ref(null)
  const loading = ref(false)
  const uploading = ref(false)
  const actionLoading = ref(false)
  const previewLoading = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Getters
  // ==========================
  const pendingVerificationRecords = computed(() =>
    records.value.filter((record) => record.verification_status === 'pending'),
  )

  const pendingVerificationCount = computed(() => pendingVerificationRecords.value.length)

  const verifiedRecords = computed(() =>
    records.value.filter((record) => record.verification_status === 'verified'),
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

  const syncRecordAcrossLists = (recordItem) => {
    if (!recordItem || recordItem.id === undefined || recordItem.id === null) return

    upsertInList(records, recordItem)
    upsertInList(patientRecords, recordItem)

    if (currentRecord.value && Number(currentRecord.value.id) === Number(recordItem.id)) {
      currentRecord.value = {
        ...currentRecord.value,
        ...recordItem,
      }
    }
  }

  // ==========================
  // 4. Actions
  // ==========================

  // جلب قائمة السجلات والمرفقات الطبية لجدول الأرشيف الرئيسي (مع التصفية والترقيم)
  async function fetchRecords(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await medicalRecordService.get(params)
      const data = response.data?.data ?? response.data

      records.value = Array.isArray(data) ? data : []
      pagination.value = response.data?.meta || response.data?.pagination || null

      return records.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل الأرشيف الطبي'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب كافة مرفقات مريض أو زيارة محددة بدون ترقيم صفحات (لدرج الطبيب الجانبي وتبويب المعمل)
  async function fetchPatientOrVisitRecords(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await medicalRecordService.get({ all: 1, ...params })
      const data = response.data?.data ?? response.data

      patientRecords.value = Array.isArray(data) ? data : []
      return patientRecords.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل مرفقات المريض'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب تفاصيل مستند طبي واحد
  async function fetchRecord(id) {
    loading.value = true
    error.value = null
    try {
      const response = await medicalRecordService.find(id)
      const data = response.data?.data ?? response.data

      currentRecord.value = data || null
      syncRecordAcrossLists(data)

      return currentRecord.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل تفاصيل المستند الطبي'
      throw err
    } finally {
      loading.value = false
    }
  }

  // رفع وأرشفة مستند طبي جديد (من الاستقبال عند العودة من المعمل أو من شاشة الأرشيف)
  async function uploadRecord(payload) {
    uploading.value = true
    error.value = null
    try {
      const response = await medicalRecordService.create(payload)
      const created = response.data?.data ?? response.data

      if (created) {
        records.value = [created, ...records.value]
        patientRecords.value = [created, ...patientRecords.value]
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل رفع وأرشفة المستند الطبي'
      throw err
    } finally {
      uploading.value = false
    }
  }

  // اعتماد أو رفض مستند طبي مرفوع من تطبيق المريض
  async function verifyRecord(id, payload) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await medicalRecordService.verify(id, payload)
      const updated = response.data?.data ?? response.data

      if (updated) {
        syncRecordAcrossLists(updated)
      }

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحديث حالة اعتماد المستند'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // جلب رابط معاينة مؤقت (Object URL) لعرض الصورة أو الـ PDF داخل المتصفح
  async function getRecordPreviewUrl(id) {
    previewLoading.value = true
    error.value = null
    try {
      const response = await medicalRecordService.preview(id)
      const blob = response.data
      const contentType = response.headers?.['content-type'] || blob?.type || ''
      const url = window.URL.createObjectURL(blob)

      return {
        url,
        blob,
        contentType,
      }
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل معاينة المستند الطبي'
      throw err
    } finally {
      previewLoading.value = false
    }
  }

  // تحميل المستند الطبي مباشرة إلى جهاز المستخدم
  async function downloadRecord(id, fallbackFilename = 'medical-record') {
    actionLoading.value = true
    error.value = null
    try {
      const response = await medicalRecordService.download(id)
      const filename = extractFilenameFromHeaders(response.headers, fallbackFilename)
      triggerBrowserDownload(response.data, filename)

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل المستند الطبي'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // حذف مستند من الأرشيف الطبي
  async function deleteRecord(id) {
    actionLoading.value = true
    error.value = null
    try {
      const response = await medicalRecordService.delete(id)
      removeFromList(records, id)
      removeFromList(patientRecords, id)
      if (currentRecord.value && Number(currentRecord.value.id) === Number(id)) {
        currentRecord.value = null
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل حذف المستند من الأرشيف'
      throw err
    } finally {
      actionLoading.value = false
    }
  }

  // تنظيف البيانات المؤقتة
  function clearCurrentRecord() {
    currentRecord.value = null
  }

  function clearPatientRecords() {
    patientRecords.value = []
  }

  return {
    records,
    patientRecords,
    currentRecord,
    pagination,
    loading,
    uploading,
    actionLoading,
    previewLoading,
    error,
    pendingVerificationRecords,
    pendingVerificationCount,
    verifiedRecords,
    fetchRecords,
    fetchPatientOrVisitRecords,
    fetchRecord,
    uploadRecord,
    verifyRecord,
    getRecordPreviewUrl,
    downloadRecord,
    deleteRecord,
    clearCurrentRecord,
    clearPatientRecords,
  }
})
