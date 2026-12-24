import apiClient from '@/services/apiClient'

const resource = '/accounting/account-mappings'

export default {
  // جلب كل التوجيهات
  get() {
    return apiClient.get(resource)
  },

  // إنشاء مفتاح ربط محاسبي مخصص جديد
  create(payload) {
    return apiClient.post(resource, payload)
  },

  // تحديث توجيه معين (يدعم تمرير كائن { account_id, name } أو accountId مباشرة للتوافق)
  update(id, payload) {
    const body =
      payload && typeof payload === 'object'
        ? payload
        : { account_id: payload }
    return apiClient.put(`${resource}/${id}`, body)
  },

  // حذف مفتاح ربط مخصص (غير نظامي)
  delete(id) {
    return apiClient.delete(`${resource}/${id}`)
  },

  // جلب الحسابات المرشحة للربط (الحركية افتراضياً، أو الرئيسية مع { group: 1 } لمفاتيح المجلّدات)
  getCandidates(params = {}) {
    return apiClient.get(`${resource}/candidates`, { params })
  },
}
