// src/modules/clinic/services/patient.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/patients'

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
  // جلب قائمة المرضى (يدعم البحث الفوري search والفلاتر gender، blood_type، patient_account_id والترقيم أو all=1)
  get(params = {}) {
    return apiClient.get(resource, {
      params: sanitizeParams(params),
    })
  },

  // جلب بيانات ملف مريض محدد مع عداد الزيارات والمرفقات
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // جلب السجل المرضي الشامل للمريض (الخط الزمني للزيارات السابقة والمرفقات الطبية)
  getHistory(id) {
    return apiClient.get(`${resource}/${id}/history`)
  },

  // فتح ملف مريض جديد وتوليد رقم الملف تلقائياً من الباك إند
  create(payload) {
    return apiClient.post(resource, payload)
  },

  // تحديث بيانات ملف مريض قائم (البيانات الشخصية، التنبيهات الطبية، والأمراض المزمنة)
  update(id, payload) {
    return apiClient.put(`${resource}/${id}`, payload)
  },

  // حذف ملف مريض (يفشل برمز 422 في الباك إند إذا كان لديه زيارات نشطة)
  delete(id) {
    return apiClient.delete(`${resource}/${id}`)
  },
}
