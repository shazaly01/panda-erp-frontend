import apiClient from '@/services/apiClient'

const base = '/loyalty'

export default {
  // الكاشير وقت البيع
  lookup: (params) => apiClient.get(`${base}/members/lookup`, { params }),
  quote: (payload) => apiClient.post(`${base}/quote`, payload),
  approvers: () => apiClient.get(`${base}/approvers`),
  approveRedemption: (payload) => apiClient.post(`${base}/redemptions/approve`, payload),
  setMyPin: (payload) => apiClient.put(`${base}/my-pin`, payload),

  // الأعضاء
  members: (params) => apiClient.get(`${base}/members`, { params }),
  findMember: (id) => apiClient.get(`${base}/members/${id}`),
  createMember: (payload) => apiClient.post(`${base}/members`, payload),
  enrollCustomers: (payload) => apiClient.post(`${base}/members/bulk`, payload),
  setMemberActive: (id, isActive) =>
    apiClient.patch(`${base}/members/${id}`, { is_active: isActive }),
  transferMember: (id, payload) => apiClient.post(`${base}/members/${id}/transfer`, payload),
  memberPoints: (id, params) => apiClient.get(`${base}/members/${id}/points`, { params }),
  adjustPoints: (id, payload) => apiClient.post(`${base}/members/${id}/adjust`, payload),

  // الشرائح والمستويات والإعدادات
  segments: (params) => apiClient.get(`${base}/segments`, { params }),
  createSegment: (payload) => apiClient.post(`${base}/segments`, payload),
  updateSegment: (id, payload) => apiClient.put(`${base}/segments/${id}`, payload),
  deleteSegment: (id) => apiClient.delete(`${base}/segments/${id}`),
  levels: () => apiClient.get(`${base}/levels`),
  createLevel: (payload) => apiClient.post(`${base}/levels`, payload),
  updateLevel: (id, payload) => apiClient.put(`${base}/levels/${id}`, payload),
  deleteLevel: (id) => apiClient.delete(`${base}/levels/${id}`),
  settings: () => apiClient.get(`${base}/settings`),
  updateSettings: (payload) => apiClient.put(`${base}/settings`, payload),

  // العروض
  offers: (params) => apiClient.get(`${base}/offers`, { params }),
  findOffer: (id) => apiClient.get(`${base}/offers/${id}`),
  createOffer: (payload) => apiClient.post(`${base}/offers`, payload),
  updateOffer: (id, payload) => apiClient.put(`${base}/offers/${id}`, payload),
  deleteOffer: (id) => apiClient.delete(`${base}/offers/${id}`),
  duplicateOffer: (id) => apiClient.post(`${base}/offers/${id}/duplicate`),
  stopOffer: (id) => apiClient.post(`${base}/offers/${id}/stop`),
  previewOffer: (payload) => apiClient.post(`${base}/offers/preview`, payload),

  // التقارير: offers | liability | review
  report: (name, params) => apiClient.get(`${base}/reports/${name}`, { params }),
}
