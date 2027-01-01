// src/modules/clinic/services/doctor.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/doctors'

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
  // جلب قائمة الأطباء (يدعم التصفية بـ is_active، specialty_id، medical_center_id، search والترقيم أو all=1)
  get(params = {}) {
    return apiClient.get(resource, {
      params: sanitizeParams(params),
    })
  },

  // جلب تفاصيل ملف طبيب محدد مع المراكز وجداول الدوام المرتبطة به
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // الفترات المتاحة للحجز من الاستقبال (90 يوماً) من جدول الدوام والحجوزات الفعلية
  availability(id, medicalCenterId) {
    return apiClient.get(`${resource}/${id}/availability`, {
      params: { medical_center_id: medicalCenterId },
    })
  },

  // إنشاء ملف طبيب جديد وربطه بالمراكز الصحية والغرف (centers)
  create(payload) {
    return apiClient.post(resource, payload)
  },

  // تحديث بيانات ملف الطبيب ومراكزه المرتبطة
  update(id, payload) {
    return apiClient.put(`${resource}/${id}`, payload)
  },

  // صورة الطبيب في تطبيق المرضى (خلفية شفافة بصيغة PNG أو WebP)
  uploadPhoto(id, file) {
    const formData = new FormData()
    formData.append('photo', file)
    return apiClient.post(`${resource}/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  deletePhoto(id) {
    return apiClient.delete(`${resource}/${id}/photo`)
  },

  // الخادم يرسل المسار بعد عنوان الـ API
  photoUrl(photoPath) {
    return photoPath ? `${apiClient.defaults.baseURL.replace(/\/$/, '')}/${photoPath}` : null
  },

  // حذف ملف طبيب (يفشل برمز 422 في الباك إند إذا كان لديه ورديات مفتوحة أو زيارات نشطة)
  delete(id) {
    return apiClient.delete(`${resource}/${id}`)
  },
}
