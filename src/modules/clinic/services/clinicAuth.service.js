// src/modules/clinic/services/clinicAuth.service.js
import apiClient from '@/services/apiClient'

const resource = '/clinic/auth'

export default {
  // تسجيل دخول طاقم العيادات (رقم الهاتف أو اسم المستخدم أو البريد + كلمة المرور + اسم الجهاز)
  login(credentials) {
    return apiClient.post(`${resource}/login`, credentials)
  },

  // جلب بيانات المستخدم الحالي وسياق عمله في العيادات (clinic_context)
  me() {
    return apiClient.get(`${resource}/me`)
  },

  // جلب قائمة الأجهزة والجلسات النشطة للمستخدم الحالي
  getDevices() {
    return apiClient.get(`${resource}/devices`)
  },

  // إنهاء جلسة جهاز محدد عن بُعد
  revokeDevice(tokenId) {
    return apiClient.delete(`${resource}/devices/${tokenId}`)
  },

  // تسجيل الخروج من الجهاز الحالي فقط
  logout() {
    return apiClient.post(`${resource}/logout`)
  },
}
