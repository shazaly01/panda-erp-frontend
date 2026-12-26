import { onUnmounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { errorMessage } from './useFormErrors'

/**
 * قائمة مقسمة إلى صفحات مع بحث مؤجل. آخر طلب فقط هو الذي يُعرض.
 *
 * @param {(params: Object) => Promise} request
 * @param {() => Object} filters
 */
export function usePagedList(request, filters = () => ({})) {
  const toast = useToast()
  const items = ref([])
  const meta = ref({})
  const loading = ref(false)
  let latest = 0
  let timer = null

  const load = async (page = 1) => {
    clearTimeout(timer)
    const current = ++latest
    loading.value = true

    try {
      const given = Object.entries({ ...filters(), page })
      const params = Object.fromEntries(given.filter(([, v]) => v !== '' && v !== null))
      const { data } = await request(params)
      if (current !== latest) return
      items.value = data.data
      meta.value = data.meta || {}
    } catch (error) {
      if (current === latest) toast.error(errorMessage(error, 'تعذر تحميل القائمة.'))
    } finally {
      if (current === latest) loading.value = false
    }
  }

  const reload = () => load(meta.value.current_page || 1)

  const search = () => {
    clearTimeout(timer)
    timer = setTimeout(() => load(1), 400)
  }

  onUnmounted(() => clearTimeout(timer))

  return { items, meta, loading, load, reload, search }
}
