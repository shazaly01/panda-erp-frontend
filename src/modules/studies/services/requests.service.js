import apiClient from '@/services/apiClient'

export default {
  list: (params) => apiClient.get('/studies/requests', { params }),
  update: (id, data) => apiClient.put(`/studies/requests/${id}`, data),
  terms: () => apiClient.get('/studies/supplier-terms'),
  saveTerms: (data) => apiClient.post('/studies/supplier-terms', data),
  removeTerms: (id) => apiClient.delete(`/studies/supplier-terms/${id}`),
}
