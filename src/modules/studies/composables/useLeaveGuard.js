import { onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'

/**
 * سؤال قبل ترك شاشة فيها ما لم يُحفظ. يُعرض بمكوّن LeaveConfirm
 *
 * @param {() => boolean} hasChanges
 */
export function useLeaveGuard(hasChanges) {
  const isAsking = ref(false)
  let resolveAnswer = null

  const answer = (leave) => {
    isAsking.value = false
    resolveAnswer?.(leave)
    resolveAnswer = null
  }

  onBeforeRouteLeave(() => {
    if (!hasChanges()) return true
    isAsking.value = true
    return new Promise((resolve) => {
      resolveAnswer = resolve
    })
  })

  // إغلاق المتصفح أو تحديث الصفحة
  const warn = (event) => {
    if (hasChanges()) event.preventDefault()
  }
  onMounted(() => window.addEventListener('beforeunload', warn))
  onBeforeUnmount(() => window.removeEventListener('beforeunload', warn))

  return { isAsking, answer }
}
