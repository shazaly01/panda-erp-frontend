import apiClient from '@/services/apiClient'

export default {
  settings: () => apiClient.get('/studies/settings'),
  saveSettings: (data) => apiClient.put('/studies/settings', data),
  notifications: (params) => apiClient.get('/studies/notifications', { params }),
  send: (data) => apiClient.post('/studies/notifications', data),
}
