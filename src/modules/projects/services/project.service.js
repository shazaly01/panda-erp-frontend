import apiClient from '@/services/apiClient'

const base = '/projects'

export default {
  get: (params) => apiClient.get(base, { params }),
  find: (id) => apiClient.get(`${base}/${id}`),
  create: (payload) => apiClient.post(base, payload),
  update: (id, payload) => apiClient.put(`${base}/${id}`, payload),
  delete: (id) => apiClient.delete(`${base}/${id}`),

  // إيراد كل مشروع ومصروفه وربحه لسنة مالية
  yearOverview: (fiscalYearId) =>
    apiClient.get(`${base}/year-overview`, { params: { fiscal_year_id: fiscalYearId } }),

  // نصيب المشرفين
  settlementPreview: (id, fiscalYearId) =>
    apiClient.get(`${base}/${id}/settlement-preview`, { params: { fiscal_year_id: fiscalYearId } }),
  settle: (id, fiscalYearId) =>
    apiClient.post(`${base}/${id}/settle`, { fiscal_year_id: fiscalYearId }),
  cancelSettlement: (id, reason) => apiClient.post(`${base}/settlements/${id}/cancel`, { reason }),
  supervisorBalances: () => apiClient.get(`${base}/supervisors/balances`),
  paySupervisor: (payload) => apiClient.post(`${base}/supervisors/pay`, payload),
}
