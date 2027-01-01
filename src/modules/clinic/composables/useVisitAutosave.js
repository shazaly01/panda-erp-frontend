// src/modules/clinic/composables/useVisitAutosave.js
// حفظ الكشف أثناء العمل: كل تغيير يُرسل وحده إلى الخادم، وما لم يصل يبقى في الجهاز حتى يُرسل.
// لا يُرسل إلا ما تغيّر، فلا يمسح الطبيب والاستقبال عمل بعضهما.
import { ref, watch, onBeforeUnmount } from 'vue'
import visitService from '../services/visit.service'
import { useVisitStore } from '../stores/visitStore'
import { answersToMap, answersToPayload } from '../card'

const STORAGE_PREFIX = 'clinic_visit_unsaved_'
const ANSWER_PREFIX = 'answer:'
const TEXT_FIELDS = ['chief_complaint', 'diagnosis', 'doctor_notes', 'follow_up_date']
const SAVE_DELAY_MS = 500
const RETRY_DELAY_MS = 5000

const readUnsaved = (visitId) => {
  try {
    return Object.entries(JSON.parse(localStorage.getItem(STORAGE_PREFIX + visitId)) || {})
  } catch {
    // التخزين مغلق أو تالف: نعمل بما في الخادم
    return []
  }
}

const writeUnsaved = ({ visitId, unsaved }) => {
  try {
    if (unsaved.size === 0) localStorage.removeItem(STORAGE_PREFIX + visitId)
    else localStorage.setItem(STORAGE_PREFIX + visitId, JSON.stringify(Object.fromEntries(unsaved)))
  } catch {
    // التخزين ممتلئ أو مغلق: الحفظ في الخادم مستمر
  }
}

const toPayload = (entries) => {
  const payload = {}
  const answers = {}
  for (const [key, value] of entries) {
    if (key.startsWith(ANSWER_PREFIX)) answers[key.slice(ANSWER_PREFIX.length)] = value
    else payload[key] = String(value ?? '').trim() || null
  }
  if (Object.keys(answers).length > 0) payload.answers = answersToPayload(answers)
  return payload
}

// الرفض النهائي (زيارة محذوفة أو قيمة مرفوضة) لا يفيد تكراره، بخلاف الانقطاع وانتهاء الجلسة
const isRejected = (err) => [403, 404, 422].includes(err?.response?.status)

// ما بقي في الجهاز من زيارات سابقة أُغلقت الشاشة قبل إرسالها
export const resendUnsavedVisits = async (currentVisitId) => {
  let keys = []
  try {
    keys = Object.keys(localStorage).filter((key) => key.startsWith(STORAGE_PREFIX))
  } catch {
    return
  }

  for (const key of keys) {
    const visitId = Number(key.slice(STORAGE_PREFIX.length))
    if (visitId === Number(currentVisitId)) continue
    try {
      const entries = readUnsaved(visitId)
      if (entries.length > 0) await visitService.update(visitId, toPayload(entries))
      localStorage.removeItem(key)
    } catch (err) {
      if (isRejected(err)) localStorage.removeItem(key)
    }
  }
}

export const useVisitAutosave = (getVisit, canSave) => {
  const visitStore = useVisitStore()

  const form = ref({ answers: {} })
  const status = ref('idle') // idle | saving | saved | failed | rejected
  const errorText = ref('')

  let session = null
  let timer = null
  let queue = Promise.resolve(true)

  const applyServer = (visit) => {
    // رد تحديث قديم وصل بعد حفظ أحدث
    if (!visit || (session.savedAt && String(visit.updated_at) < session.savedAt)) return

    const next = { answers: {} }
    TEXT_FIELDS.forEach((key) => {
      next[key] = session.unsaved.has(key) ? session.unsaved.get(key) : visit[key] || ''
    })
    next.answers = visit.answers ? answersToMap(visit.answers) : { ...form.value.answers }
    for (const [key, value] of session.unsaved) {
      if (key.startsWith(ANSWER_PREFIX)) next.answers[key.slice(ANSWER_PREFIX.length)] = value
    }
    form.value = next
  }

  const send = async (target) => {
    if (target.isClosing || target.unsaved.size === 0) return true

    const sent = new Map(target.unsaved)
    if (target === session) status.value = 'saving'
    try {
      const updated = await visitStore.autosaveVisit(target.visitId, toPayload(sent))
      target.savedAt = String(updated?.updated_at || '')
      for (const [key, value] of sent) {
        if (target.unsaved.get(key) === value) target.unsaved.delete(key)
      }
      writeUnsaved(target)
      if (target === session) status.value = target.unsaved.size > 0 ? 'saving' : 'saved'
      return true
    } catch (err) {
      if (target === session) {
        status.value = isRejected(err) ? 'rejected' : 'failed'
        errorText.value =
          Object.values(err?.response?.data?.errors || {})[0]?.[0] ||
          err?.response?.data?.message ||
          ''
        if (status.value === 'failed') schedule(RETRY_DELAY_MS)
      }
      return false
    }
  }

  // طلب واحد في كل مرة، فلا يصل القديم بعد الجديد
  const flush = (target = session) => {
    if (target === session) clearTimeout(timer)
    if (!target || !canSave.value) return Promise.resolve(false)
    queue = queue.then(() => send(target))
    return queue
  }

  const schedule = (delay = SAVE_DELAY_MS) => {
    clearTimeout(timer)
    timer = setTimeout(() => flush(), delay)
  }

  const remember = (key, value) => {
    session.unsaved.set(key, value)
    writeUnsaved(session)
    if (canSave.value) status.value = 'saving'
    schedule()
  }

  const setField = (key, value) => {
    form.value = { ...form.value, [key]: value }
    remember(key, value)
  }

  const setAnswer = (fieldId, value) => {
    form.value = { ...form.value, answers: { ...form.value.answers, [fieldId]: value } }
    remember(ANSWER_PREFIX + fieldId, value)
  }

  // قبل إنهاء الزيارة: ما لم يُحفظ بعد يُرسل مع الإنهاء نفسه. done بعد النجاح، وrelease بعد الفشل
  const takeUnsaved = async () => {
    const target = session
    clearTimeout(timer)
    await queue
    target.isClosing = true
    return {
      payload: toPayload(target.unsaved),
      done: () => {
        target.unsaved.clear()
        writeUnsaved(target)
      },
      release: () => {
        target.isClosing = false
        return flush(target)
      },
    }
  }

  watch(
    getVisit,
    (visit) => {
      if (visit?.id !== session?.visitId) {
        if (session) flush(session)
        clearTimeout(timer)
        status.value = 'idle'
        session = visit
          ? { visitId: visit.id, unsaved: new Map(readUnsaved(visit.id)), savedAt: '' }
          : null
        if (session?.unsaved.size > 0) schedule()
      }
      if (session) applyServer(visit)
      else form.value = { answers: {} }
    },
    { immediate: true },
  )

  const handleOnline = () => flush()
  window.addEventListener('online', handleOnline)

  onBeforeUnmount(() => {
    window.removeEventListener('online', handleOnline)
    flush()
  })

  return { form, status, errorText, setField, setAnswer, flush, takeUnsaved }
}
