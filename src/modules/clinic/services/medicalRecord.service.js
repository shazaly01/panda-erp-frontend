// src/modules/clinic/services/medicalRecord.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/medical-records'

const sanitizeParams = (params = {}) => {
  const cleaned = {}

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value
    }
  })

  return cleaned
}

const hasBinaryFile = (payload) => {
  if (!payload || typeof payload !== 'object') return false
  return payload.file instanceof File || payload.file instanceof Blob
}

const appendFormData = (formData, key, value) => {
  if (value === undefined) return

  if (key === 'file' && !(value instanceof File || value instanceof Blob)) {
    return
  }

  if (value instanceof File || value instanceof Blob) {
    formData.append(key, value)
    return
  }

  if (typeof value === 'boolean') {
    formData.append(key, value ? '1' : '0')
    return
  }

  if (value === null) {
    formData.append(key, '')
    return
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      formData.append(key, '')
      return
    }
    value.forEach((item, index) => {
      appendFormData(formData, `${key}[${index}]`, item)
    })
    return
  }

  if (typeof value === 'object') {
    Object.entries(value).forEach(([nestedKey, nestedValue]) => {
      appendFormData(formData, `${key}[${nestedKey}]`, nestedValue)
    })
    return
  }

  formData.append(key, String(value))
}

const buildMedicalRecordFormData = (payload) => {
  const formData = new FormData()

  Object.entries(payload).forEach(([key, value]) => {
    appendFormData(formData, key, value)
  })

  return formData
}

export default {
  // جلب قائمة السجلات والمرفقات الطبية (يدعم patient_id، visit_id، medical_center_id، doctor_id، category، verification_status، from_date، to_date، search والترقيم أو all=1)
  get(params = {}) {
    return apiClient.get(resource, {
      params: sanitizeParams(params),
    })
  },

  // جلب تفاصيل مستند طبي محدد
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // رفع وأرشفة مستند طبي جديد (صورة أو PDF) عبر FormData
  create(payload) {
    if (payload instanceof FormData) {
      return apiClient.post(resource, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    }

    if (hasBinaryFile(payload)) {
      const formData = buildMedicalRecordFormData(payload)
      return apiClient.post(resource, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    }

    return apiClient.post(resource, payload)
  },

  // اعتماد أو رفض مستند طبي مرفوع من تطبيق المريض
  verify(id, payload) {
    return apiClient.post(`${resource}/${id}/verify`, payload)
  },

  // جلب تدفق الملف للمعاينة المباشرة داخل المتصفح (Blob)
  preview(id) {
    return apiClient.get(`${resource}/${id}/preview`, {
      responseType: 'blob',
    })
  },

  // تحميل الملف إلى جهاز المستخدم (Blob)
  download(id) {
    return apiClient.get(`${resource}/${id}/download`, {
      responseType: 'blob',
    })
  },

  // حذف مستند من الأرشيف الطبي
  delete(id) {
    return apiClient.delete(`${resource}/${id}`)
  },
}
