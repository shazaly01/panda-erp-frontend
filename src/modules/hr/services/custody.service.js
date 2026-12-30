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
  // تسليم الصنف لموظف أو أكثر دفعة واحدة
  assignToMany(id, payload) {
    return apiClient.post(`${resource}/${id}/assign-many`, payload)
  },

  // استلام الصنف ممن هو عندهم، ولكل سطر نتيجته
  receive(id, payload) {
    return apiClient.post(`${resource}/${id}/receive`, payload)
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

  // زيادة الكمية (mode: add) أو تصحيحها (mode: correct)
  adjustQuantity(id, payload) {
    return apiClient.post(`${resource}/${id}/quantity`, payload)
  },

  // --- عهد الموظف دفعة واحدة ---
  assignToEmployee(employeeId, payload) {
    return apiClient.post(`/hr/employees/${employeeId}/custodies/assign`, payload)
  },

  receiveFromEmployee(employeeId, payload) {
    return apiClient.post(`/hr/employees/${employeeId}/custodies/receive`, payload)
  },

  // --- التكامل مع المخزون والموظفين ---
  createFromPurchaseIssue(payload) {
    return apiClient.post(`${resource}/from-purchase-issue`, payload)
  },

  getEmployeeClearance(employeeId, params = {}) {
    return apiClient.get(`/hr/employees/${employeeId}/custody-clearance`, { params })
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
