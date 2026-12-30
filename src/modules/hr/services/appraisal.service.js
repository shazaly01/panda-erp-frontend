import apiClient from '@/services/apiClient'

const base = '/hr/appraisals'

export default {
  // تقييم فريقي
  teamContext: () => apiClient.get(`${base}/team`),
  teamDay: (params) => apiClient.get(`${base}/team/day`, { params }),
  saveTeamDay: (payload) => apiClient.post(`${base}/team/day`, payload),
  teamMonth: (params) => apiClient.get(`${base}/team/month`, { params }),
  saveTeamMonth: (payload) => apiClient.post(`${base}/team/month`, payload),

  // نتائج الشهر
  results: (params) => apiClient.get(base, { params }),
  employeeResult: (id, month) => apiClient.get(`${base}/employees/${id}`, { params: { month } }),
  employeeHistory: (id) => apiClient.get(`${base}/employees/${id}/history`),
  closeMonth: (month) => apiClient.post(`${base}/close`, { month }),
  reopen: (id, month, reason) =>
    apiClient.post(`${base}/employees/${id}/reopen`, { month, reason }),

  // الإعداد
  policy: () => apiClient.get(`${base}/policy`),
  savePolicy: (payload) => apiClient.put(`${base}/policy`, payload),
}
