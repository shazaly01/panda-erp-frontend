import { defineStore } from 'pinia'
import { ref } from 'vue'
import custodyService from '../services/custody.service'

export const useCustodyStore = defineStore('hrCustody', () => {
  // ==========================
  // 1. State
  // ==========================
  const custodies = ref([])
  const singleCustody = ref(null)
  const summary = ref(null)
  const categories = ref([])
  const activeCategories = ref([])
  const employeeClearance = ref(null)

  const pagination = ref({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 15,
  })

  const loading = ref(false)
  const summaryLoading = ref(false)
  const categoriesLoading = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Custodies Actions
  // ==========================
  async function fetchCustodies(filters = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await custodyService.get(filters)
      custodies.value = response.data?.data || []
      if (response.data?.meta) {
        pagination.value = response.data.meta
      }
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل قائمة العهد العينية.'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  async function fetchSummary() {
    summaryLoading.value = true
    try {
      const response = await custodyService.summary()
      summary.value = response.data?.data || null
      return summary.value
    } catch (err) {
      console.error('فشل جلب ملخص العهد', err)
      return null
    } finally {
      summaryLoading.value = false
    }
  }

  async function fetchCustodyById(id) {
    loading.value = true
    error.value = null
    try {
      const response = await custodyService.find(id)
      singleCustody.value = response.data?.data || null
      return singleCustody.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل جلب تفاصيل العهدة.'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function createCustody(payload) {
    const response = await custodyService.create(payload)
    return response.data?.data
  }

  async function updateCustody(id, payload) {
    const response = await custodyService.update(id, payload)
    const updated = response.data?.data
    syncCustodyInList(updated)
    return updated
  }

  async function deleteCustody(id) {
    await custodyService.delete(id)
    custodies.value = custodies.value.filter((item) => item.id !== id)
    if (pagination.value.total > 0) {
      pagination.value.total -= 1
    }
  }

  // --- حركات دورة حياة العهدة ---
  async function runCustodyAction(actionName, id, payload = {}) {
    const methodMap = {
      assign: custodyService.assignToMany,
      return_to_stock: custodyService.returnFromEmployee,
      transfer: custodyService.transfer,
      maintenance_in: custodyService.sendToMaintenance,
      maintenance_out: custodyService.returnFromMaintenance,
      mark_damaged: custodyService.markAsDamaged,
      mark_lost: custodyService.markAsLost,
      retire: custodyService.retire,
    }

    const fn = methodMap[actionName]
    if (!fn) {
      throw new Error(`إجراء غير معروف: ${actionName}`)
    }

    const response = await fn(id, payload)
    const updated = response.data?.data
    syncCustodyInList(updated)
    return updated
  }

  async function adjustQuantity(id, payload) {
    const response = await custodyService.adjustQuantity(id, payload)
    const updated = response.data?.data
    syncCustodyInList(updated)
    return updated
  }

  async function receiveCustody(id, payload) {
    const response = await custodyService.receive(id, payload)
    const updated = response.data?.data
    syncCustodyInList(updated)
    return updated
  }

  // أصناف سبق تسجيلها بنفس الاسم، لتُزاد كميتها بدل تكرار الصنف
  async function fetchSimilarCustodies(name) {
    const response = await custodyService.get({ similar_name: name, per_page: 3 })
    return response.data?.data || []
  }

  async function assignToEmployee(employeeId, payload) {
    const response = await custodyService.assignToEmployee(employeeId, payload)
    employeeClearance.value = response.data?.data || null
    return employeeClearance.value
  }

  async function receiveFromEmployee(employeeId, payload) {
    const response = await custodyService.receiveFromEmployee(employeeId, payload)
    employeeClearance.value = response.data?.data || null
    return employeeClearance.value
  }

  async function createFromPurchaseIssue(payload) {
    const response = await custodyService.createFromPurchaseIssue(payload)
    return response.data?.data || []
  }

  async function fetchEmployeeClearance(employeeId, params = {}) {
    try {
      const response = await custodyService.getEmployeeClearance(employeeId, params)
      employeeClearance.value = response.data?.data || null
      return employeeClearance.value
    } catch (err) {
      console.error('فشل جلب حالة إخلاء الطرف', err)
      throw err
    }
  }

  // ==========================
  // 3. Categories Actions
  // ==========================
  async function fetchActiveCategories() {
    categoriesLoading.value = true
    try {
      const response = await custodyService.getCategories({ all: 1 })
      activeCategories.value = response.data?.data || []
      return activeCategories.value
    } catch (err) {
      console.error('فشل جلب تصنيفات العهد', err)
      return []
    } finally {
      categoriesLoading.value = false
    }
  }

  async function fetchCategories(params = { per_page: 50 }) {
    categoriesLoading.value = true
    try {
      const response = await custodyService.getCategories(params)
      categories.value = response.data?.data || []
      return categories.value
    } catch (err) {
      console.error('فشل تحميل التصنيفات', err)
      return []
    } finally {
      categoriesLoading.value = false
    }
  }

  async function createCategory(payload) {
    const response = await custodyService.createCategory(payload)
    await Promise.all([fetchCategories(), fetchActiveCategories()])
    return response.data?.data
  }

  async function updateCategory(id, payload) {
    const response = await custodyService.updateCategory(id, payload)
    await Promise.all([fetchCategories(), fetchActiveCategories()])
    return response.data?.data
  }

  async function deleteCategory(id) {
    await custodyService.deleteCategory(id)
    await Promise.all([fetchCategories(), fetchActiveCategories()])
  }

  // ==========================
  // Helpers
  // ==========================
  function syncCustodyInList(updated) {
    if (!updated) return
    const idx = custodies.value.findIndex((c) => c.id === updated.id)
    if (idx !== -1) {
      custodies.value[idx] = updated
    }
    if (singleCustody.value && singleCustody.value.id === updated.id) {
      singleCustody.value = updated
    }
  }

  return {
    custodies,
    singleCustody,
    summary,
    categories,
    activeCategories,
    employeeClearance,
    pagination,
    loading,
    summaryLoading,
    categoriesLoading,
    error,
    fetchCustodies,
    fetchSummary,
    fetchCustodyById,
    createCustody,
    updateCustody,
    deleteCustody,
    runCustodyAction,
    adjustQuantity,
    receiveCustody,
    fetchSimilarCustodies,
    assignToEmployee,
    receiveFromEmployee,
    createFromPurchaseIssue,
    fetchEmployeeClearance,
    fetchActiveCategories,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  }
})
