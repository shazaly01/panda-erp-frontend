import apiClient from '@/services/apiClient'

const resource = '/hr/custodies'
const categoriesResource = '/hr/custody-categories'

export default {
  // --- العهد العينية ---
  get(params = {}) {
    return apiClient.get(resource, { params })
  },

  summary() {
    return apiClient.get(`${resource}/summary`)
  },

  find(id) {
    return apiClient.get(`${resource}/${id}`)
  },

  create(payload) {
    return apiClient.post(resource, payload)
  },

  update(id, payload) {
    return apiClient.put(`${resource}/${id}`, payload)
  },

  delete(id) {
    return apiClient.delete(`${resource}/${id}`)
  },

  // --- حركات العهدة ---
  assign(id, payload) {
    return apiClient.post(`${resource}/${id}/assign`, payload)
  },

  returnFromEmployee(id, payload) {
    return apiClient.post(`${resource}/${id}/return`, payload)
  },

  transfer(id, payload) {
    return apiClient.post(`${resource}/${id}/transfer`, payload)
  },

  sendToMaintenance(id, payload = {}) {
    return apiClient.post(`${resource}/${id}/maintenance-in`, payload)
  },

  returnFromMaintenance(id, payload = {}) {
    return apiClient.post(`${resource}/${id}/maintenance-out`, payload)
  },

  markAsDamaged(id, payload = {}) {
    return apiClient.post(`${resource}/${id}/mark-damaged`, payload)
  },

  markAsLost(id, payload = {}) {
    return apiClient.post(`${resource}/${id}/mark-lost`, payload)
  },

  retire(id, payload = {}) {
    return apiClient.post(`${resource}/${id}/retire`, payload)
  },

  // --- التكامل مع المخزون والموظفين ---
  createFromPurchaseIssue(payload) {
    return apiClient.post(`${resource}/from-purchase-issue`, payload)
  },

  getEmployeeClearance(employeeId) {
    return apiClient.get(`/hr/employees/${employeeId}/custody-clearance`)
  },

  // --- تصنيفات العهد ---
  getCategories(params = {}) {
    return apiClient.get(categoriesResource, { params })
  },

  createCategory(payload) {
    return apiClient.post(categoriesResource, payload)
  },

  updateCategory(id, payload) {
    return apiClient.put(`${categoriesResource}/${id}`, payload)
  },

  deleteCategory(id) {
    return apiClient.delete(`${categoriesResource}/${id}`)
  },
}
