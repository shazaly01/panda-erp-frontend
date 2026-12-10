// src/modules/clinic/stores/clinicAuthStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import clinicAuthService from '../services/clinicAuth.service'
import { useAuthStore } from '@/stores/authStore'
import { useAppStore } from '@/stores/appStore'

const CLINIC_CONTEXT_STORAGE_KEY = 'clinic_context'
const CLINIC_ACTIVE_CENTER_STORAGE_KEY = 'clinic_active_center_id'

const readStoredJson = (key) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    localStorage.removeItem(key)
    return null
  }
}

const readStoredCenterId = () => {
  const raw = localStorage.getItem(CLINIC_ACTIVE_CENTER_STORAGE_KEY)
  if (!raw) return null
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

export const useClinicAuthStore = defineStore('clinicAuth', () => {
  const authStore = useAuthStore()

  // ==========================
  // 1. State
  // ==========================
  const clinicContext = ref(readStoredJson(CLINIC_CONTEXT_STORAGE_KEY))
  const activeCenterId = ref(readStoredCenterId())
  const devices = ref([])
  const loading = ref(false)
  const devicesLoading = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Getters
  // ==========================
  const isAuthenticated = computed(() => authStore.isAuthenticated && Boolean(clinicContext.value))

  const isClinicAdmin = computed(() => Boolean(clinicContext.value?.is_clinic_admin))

  const isDoctor = computed(() => Boolean(clinicContext.value?.is_doctor))

  const doctorProfile = computed(() => clinicContext.value?.doctor || null)

  const staffAssignments = computed(() =>
    Array.isArray(clinicContext.value?.staff_assignments)
      ? clinicContext.value.staff_assignments
      : [],
  )

  const accessibleCenters = computed(() =>
    Array.isArray(clinicContext.value?.accessible_centers)
      ? clinicContext.value.accessible_centers
      : [],
  )

  const hasMultipleCenters = computed(() => accessibleCenters.value.length > 1)

  const activeCenter = computed(() => {
    if (activeCenterId.value === null) return null
    return (
      accessibleCenters.value.find(
        (center) => Number(center.id) === Number(activeCenterId.value),
      ) || null
    )
  })

  const clinicPermissions = computed(() =>
    Array.isArray(clinicContext.value?.permissions) ? clinicContext.value.permissions : [],
  )

  // تحديد الوجهة الافتراضية الذكية فور تسجيل الدخول حسب دور المستخدم
  const defaultLandingKey = computed(() => {
    if (isDoctor.value) return 'doctor-room'
    if (isClinicAdmin.value) return 'dashboard'
    return 'reception-queue'
  })

  // ==========================
  // 3. Helpers
  // ==========================
  const syncActiveCenterWithAccessible = () => {
    const centers = accessibleCenters.value
    if (centers.length === 0) {
      activeCenterId.value = null
      localStorage.removeItem(CLINIC_ACTIVE_CENTER_STORAGE_KEY)
      return
    }

    const currentId = activeCenterId.value
    const existsInAccessible =
      currentId !== null && centers.some((center) => Number(center.id) === Number(currentId))

    if (!existsInAccessible) {
      const firstCenterId = Number(centers[0].id)
      activeCenterId.value = firstCenterId
      localStorage.setItem(CLINIC_ACTIVE_CENTER_STORAGE_KEY, String(firstCenterId))
    }
  }

  const setClinicContext = (contextPayload) => {
    clinicContext.value = contextPayload || null
    if (contextPayload) {
      localStorage.setItem(CLINIC_CONTEXT_STORAGE_KEY, JSON.stringify(contextPayload))
      syncActiveCenterWithAccessible()
    } else {
      localStorage.removeItem(CLINIC_CONTEXT_STORAGE_KEY)
      activeCenterId.value = null
      localStorage.removeItem(CLINIC_ACTIVE_CENTER_STORAGE_KEY)
    }
  }

  const setActiveCenter = (centerId, { allowNull = false } = {}) => {
    if (centerId === null || centerId === undefined || centerId === '') {
      if (allowNull) {
        activeCenterId.value = null
        localStorage.removeItem(CLINIC_ACTIVE_CENTER_STORAGE_KEY)
      }
      return
    }

    const numericId = Number(centerId)
    const isAllowed = accessibleCenters.value.some((center) => Number(center.id) === numericId)
    if (!isAllowed) return

    activeCenterId.value = numericId
    localStorage.setItem(CLINIC_ACTIVE_CENTER_STORAGE_KEY, String(numericId))
  }

  const can = (permissionName) => {
    if (!permissionName) return true
    if (isClinicAdmin.value || authStore.can(permissionName)) return true
    return clinicPermissions.value.includes(permissionName)
  }

  const clearClinicSession = () => {
    clinicContext.value = null
    activeCenterId.value = null
    devices.value = []
    error.value = null
    localStorage.removeItem(CLINIC_CONTEXT_STORAGE_KEY)
    localStorage.removeItem(CLINIC_ACTIVE_CENTER_STORAGE_KEY)
  }

  // ==========================
  // 4. Actions
  // ==========================

  // تسجيل الدخول إلى نظام العيادات ومزامنة التوكن مع المخزن العام
  async function login(credentials) {
    loading.value = true
    error.value = null
    try {
      const payload = {
        device_name: 'clinic-web-browser',
        ...credentials,
      }
      const response = await clinicAuthService.login(payload)
      const { access_token, user, clinic_context } = response.data

      authStore.token = access_token
      authStore.user = user
      localStorage.setItem('token', access_token)
      localStorage.setItem('user', JSON.stringify(user))

      setClinicContext(clinic_context)

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تسجيل الدخول إلى نظام العيادات'
      throw err
    } finally {
      loading.value = false
    }
  }

  // تحديث بيانات المستخدم وسياق العيادات من الخادم
  async function fetchMe() {
    loading.value = true
    error.value = null
    try {
      const response = await clinicAuthService.me()
      const { user, clinic_context } = response.data

      if (user) {
        authStore.user = user
        localStorage.setItem('user', JSON.stringify(user))
      }

      setClinicContext(clinic_context)

      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل بيانات جلسة العيادات'
      throw err
    } finally {
      loading.value = false
    }
  }

  // جلب قائمة الأجهزة والجلسات النشطة
  async function fetchDevices() {
    devicesLoading.value = true
    error.value = null
    try {
      const response = await clinicAuthService.getDevices()
      const list = response.data?.data ?? response.data
      devices.value = Array.isArray(list) ? list : []
      return devices.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل قائمة الأجهزة النشطة'
      throw err
    } finally {
      devicesLoading.value = false
    }
  }

  // إنهاء جلسة جهاز محدد
  async function revokeDevice(tokenId) {
    devicesLoading.value = true
    error.value = null
    try {
      const response = await clinicAuthService.revokeDevice(tokenId)
      devices.value = devices.value.filter((device) => Number(device.id) !== Number(tokenId))
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إنهاء جلسة الجهاز'
      throw err
    } finally {
      devicesLoading.value = false
    }
  }

  // تسجيل الخروج الآمن وتنظيف الجلسة المحلية بالكامل
  async function logout(redirectPath = '/login') {
    loading.value = true
    try {
      clearClinicSession()
      await clinicAuthService.logout()
    } catch (err) {
      console.error('Clinic logout API call failed, clearing local session anyway:', err)
    } finally {
      const appStore = useAppStore()
      appStore.clearAppSession()

      clearClinicSession()
      authStore.user = null
      authStore.token = null
      authStore.returnUrl = null

      localStorage.removeItem('token')
      localStorage.removeItem('user')

      loading.value = false
      window.location.href = redirectPath
    }
  }

  return {
    clinicContext,
    activeCenterId,
    devices,
    loading,
    devicesLoading,
    error,
    isAuthenticated,
    isClinicAdmin,
    isDoctor,
    doctorProfile,
    staffAssignments,
    accessibleCenters,
    hasMultipleCenters,
    activeCenter,
    clinicPermissions,
    defaultLandingKey,
    setClinicContext,
    setActiveCenter,
    can,
    clearClinicSession,
    login,
    fetchMe,
    fetchDevices,
    revokeDevice,
    logout,
  }
})
