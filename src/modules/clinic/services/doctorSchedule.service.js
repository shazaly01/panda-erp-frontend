// src/modules/clinic/services/doctorSchedule.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/schedules'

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
  // جلب جداول دوام الأطباء (يدعم التصفية بـ is_active، medical_center_id، doctor_id، day_of_week والترقيم أو all=1)
  get(params = {}) {
    return apiClient.get(resource, {
      params: sanitizeParams(params),
    })
  },

  // جلب تفاصيل فترة دوام محددة
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // إضافة فترة دوام أسبوعية جديدة للطبيب داخل مركز صحي
  create(payload) {
    return apiClient.post(resource, payload)
  },

  // تحديث فترة دوام قائمة
  update(id, payload) {
    return apiClient.put(`${resource}/${id}`, payload)
  },

  // حذف فترة دوام (يفشل برمز 422 في الباك إند إذا كانت مرتبطة بورديات مفتوحة أو مجدولة)
  delete(id) {
    return apiClient.delete(`${resource}/${id}`)
  },
}
