import apiClient from '@/services/apiClient'

const base = '/kitchen'

export default {
  // الأقسام
  sections: (params) => apiClient.get(`${base}/sections`, { params }),
  sectionOptions: () => apiClient.get(`${base}/sections/options`),
  findSection: (id) => apiClient.get(`${base}/sections/${id}`),
  createSection: (payload) => apiClient.post(`${base}/sections`, payload),
  updateSection: (id, payload) => apiClient.put(`${base}/sections/${id}`, payload),
  deleteSection: (id) => apiClient.delete(`${base}/sections/${id}`),
  countSheet: (id) => apiClient.get(`${base}/sections/${id}/count-sheet`),
  dishes: (id) => apiClient.get(`${base}/sections/${id}/dishes`),
  lastIssue: (id) => apiClient.get(`${base}/sections/${id}/last-issue`),

  // التسليم والجرد
  handover: (id, payload) => apiClient.post(`${base}/sections/${id}/handover`, payload),
  shifts: (params) => apiClient.get(`${base}/shifts`, { params }),
  findShift: (id) => apiClient.get(`${base}/shifts/${id}`),
  correctCounts: (id, counts) => apiClient.put(`${base}/shifts/${id}/counts`, { counts }),
  changeCook: (id, cookId) => apiClient.patch(`${base}/shifts/${id}/cook`, { cook_id: cookId }),

  // التالف والضيافة والإرجاع
  createMovement: (id, payload) => apiClient.post(`${base}/sections/${id}/movements`, payload),
  deleteMovement: (id) => apiClient.delete(`${base}/movements/${id}`),

  // الطباخون
  cooks: (params) => apiClient.get(`${base}/cooks`, { params }),
  createCook: (payload) => apiClient.post(`${base}/cooks`, payload),
  updateCook: (id, payload) => apiClient.put(`${base}/cooks/${id}`, payload),
  deleteCook: (id) => apiClient.delete(`${base}/cooks/${id}`),

  // التقارير: quantities | variance | section-costs | losses | alerts
  report: (name, params) => apiClient.get(`${base}/reports/${name}`, { params }),
}
