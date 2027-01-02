import apiClient from '@/services/apiClient'

export default {
  list: (params) => apiClient.get('/studies', { params }),
  get: (id) => apiClient.get(`/studies/${id}`),
  create: (data) => apiClient.post('/studies', data),
  update: (id, data) => apiClient.put(`/studies/${id}`, data),
  remove: (id) => apiClient.delete(`/studies/${id}`),
  readiness: (id) => apiClient.get(`/studies/${id}/readiness`),
  preview: (id, regionId) =>
    apiClient.get(`/studies/${id}/preview`, { params: { region_id: regionId } }),
  changeStatus: (id, status) => apiClient.post(`/studies/${id}/status`, { status }),
  uploadPhoto: (id, file) => {
    const data = new FormData()
    data.append('photo', file)
    return apiClient.post(`/studies/${id}/photo`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  startProject: (id, data) => apiClient.post(`/studies/${id}/start-project`, data),
  projects: (id) => apiClient.get(`/studies/${id}/projects`),
}
