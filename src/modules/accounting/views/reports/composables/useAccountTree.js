// src/modules/accounting/views/reports/composables/useAccountTree.js
// عرض التقارير المالية (ميزان المراجعة، الميزانية، قائمة الدخل) كشجرة حسابات بالمستويات:
// - useTreeLevels: محدد مستوى واحد للصفحة يُحفظ لكل تقرير، ويتحكم في كل أشجار الصفحة معاً.
// - useAccountTree: حالة شجرة واحدة (فتح/إغلاق الفروع فوق المستوى المختار، والبحث بالمسار من الجذر).
import { ref, computed, watch } from 'vue'

const DEFAULT_LEVEL = 2

const readStoredLevel = (storageKey, defaultLevel) => {
  const stored = Number(localStorage.getItem(storageKey))
  return Number.isInteger(stored) && stored > 0 ? stored : defaultLevel
}

/**
 * أعمق مستوى في قائمة حسابات
 * @param {Array} accounts
 */
export const treeMaxDepth = (accounts) =>
  (accounts || []).reduce((max, acc) => Math.max(max, acc.depth || 1), 1)

/**
 * محدد المستوى المشترك لأشجار الصفحة
 * @param {import('vue').Ref<Array<Array>>} treesRef قوائم الحسابات لكل أشجار الصفحة
 * @param {string} storageKey مفتاح حفظ المستوى المختار لهذا التقرير
 */
export function useTreeLevels(treesRef, storageKey, defaultLevel = DEFAULT_LEVEL) {
  const selectedLevel = ref(readStoredLevel(storageKey, defaultLevel))
  // يزيد مع كل اختيار مستوى (حتى لو تكرر نفس المستوى) لإلغاء الفتح/الإغلاق اليدوي في كل الأشجار
  const version = ref(0)

  const maxDepth = computed(() =>
    (treesRef.value || []).reduce((max, accounts) => Math.max(max, treeMaxDepth(accounts)), 1),
  )

  // المستوى الفعلي لا يتجاوز أعمق مستوى موجود
  const level = computed(() => Math.min(selectedLevel.value, maxDepth.value))

  const levels = computed(() => Array.from({ length: maxDepth.value }, (_, i) => i + 1))

  const setLevel = (value) => {
    selectedLevel.value = value
    version.value++
  }

  watch(selectedLevel, (value) => localStorage.setItem(storageKey, String(value)))

  return { level, levels, maxDepth, version, setLevel }
}

/**
 * حالة شجرة حسابات واحدة
 * @param {import('vue').Ref<Array>} accountsRef حسابات بالترتيب الشجري (الأب يسبق أبناءه) مع depth و parent_id
 * @param {{ level: import('vue').Ref<number>, version?: import('vue').Ref<number>, search?: import('vue').Ref<string> }} options
 */
export function useAccountTree(accountsRef, { level, version, search }) {
  // استثناءات المستخدم فوق المستوى المختار: معرّف الحساب ← مفتوح (true) أو مغلق (false)
  const overrides = ref(new Map())

  const accounts = computed(() => accountsRef.value || [])

  const accountsById = computed(() => new Map(accounts.value.map((acc) => [acc.id, acc])))

  const childrenCount = computed(() => {
    const counts = new Map()
    accounts.value.forEach((acc) => {
      if (acc.parent_id && accountsById.value.has(acc.parent_id)) {
        counts.set(acc.parent_id, (counts.get(acc.parent_id) || 0) + 1)
      }
    })
    return counts
  })

  const hasChildren = (acc) => (childrenCount.value.get(acc.id) || 0) > 0

  const isExpanded = (acc) => {
    if (!hasChildren(acc)) return false
    if (overrides.value.has(acc.id)) return overrides.value.get(acc.id)
    return (acc.depth || 1) < level.value
  }

  const toggle = (acc) => {
    if (!hasChildren(acc) || isSearching.value) return
    const next = new Map(overrides.value)
    next.set(acc.id, !isExpanded(acc))
    overrides.value = next
  }

  // اختيار مستوى جديد يلغي الفتح/الإغلاق اليدوي
  watch(version ? [level, version] : level, () => {
    overrides.value = new Map()
  })

  // ===== البحث: الحسابات المطابقة مع مسار آبائها =====
  const normalizedSearch = computed(() => (search?.value || '').trim().toLowerCase())
  const isSearching = computed(() => normalizedSearch.value.length > 0)

  const matchedIds = computed(() => {
    if (!isSearching.value) return new Set()
    const query = normalizedSearch.value
    return new Set(
      accounts.value
        .filter(
          (acc) =>
            String(acc.code || '').toLowerCase().includes(query) ||
            String(acc.name || '').toLowerCase().includes(query),
        )
        .map((acc) => acc.id),
    )
  })

  const searchVisibleIds = computed(() => {
    const visible = new Set()
    matchedIds.value.forEach((id) => {
      let current = accountsById.value.get(id)
      while (current && !visible.has(current.id)) {
        visible.add(current.id)
        current = accountsById.value.get(current.parent_id)
      }
    })
    return visible
  })

  const isMatch = (acc) => matchedIds.value.has(acc.id)

  // جذر الشجرة: حساب لا يظهر أبوه في نفس القائمة
  const isRoot = (acc) => !acc.parent_id || !accountsById.value.has(acc.parent_id)

  // ===== الأسطر الظاهرة بالترتيب الشجري =====
  const visibleRows = computed(() => {
    if (isSearching.value) {
      return accounts.value.filter((acc) => searchVisibleIds.value.has(acc.id))
    }

    // يظهر الحساب إذا كان جذراً أو كان أبوه ظاهراً ومفتوحاً
    const openVisible = new Set()
    return accounts.value.filter((acc) => {
      const visible = isRoot(acc) || openVisible.has(acc.parent_id)
      if (visible && isExpanded(acc)) openVisible.add(acc.id)
      return visible
    })
  })

  return {
    isSearching,
    visibleRows,
    hasChildren,
    isExpanded,
    isMatch,
    isRoot,
    toggle,
  }
}
