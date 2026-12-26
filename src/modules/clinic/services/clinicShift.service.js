// src/modules/clinic/services/clinicShift.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/shifts'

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
  // جلب قائمة الورديات (يدعم الفلترة بـ medical_center_id، doctor_id، shift_date، from_date، to_date، status، open_only، والترقيم أو all=1)
  get(params = {}) {
    return apiClient.get(resource, {
      params: sanitizeParams(params),
    })
  },

  // جلب تفاصيل وردية محددة مع طابور الزيارات المرتبط بها
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // إنشاء وردية عيادة جديدة (مرتبطة بجدول دوام أو وردية طارئة)
  create(payload) {
    return apiClient.post(resource, payload)
  },

  // تحديث بيانات وردية قائمة
  update(id, payload) {
    return apiClient.put(`${resource}/${id}`, payload)
  },

  // فتح وبدء الوردية (نقل الحالة من scheduled أو paused إلى active)
  open(id) {
    return apiClient.post(`${resource}/${id}/open`)
  },

  // إيقاف الوردية مؤقتاً (نقل الحالة من active إلى paused)
  pause(id) {
    return apiClient.post(`${resource}/${id}/pause`)
  },

  // «التالي»: إنهاء زيارة من في الغرفة واستدعاء أول المنتظرين (null تعني أن الغرفة فارغة)
  next(id, currentVisitId = null) {
    return apiClient.post(`${resource}/${id}/next`, { current_visit_id: currentVisitId })
  },

  // إغلاق الوردية نهائياً (نقل الحالة إلى closed بعد التحقق من خلو غرفة الطبيب)
  close(id) {
    return apiClient.post(`${resource}/${id}/close`)
  },
}
