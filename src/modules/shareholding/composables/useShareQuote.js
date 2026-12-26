import { onUnmounted, ref, watch } from 'vue'
import service from '../services/shareholding.service'

/**
 * حساب المطلوب وأثر المبلغ من الخادم أثناء الكتابة. لا يحفظ شيئاً.
 *
 * @param {() => Object|null} params معاملات الحساب، أو null إذا لم تكتمل
 * @param {(error: Error) => void} onError
 */
export function useShareQuote(params, onError) {
  const quote = ref(null)
  const quoting = ref(false)
  let timer = null
  let controller = null

  const stop = () => {
    clearTimeout(timer)
    controller?.abort()
  }

  watch(
    () => JSON.stringify(params()),
    () => {
      stop()
      const current = params()
      if (!current) {
        quote.value = null
        quoting.value = false
        return
      }

      quoting.value = true
      timer = setTimeout(async () => {
        const request = new AbortController()
        controller = request
        try {
          const { data } = await service.quote(current, request.signal)
          if (request.signal.aborted) return
          quote.value = data.data
          onError(null)
        } catch (error) {
          if (request.signal.aborted) return
          onError(error)
        }
        quoting.value = false
      }, 300)
    },
    { immediate: true },
  )

  onUnmounted(stop)

  return { quote, quoting }
}
