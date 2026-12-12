// src/modules/sales/services/posShift.service.js
import apiClient from '@/services/apiClient'

const resource = '/sales/shifts'

export default {
  // جلب سجل الورديات مع الفلترة والترقيم
  get(params = {}) {
    return apiClient.get(resource, { params })
  },

  // الاستعلام عن الوردية المفتوحة حالياً للمستخدم المسجّل (شاملة كائن terminal)
  getCurrent(params = {}) {
    return apiClient.get(`${resource}/current`, { params })
  },

  // فتح وردية جديدة (pos_terminal_id, opening_cash, notes)
  open(payload) {
    return apiClient.post(resource, payload)
  },

  // جلب تفاصيل وردية محددة
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // استخراج ملخص ومطابقة مبالغ الوردية قبل الإغلاق
  reconcile(id) {
    return apiClient.get(`${resource}/${id}/reconcile`)
  },

  // استخراج تفصيل مبيعات الوردية حسب التصنيف والأصناف لتقارير الإقفال
  salesBreakdown(id) {
    return apiClient.get(`${resource}/${id}/sales-breakdown`)
  },

  // إغلاق الوردية وتسجيل النقد الفعلي بالدرج (actual_cash, notes)
  close(id, payload) {
    return apiClient.post(`${resource}/${id}/close`, payload)
  },
}
