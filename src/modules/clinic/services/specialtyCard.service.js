// src/modules/clinic/services/specialtyCard.service.js
import apiClient from '@/services/apiClient'

const specialties = '/clinic/specialties'
const fields = '/clinic/specialty-fields'
const terms = '/clinic/medical-terms'

export default {
  // أسئلة الكرت وقوائم الشكوى والتشخيص والأمراض المزمنة والحساسية
  find(specialtyId) {
    return apiClient.get(`${specialties}/${specialtyId}/card`)
  },

  templates() {
    return apiClient.get('/clinic/specialty-card-templates')
  },

  applyTemplate(specialtyId, template) {
    return apiClient.post(`${specialties}/${specialtyId}/card/template`, { template })
  },

  // كل تعديل على الأسئلة يعيد الكرت كاملاً
  createField(specialtyId, payload) {
    return apiClient.post(`${specialties}/${specialtyId}/fields`, payload)
  },

  updateField(fieldId, payload) {
    return apiClient.put(`${fields}/${fieldId}`, payload)
  },

  deleteField(fieldId) {
    return apiClient.delete(`${fields}/${fieldId}`)
  },

  createTerm(payload) {
    return apiClient.post(terms, payload)
  },

  updateTerm(termId, payload) {
    return apiClient.put(`${terms}/${termId}`, payload)
  },

  deleteTerm(termId) {
    return apiClient.delete(`${terms}/${termId}`)
  },
}
