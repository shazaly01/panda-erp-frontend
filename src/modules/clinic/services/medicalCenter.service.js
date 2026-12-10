// src/modules/clinic/services/medicalCenter.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/centers'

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
  // جلب قائمة المراكز الصحية (مع دعم التصفية والبحث والترقيم أو all=1)
  get(params = {}) {
    return apiClient.get(resource, {
      params: sanitizeParams(params),
    })
  },

  // جلب تفاصيل مركز صحي محدد مع الأطباء وجداول الدوام والطاقم المرتبط
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // إضافة مركز صحي جديد
  create(payload) {
    return apiClient.post(resource, payload)
  },

  // تحديث بيانات مركز صحي قائم
  update(id, payload) {
    return apiClient.put(`${resource}/${id}`, payload)
  },

  // مزامنة طاقم المركز الصحي بالكامل (إضافة، تعديل الدور، أو إزالة موظف)
  syncStaff(id, staffPayload) {
    const body = Array.isArray(staffPayload) ? { staff: staffPayload } : staffPayload
    return apiClient.post(`${resource}/${id}/staff`, body)
  },

  // حذف مركز صحي
  delete(id) {
    return apiClient.delete(`${resource}/${id}`)
  },
}
