// src/modules/clinic/services/specialty.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/specialties'

const sanitizeParams = (params = {}) => {
  const cleaned = {}

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value
    }
  })

  return cleaned
}

export default {
  // جلب قائمة التخصصات الطبية (مع دعم التصفية بـ is_active و search والترقيم أو all=1)
  get(params = {}) {
    return apiClient.get(resource, {
      params: sanitizeParams(params),
    })
  },

  // جلب تفاصيل تخصص طبي محدد مع قائمة الأطباء المرتبطين به
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // إضافة تخصص طبي جديد
  create(payload) {
    return apiClient.post(resource, payload)
  },

  // تحديث بيانات تخصص طبي قائم (أو تفعيله/تعطيله)
  update(id, payload) {
    return apiClient.put(`${resource}/${id}`, payload)
  },

  // حذف تخصص طبي (يفشل برمز 422 في الباك إند إذا كان مرتبطاً بأطباء)
  delete(id) {
    return apiClient.delete(`${resource}/${id}`)
  },
}
