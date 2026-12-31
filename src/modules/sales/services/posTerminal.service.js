// src/modules/sales/services/posTerminal.service.js
import apiClient from '@/services/apiClient'

const resource = '/sales/terminals'

export default {
  // جلب قائمة نقاط البيع مع الفلترة والترقيم لشاشة الإدارة
  get(params = {}) {
    return apiClient.get(resource, { params })
  },

  // جلب نقاط البيع النشطة والمصرّح بها للمستخدم الحالي عند فتح الوردية
  getAvailable(params = {}) {
    return apiClient.get(`${resource}/available`, { params })
  },

  // جلب تفاصيل نقطة بيع محددة بكامل علاقاتها وحالة الوردية المفتوحة
  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  // إنشاء نقطة بيع جديدة
  create(payload) {
    return apiClient.post(resource, payload)
  },

  // تحديث بيانات وإعدادات نقطة بيع موجودة
  update(id, payload) {
    return apiClient.put(`${resource}/${id}`, payload)
  },

  // حذف نقطة بيع (يُرفض من السيرفر بـ 422 إذا ارتبطت بورديات سابقة)
  delete(id) {
    return apiClient.delete(`${resource}/${id}`)
  },

  // جلب كتالوج نقطة البيع المعزول (التصنيفات + الأصناف والأسعار المحسوبة والرصيد)
  getCatalog(id, params = {}) {
    return apiClient.get(`${resource}/${id}/catalog`, { params })
  },

  // البحث الفوري المعزول بالباركود أو السيريال أو الاسم
  searchProducts(id, params = {}, config = {}) {
    return apiClient.get(`${resource}/${id}/search`, { ...config, params })
  },
}
