// src/modules/inventory/services/product.service.js
import apiClient from '@/services/apiClient'

const resource = '/inventory/products'

const hasBinaryFile = (payload) => {
  if (!payload || typeof payload !== 'object') return false
  return payload.image instanceof File || payload.image instanceof Blob
}

const appendFormData = (formData, key, value) => {
  if (value === undefined) return

  if (key === 'image' && !(value instanceof File || value instanceof Blob)) {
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

const buildProductFormData = (payload, method = null) => {
  const formData = new FormData()

  if (method) {
    formData.append('_method', method)
  }

  Object.entries(payload).forEach(([key, value]) => {
    appendFormData(formData, key, value)
  })

  return formData
}

const sanitizeJsonPayload = (payload) => {
  if (!payload || typeof payload !== 'object') return payload

  const clean = { ...payload }
  if (!(clean.image instanceof File || clean.image instanceof Blob)) {
    delete clean.image
  }
  return clean
}

export default {
  // بحث فائق السرعة لنقاط البيع، الكاشير، الباركود والميزان
  fastSearch(params = {}) {
    return apiClient.get(`${resource}/fast-search`, { params })
  },

  // جلب كافة الأصناف مع دعم معلمات البحث والتصفية (مثل Category ID، Keyword، Status)
  get(params = {}) {
    return apiClient.get(resource, { params })
  },

  // جلب تفاصيل صنف معين
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // إنشاء صنف جديد (يدعم إرسال الصورة كـ FormData أو البيانات كـ JSON)
  create(payload) {
    if (payload instanceof FormData) {
      return apiClient.post(resource, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    }

    if (hasBinaryFile(payload)) {
      const formData = buildProductFormData(payload)
      return apiClient.post(resource, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    }

    return apiClient.post(resource, sanitizeJsonPayload(payload))
  },

  // تحديث بيانات صنف قائم (يستخدم POST + _method=PUT عند وجود ملف صورة)
  update(id, payload) {
    if (payload instanceof FormData) {
      if (!payload.has('_method')) {
        payload.append('_method', 'PUT')
      }
      return apiClient.post(`${resource}/${id}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    }

    if (hasBinaryFile(payload)) {
      const formData = buildProductFormData(payload, 'PUT')
      return apiClient.post(`${resource}/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    }

    return apiClient.put(`${resource}/${id}`, sanitizeJsonPayload(payload))
  },

  // حذف صنف
  delete(id) {
    return apiClient.delete(`${resource}/${id}`)
  },
}
