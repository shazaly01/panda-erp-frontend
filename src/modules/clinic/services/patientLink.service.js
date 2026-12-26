// src/modules/clinic/services/patientLink.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/patient-link-requests'

export default {
  // طلبات ربط الملفات القديمة بحسابات التطبيق (يدعم status، for_patient_id، page، per_page)
  get(params = {}) {
    return apiClient.get(resource, { params })
  },

  // ربط الملف بالحساب مع صلة صاحب الملف بصاحب الحساب
  approve(id, relationType) {
    return apiClient.post(`${resource}/${id}/approve`, { relation_type: relationType })
  },

  reject(id) {
    return apiClient.post(`${resource}/${id}/reject`)
  },
}
