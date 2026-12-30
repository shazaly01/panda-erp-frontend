import apiClient from '@/services/apiClient'

const resource = '/hr/leave-requests'

export default {
  // جلب قائمة الإجازات (الفلاتر: status و leave_type_id و search)
  get: (params = {}) => apiClient.get(resource, { params }),

  // employee_id لمن يدير الإجازات فقط، وبدونه الطلب لصاحب الحساب
  create: (payload) => apiClient.post(resource, payload),
  update: (id, payload) => apiClient.put(`${resource}/${id}`, payload),
  delete: (id) => apiClient.delete(`${resource}/${id}`),

  // القرارات. confirm_payroll بعد أن يعرف المستخدم أن الراتب مُرحّل ولن يتغير من نفسه
  review: (id) => apiClient.get(`${resource}/${id}/review`),
  approve: (id, payload = {}) => apiClient.post(`${resource}/${id}/approve`, payload),
  reject: (id, reason) => apiClient.post(`${resource}/${id}/reject`, { reason }),
  cancel: (id, payload) => apiClient.post(`${resource}/${id}/cancel`, payload),
  returnEarly: (id, payload) => apiClient.post(`${resource}/${id}/return`, payload),

  // الأنواع والأرصدة
  types: () => apiClient.get('/hr/leave-types'),
  createType: (payload) => apiClient.post('/hr/leave-types', payload),
  updateType: (id, payload) => apiClient.put(`/hr/leave-types/${id}`, payload),
  deleteType: (id) => apiClient.delete(`/hr/leave-types/${id}`),
  balances: (params) => apiClient.get('/hr/leave-balances', { params }),
  updateBalance: (payload) => apiClient.put('/hr/leave-balances', payload),

  // شاشة «طلباتي»: رصيد الموظف صاحب الحساب وإجازاته وسلفه
  mine: () => apiClient.get('/hr/my-requests'),
}
