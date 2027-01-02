import apiClient from '@/services/apiClient'

export default {
  board: (regionId) => apiClient.get('/studies/prices', { params: { region_id: regionId } }),
  record: (prices) => apiClient.post('/studies/prices', { prices }),
  confirmUnchanged: (id) => apiClient.post(`/studies/prices/${id}/confirm`),
  remove: (id) => apiClient.delete(`/studies/prices/${id}`),
  history: (itemId, page = 1) =>
    apiClient.get(`/studies/items/${itemId}/prices`, { params: { page } }),

  items: () => apiClient.get('/studies/items'),
  saveItem: (data, id = null) =>
    id ? apiClient.put(`/studies/items/${id}`, data) : apiClient.post('/studies/items', data),
  removeItem: (id) => apiClient.delete(`/studies/items/${id}`),

  regions: () => apiClient.get('/studies/regions'),
  saveRegion: (data, id = null) =>
    id ? apiClient.put(`/studies/regions/${id}`, data) : apiClient.post('/studies/regions', data),
  removeRegion: (id) => apiClient.delete(`/studies/regions/${id}`),

  dollarRates: () => apiClient.get('/studies/dollar-rates'),
  recordDollar: (data) => apiClient.post('/studies/dollar-rates', data),
  removeDollar: (id) => apiClient.delete(`/studies/dollar-rates/${id}`),
}
