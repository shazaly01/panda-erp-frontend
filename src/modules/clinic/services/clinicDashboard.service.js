// src/modules/clinic/services/clinicDashboard.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/dashboard'

const sanitizeParams = (params = {}) => {
  const cleaned = {}

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value
    }
  })

  return cleaned
}

export default {
  // جلب إحصائيات لوحة التحكم اليومية (يدعم الفلترة بـ date و medical_center_id)
  get(params = {}) {
    return apiClient.get(resource, {
      params: sanitizeParams(params),
    })
  },
}
