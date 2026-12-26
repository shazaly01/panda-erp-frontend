// src/modules/clinic/services/visit.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/visits'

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
  // جلب قائمة الزيارات أو الطابور (يدعم medical_center_id، clinic_shift_id، doctor_id، patient_id، visit_date، from_date، to_date، status، active_queue، ordered_queue، search والترقيم أو all=1)
  get(params = {}) {
    return apiClient.get(resource, {
      params: sanitizeParams(params),
    })
  },

  // جلب تفاصيل زيارة محددة مع بيانات المريض والطبيب والمرفقات المرتبطة بها
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // تسجيل حجز جديد وإصدار رقم الدور تلقائياً (حضور مباشر، طوارئ، أو موعد مسبق)
  create(payload) {
    return apiClient.post(resource, payload)
  },

  // تحديث بيانات الزيارة أو حفظ مسودة الكشف (الشكوى، التشخيص، ملاحظات الطبيب، تاريخ المراجعة)
  update(id, payload) {
    return apiClient.put(`${resource}/${id}`, payload)
  },

  // تغيير موعد لم يحضر صاحبه بعد (doctor_id، visit_date، schedule_id)
  move(id, payload) {
    return apiClient.post(`${resource}/${id}/move`, payload)
  },

  // تأكيد الحجز المسبق
  confirm(id) {
    return apiClient.post(`${resource}/${id}/confirm`)
  },

  // تسجيل حضور مريض حجز مسبقاً وإدراجه في طابور الانتظار (check-in)
  checkIn(id) {
    return apiClient.post(`${resource}/${id}/check-in`)
  },

  // استدعاء المريض للدخول إلى غرفة الكشف (call-next)
  callNext(id) {
    return apiClient.post(`${resource}/${id}/call-next`)
  },

  // تحويل المريض من غرفة الطبيب إلى المعمل / الأشعة (send-to-lab)
  sendToLab(id, payload = {}) {
    const body =
      typeof payload === 'string'
        ? { doctor_notes: payload }
        : payload && typeof payload === 'object'
          ? payload
          : {}
    return apiClient.post(`${resource}/${id}/send-to-lab`, body)
  },

  // إرجاع المريض من المعمل بأولوية المراجعة إلى مقدمة طابور الطبيب (ready-for-review)
  readyForReview(id) {
    return apiClient.post(`${resource}/${id}/ready-for-review`)
  },

  // تأجيل دور المريض كمتأخر لحين حضوره (skip-late)
  skipLate(id) {
    return apiClient.post(`${resource}/${id}/skip-late`)
  },

  // إنهاء الكشف واعتماد التشخيص وإغلاق الزيارة (complete)
  complete(id, payload = {}) {
    return apiClient.post(`${resource}/${id}/complete`, payload)
  },

  // إلغاء الزيارة مع إمكانية إرسال سبب الإلغاء (cancel)
  cancel(id, payload = {}) {
    const body =
      typeof payload === 'string'
        ? { cancelled_reason: payload }
        : payload && typeof payload === 'object'
          ? payload
          : {}
    return apiClient.post(`${resource}/${id}/cancel`, body)
  },

  // إعادة ترتيب موقع المريض داخل الطابور عبر قيمة sort_order الجديدة (reorder)
  reorder(id, sortOrder) {
    const body =
      sortOrder !== null && typeof sortOrder === 'object'
        ? sortOrder
        : { sort_order: Number(sortOrder) }
    return apiClient.post(`${resource}/${id}/reorder`, body)
  },
}
