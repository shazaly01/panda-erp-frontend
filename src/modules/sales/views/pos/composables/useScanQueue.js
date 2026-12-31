// src/modules/sales/views/pos/composables/useScanQueue.js
import { shallowRef } from 'vue'
import { until } from '@vueuse/core'

/**
 * طابور المسح: كل رمز يُمسح يدخل الطابور فوراً، فلا ينتظر الكاشير الخادم بين صنف وآخر.
 * البحث عن الرموز يجري معاً، والإضافة إلى السلة بترتيب المسح.
 * ما لم يُضف يبقى في unresolved حتى يعالجه الكاشير.
 *
 * @param {object} options
 * @param {Function} options.lookup code => Promise<{ product, isBarcode, results }>
 * @param {Function} options.addProduct (scan, found) يضيف الصنف إلى السلة
 * @param {Function} options.offerChoices (scan, results) => true إذا عُرضت الأصناف المتشابهة للاختيار
 */
export function useScanQueue({ lookup, addProduct, offerChoices }) {
  const waiting = shallowRef([])
  const unresolved = shallowRef([])
  let lastId = 0

  const report = (scan, reason) => {
    // تكرار مسح الرمز المجهول نفسه يزيد عدده ولا يكرر سطره
    const same =
      reason === 'unknown' &&
      unresolved.value.find((item) => item.reason === reason && item.text === scan.text)
    unresolved.value = same
      ? unresolved.value.map((item) => (item === same ? { ...item, count: item.count + 1 } : item))
      : [...unresolved.value, { ...scan, reason, count: 1 }]
  }

  const finish = (scan, { found, failed }) => {
    if (failed) report(scan, 'failed')
    else if (found.product) addProduct(scan, found)
    else if (found.results.length === 0) report(scan, 'unknown')
    else if (!offerChoices(scan, found.results)) report(scan, 'choice')
  }

  // الرد المبكر ينتظر دوره حتى تنتهي الرموز التي مُسحت قبله
  const finishReady = () => {
    while (waiting.value[0]?.outcome) {
      const [scan, ...rest] = waiting.value
      waiting.value = rest
      finish(scan, scan.outcome)
    }
  }

  /** @param {object} scan { text: ما مُسح كما هو, code: الرمز وحده, multiplier, beforeUid } */
  const push = ({ text, code, multiplier, beforeUid }) => {
    // نفس الرمز قيد البحث الآن: يكفيه طلب واحد
    const twin = waiting.value.find((item) => item.code === code)
    const search =
      twin?.search ||
      lookup(code).then(
        (found) => ({ found }),
        (error) => {
          console.error('تعذر البحث عن الرمز الممسوح:', error)
          return { failed: true }
        },
      )
    const scan = { id: ++lastId, text, code, multiplier, beforeUid, search, outcome: null }
    waiting.value = [...waiting.value, scan]
    search.then((outcome) => {
      scan.outcome = outcome
      finishReady()
    })
  }

  const dismiss = (scan) => {
    unresolved.value = unresolved.value.filter((item) => item.id !== scan.id)
  }

  const retryFailed = () => {
    const failed = unresolved.value.filter((item) => item.reason === 'failed')
    unresolved.value = unresolved.value.filter((item) => item.reason !== 'failed')
    failed.forEach(push)
  }

  const clear = () => {
    waiting.value = []
    unresolved.value = []
  }

  const whenEmpty = () => until(() => waiting.value.length).toBe(0)

  return { waiting, unresolved, push, dismiss, retryFailed, clear, whenEmpty }
}
