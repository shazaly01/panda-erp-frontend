import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { errorMessage } from '@/composables/useFormErrors'

/**
 * تقرير يُعاد تحميله عند تغيير الفلاتر، ويُهمل رد فلتر سابق وصل متأخراً
 *
 * @param {() => object} filters الفلاتر الحالية
 * @param {(filters: object) => Promise} request
 */
export function useKitchenReport(filters, request) {
  const toast = useToast()
  const report = ref(null)
  const loading = ref(true)
  let lastRequest = 0

  const load = async () => {
    const current = ++lastRequest
    loading.value = true
    try {
      const { data } = await request(filters())
      if (current === lastRequest) report.value = data
    } catch (error) {
      if (current === lastRequest) toast.error(errorMessage(error, 'تعذر تحميل التقرير.'))
    } finally {
      if (current === lastRequest) loading.value = false
    }
  }

  watch(filters, load, { immediate: true, deep: true })

  return { report, loading, load }
}
