import { defineStore } from 'pinia'
import { ref } from 'vue'
import journalEntryService from '../services/journalEntry.service'

const createDefaultFilters = () => ({
  page: 1,
  search: '',
  source: '',
  status: '',
  start_date: '',
  end_date: '',
})

export const useJournalEntryStore = defineStore('journalEntry', () => {
  // ==========================
  // 1. State
  // ==========================
  const entries = ref([])
  const pagination = ref({})
  const currentEntry = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const listFilters = ref(createDefaultFilters())

  let latestRequestId = 0

  // ==========================
  // 2. Helpers
  // ==========================
  function setListFilters(partialFilters = {}) {
    if (!partialFilters || typeof partialFilters !== 'object') return

    const nextFilters = {
      ...listFilters.value,
      ...partialFilters,
    }

    const parsedPage = Number(nextFilters.page)
    nextFilters.page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1
    nextFilters.search = nextFilters.search ?? ''
    nextFilters.source = nextFilters.source ?? ''
    nextFilters.status = nextFilters.status ?? ''
    nextFilters.start_date = nextFilters.start_date ?? ''
    nextFilters.end_date = nextFilters.end_date ?? ''

    listFilters.value = nextFilters
  }

  function resetListFilters() {
    listFilters.value = createDefaultFilters()
  }

  // ==========================
  // 3. Actions
  // ==========================
  async function fetchEntries(params = null) {
    if (params && typeof params === 'object') {
      setListFilters(params)
    }

    const requestId = ++latestRequestId
    loading.value = true
    error.value = null

    try {
      const response = await journalEntryService.get({ ...listFilters.value })

      // تجاهل الاستجابات المتأخرة إذا تم إطلاق طلب أحدث منها
      if (requestId !== latestRequestId) return

      const responseData = response.data?.data || []
      const responseMeta = response.data?.meta || {}
      const currentPage = Number(responseMeta.current_page) || listFilters.value.page || 1
      const lastPage = Number(responseMeta.last_page) || 1

      // إذا أصبحت الصفحة الحالية فارغة بعد تعديل أو ترحيل أو حذف، ننتقل تلقائياً لآخر صفحة صالحة
      if (responseData.length === 0 && currentPage > 1 && currentPage > lastPage) {
        return await fetchEntries({ page: lastPage })
      }

      entries.value = responseData
      pagination.value = responseMeta
      listFilters.value.page = currentPage
    } catch (err) {
      if (requestId !== latestRequestId) return
      error.value = 'فشل في تحميل القيود اليومية.'
      console.error(err)
      entries.value = []
      throw err
    } finally {
      if (requestId === latestRequestId) {
        loading.value = false
      }
    }
  }

  async function fetchEntry(id) {
    loading.value = true
    error.value = null
    currentEntry.value = null
    try {
      const response = await journalEntryService.find(id)
      currentEntry.value = response.data?.data || response.data
    } catch (err) {
      error.value = 'فشل في تحميل تفاصيل القيد.'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  async function createEntry(payload) {
    loading.value = true
    error.value = null
    try {
      const response = await journalEntryService.create(payload)
      return response
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إنشاء القيد.'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateEntry(id, payload) {
    loading.value = true
    error.value = null
    try {
      const response = await journalEntryService.update(id, payload)
      return response
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحديث القيد.'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function postEntry(id) {
    loading.value = true
    try {
      await journalEntryService.postEntry(id)

      if (currentEntry.value && currentEntry.value.id === id) {
        currentEntry.value.status = 'posted'
        currentEntry.value.status_label = 'مُرحل'
      }
      const entryInList = entries.value.find((e) => e.id === id)
      if (entryInList) {
        entryInList.status = 'posted'
        entryInList.status_label = 'مُرحل'
      }
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل ترحيل القيد'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function deleteEntry(id) {
    loading.value = true
    error.value = null
    try {
      await journalEntryService.delete(id)
      entries.value = entries.value.filter((e) => e.id !== id)
    } catch (err) {
      error.value = err.response?.data?.message || 'لا يمكن حذف قيد مُرحل.'
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    entries,
    pagination,
    currentEntry,
    loading,
    error,
    listFilters,
    setListFilters,
    resetListFilters,
    fetchEntries,
    fetchEntry,
    createEntry,
    updateEntry,
    postEntry,
    deleteEntry,
  }
})
