import apiClient from '@/services/apiClient'

const base = '/hr/employee-actions'

// الإجراءات الوظيفية: النقل والترقية وإنهاء الخدمة والعودة إليها
export default {
  list: (params) => apiClient.get(base, { params }),
  find: (id) => apiClient.get(`${base}/${id}`),

  // من ملف الموظف
  context: (employeeId) => apiClient.get(`/hr/employees/${employeeId}/actions/context`),
  history: (employeeId) => apiClient.get(`/hr/employees/${employeeId}/actions`),
  create: (employeeId, payload) => apiClient.post(`/hr/employees/${employeeId}/actions`, payload),

  approve: (id) => apiClient.post(`${base}/${id}/approve`),
  execute: (id) => apiClient.post(`${base}/${id}/execute`),
  reject: (id, reason) => apiClient.post(`${base}/${id}/reject`, { reason }),
  cancel: (id, reason) => apiClient.post(`${base}/${id}/cancel`, { reason }),
}
