import { defineStore } from 'pinia'
import { ref } from 'vue'
import leaveService from '../services/leave.service'

export const useLeaveStore = defineStore('hrLeave', () => {
  const leaves = ref([])
  const types = ref([])
  const pagination = ref({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 15,
  })
  const loading = ref(false)

  async function fetchLeaves(filters = {}) {
    loading.value = true
    try {
      const { data } = await leaveService.get(filters)
      leaves.value = data.data
      pagination.value = data.meta
    } finally {
      loading.value = false
    }
  }

  async function fetchTypes() {
    const { data } = await leaveService.types()
    types.value = data.data
  }

  return { leaves, types, pagination, loading, fetchLeaves, fetchTypes }
})
