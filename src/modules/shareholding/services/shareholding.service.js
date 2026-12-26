import apiClient from '@/services/apiClient'

const base = '/shareholding'

export default {
  // الأرقام العامة ومطابقة سجل الأسهم بالحسابات
  summary: () => apiClient.get(`${base}/summary`),
  reconciliation: () => apiClient.get(`${base}/reconciliation`),

  // المساهمون
  members: (params) => apiClient.get(`${base}/members`, { params }),
  member: (id) => apiClient.get(`${base}/members/${id}`),
  createMember: (payload) => apiClient.post(`${base}/members`, payload),
  updateMember: (id, payload) => apiClient.put(`${base}/members/${id}`, payload),
  deleteMember: (id) => apiClient.delete(`${base}/members/${id}`),

  // شراء الأسهم وسدادها
  subscriptions: (params) => apiClient.get(`${base}/subscriptions`, { params }),
  subscription: (id) => apiClient.get(`${base}/subscriptions/${id}`),
  quote: (params, signal) => apiClient.get(`${base}/subscriptions/quote`, { params, signal }),
  createSubscription: (payload) => apiClient.post(`${base}/subscriptions`, payload),
  paySubscription: (id, payload) => apiClient.post(`${base}/subscriptions/${id}/pay`, payload),
  cancelSubscription: (id) => apiClient.post(`${base}/subscriptions/${id}/cancel`),
  importOpening: (payload) => apiClient.post(`${base}/subscriptions/import-opening`, payload),
  certificate: (id) => apiClient.get(`${base}/certificates/${id}`),

  // التنازل وإنهاء العضوية
  requests: (params) => apiClient.get(`${base}/requests`, { params }),
  request: (id) => apiClient.get(`${base}/requests/${id}`),
  createRequest: (payload) => apiClient.post(`${base}/requests`, payload),
  decideRequest: (id, action, payload) =>
    apiClient.post(`${base}/requests/${id}/${action}`, payload),
  payRequest: (id, payload) => apiClient.post(`${base}/requests/${id}/pay`, payload),

  // قرارات قيمة السهم ونسب التوزيع
  shareTerms: () => apiClient.get(`${base}/share-terms`),
  createShareTerms: (payload) => apiClient.post(`${base}/share-terms`, payload),
  deleteShareTerms: (id) => apiClient.delete(`${base}/share-terms/${id}`),
  policies: () => apiClient.get(`${base}/policies`),
  policyTemplates: () => apiClient.get(`${base}/policies/templates`),
  createPolicy: (payload) => apiClient.post(`${base}/policies`, payload),
  deletePolicy: (id) => apiClient.delete(`${base}/policies/${id}`),

  // توزيع الأرباح
  distributions: (params) => apiClient.get(`${base}/distributions`, { params }),
  distribution: (id) => apiClient.get(`${base}/distributions/${id}`),
  calculateDistribution: (payload) => apiClient.post(`${base}/distributions`, payload),
  approveDistribution: (id, payload) =>
    apiClient.post(`${base}/distributions/${id}/approve`, payload),
  cancelDistribution: (id, payload) =>
    apiClient.post(`${base}/distributions/${id}/cancel`, payload),
  deleteDistribution: (id) => apiClient.delete(`${base}/distributions/${id}`),
  dividendBalances: () => apiClient.get(`${base}/distributions/dividend-balances`),
  payDividends: (payload) => apiClient.post(`${base}/distributions/pay-dividends`, payload),
}
