import { computed, reactive, ref } from 'vue'

export const priceKey = (row) => `${row.item_id}:${row.type}:${row.region_id || 0}`

/**
 * الأسعار المكتوبة في الشاشة قبل حفظها معاً، كما تُؤخذ من مكالمة واحدة مع المورد
 */
export function usePriceDrafts() {
  const drafts = reactive({}) // المفتاح ← { item_id, type, region_id, price }
  const rowErrors = ref({})

  const filled = computed(() =>
    Object.entries(drafts).filter(([, draft]) => Number(draft.price) > 0),
  )
  const count = computed(() => filled.value.length)

  const write = (row, price) => {
    const key = priceKey(row)
    delete rowErrors.value[key]
    if (price === null || price === '') delete drafts[key]
    else drafts[key] = { item_id: row.item_id, type: row.type, region_id: row.region_id, price }
  }

  const valueOf = (row) => drafts[priceKey(row)]?.price ?? ''
  const errorOf = (row) => rowErrors.value[priceKey(row)] || ''

  const clear = () => {
    Object.keys(drafts).forEach((key) => delete drafts[key])
    rowErrors.value = {}
  }

  /** @param {Object} shared ما يخص كل الأسعار: الحالة والمورد والتاريخ */
  const payload = (shared) => filled.value.map(([, draft]) => ({ ...draft, ...shared }))

  /**
   * خطأ كل سعر تحت حقله. الترتيب هو ترتيب ما أُرسل.
   * @returns {boolean} هل الأخطاء كلها تخص أسعاراً بعينها
   */
  const showRowErrors = (error) => {
    const keys = filled.value.map(([key]) => key)
    const found = {}
    let isComplete = true
    Object.entries(error.response?.data?.errors || {}).forEach(([field, messages]) => {
      const key = keys[Number(field.match(/^prices\.(\d+)\./)?.[1])]
      if (key) found[key] = [].concat(messages)[0]
      else isComplete = false
    })
    rowErrors.value = found
    return isComplete && Object.keys(found).length > 0
  }

  return { count, write, valueOf, errorOf, clear, payload, showRowErrors }
}
