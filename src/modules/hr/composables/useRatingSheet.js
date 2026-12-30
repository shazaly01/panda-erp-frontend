import { computed, nextTick, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useToast } from 'vue-toastification'
import { errorMessage } from '@/composables/useFormErrors'

/**
 * ورقة تقييم الفريق (يوم أو شهر): تحميلها، وما تغيّر فيها ولم يُحفظ، وحفظه مرة واحدة
 *
 * @param {Object} options
 * @param {Function} options.fetch () => طلب تحميل الورقة
 * @param {Function} options.send (ratings) => طلب الحفظ
 * @param {Function} options.toDraft (item) => القيم القابلة للتعديل كما هي محفوظة
 * @param {Function} options.toPayload (item, draft) => ما يُرسل للخادم
 * @param {Function} options.hasProblem (item, draft) => هل ينقص هذا التقييم شيء؟
 */
export function useRatingSheet({ fetch, send, toDraft, toPayload, hasProblem }) {
  const toast = useToast()
  const sheet = ref(null)
  const drafts = ref({})
  const loading = ref(false)
  const saving = ref(false)
  const loadError = ref('')
  const showProblems = ref(false)
  let lastRequest = 0

  const items = computed(() => sheet.value?.items || [])
  const changed = computed(() =>
    items.value.filter(
      (item) =>
        !item.is_locked &&
        JSON.stringify(drafts.value[item.employee.id]) !== JSON.stringify(toDraft(item)),
    ),
  )

  const load = async ({ keepSheet = false } = {}) => {
    const request = ++lastRequest
    loading.value = true
    loadError.value = ''
    if (!keepSheet) sheet.value = null
    try {
      const { data } = await fetch()
      if (request !== lastRequest) return
      drafts.value = Object.fromEntries(
        data.data.items.map((item) => [item.employee.id, toDraft(item)]),
      )
      sheet.value = data.data
      showProblems.value = false
    } catch (error) {
      if (request !== lastRequest) return
      sheet.value = null
      loadError.value = errorMessage(error, 'تعذر تحميل الفريق. حاول مرة أخرى.')
    } finally {
      if (request === lastRequest) loading.value = false
    }
  }

  const save = async () => {
    if (saving.value || !changed.value.length) return
    if (changed.value.some((item) => hasProblem(item, drafts.value[item.employee.id]))) {
      showProblems.value = true
      toast.error('أكمل المطلوب الظاهر باللون الأحمر ثم احفظ.')
      // القائمة قد تكون طويلة، فننقل المستخدم إلى أول نقص
      await nextTick()
      document.querySelector('.text-danger[role="alert"]')?.scrollIntoView({ block: 'center' })
      return
    }
    saving.value = true
    try {
      const { data } = await send(
        changed.value.map((item) => toPayload(item, drafts.value[item.employee.id])),
      )
      toast.success(data.message)
      await load({ keepSheet: true })
    } catch (error) {
      toast.error(errorMessage(error, 'تعذر الحفظ. حاول مرة أخرى.'))
    } finally {
      saving.value = false
    }
  }

  // --- مغادرة الورقة وفيها تقييم لم يُحفظ ---
  const isAsking = ref(false)
  let answer = null

  const canLeave = () => {
    if (!changed.value.length) return Promise.resolve(true)
    isAsking.value = true
    return new Promise((resolve) => {
      answer = resolve
    })
  }
  const answerLeave = (leave) => {
    isAsking.value = false
    answer?.(leave)
    answer = null
  }

  // تغيير اليوم أو الشهر أو القسم. المفتاح يعيد الحقل إلى قيمته إذا تراجع المستخدم.
  const filterKey = ref(0)
  const changeFilter = async (apply) => {
    if (await canLeave()) {
      apply()
      load()
    } else {
      filterKey.value++
    }
  }

  onBeforeRouteLeave(() => canLeave())

  return {
    sheet,
    items,
    drafts,
    changed,
    loading,
    saving,
    loadError,
    showProblems,
    load,
    save,
    isAsking,
    canLeave,
    answerLeave,
    filterKey,
    changeFilter,
  }
}
