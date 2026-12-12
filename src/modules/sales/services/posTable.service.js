// src/modules/sales/services/posTable.service.js
import apiClient from '@/services/apiClient'

export default {
  // جلب طاولات نقطة بيع محددة مع الحالة الحية لكل طاولة
  getByTerminal(terminalId, params = {}) {
    return apiClient.get(`/sales/terminals/${terminalId}/tables`, { params })
  },

  // توليد طاولات سريعة بالجملة لنقطة بيع
  bulkGenerate(terminalId, payload) {
    return apiClient.post(`/sales/terminals/${terminalId}/tables/bulk-generate`, payload)
  },

  // إضافة طاولة جديدة
  create(payload) {
    return apiClient.post('/sales/tables', payload)
  },

  // تعديل بيانات طاولة
  update(id, payload) {
    return apiClient.put(`/sales/tables/${id}`, payload)
  },

  // حذف طاولة (منطقياً)
  delete(id) {
    return apiClient.delete(`/sales/tables/${id}`)
  },

  // فتح طاولة فارغة أو دمج إضافات على طاولة مشغولة بعملية ذرية
  assignOrder(tableId, payload) {
    return apiClient.post(`/sales/tables/${tableId}/assign-order`, payload)
  },

  // نقل طلب طاولة مفتوحة إلى طاولة فارغة أخرى
  transfer(fromTableId, targetTableId) {
    return apiClient.post(`/sales/tables/${fromTableId}/transfer`, {
      target_table_id: targetTableId,
    })
  },
}
