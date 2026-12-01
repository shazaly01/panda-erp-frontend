// src/modules/inventory/stores/categoryStore.js
import { defineStore } from 'pinia'
import { ref } from 'vue'
import categoryService from '../services/category.service'

export const useCategoryStore = defineStore('inventoryCategory', () => {
  // ==========================
  // 1. State
  // ==========================
  const categories = ref([])
  const categoryTree = ref([])
  const flatCategories = ref([])
  const expandedIds = ref(new Set())
  const pagination = ref(null)
  const loading = ref(false)
  const error = ref(null)

  // ==========================
  // 2. Helpers (دوال مساعدة)
  // ==========================

  // بناء الهيكل الشجري الهرمي من المصفوفة المسطحة القادمة من الخادم
  const buildTree = (items) => {
    if (!Array.isArray(items) || items.length === 0) return []

    const nodeMap = new Map()
    items.forEach((item) => {
      nodeMap.set(Number(item.id), {
        ...item,
        children: [],
      })
    })

    const roots = []
    items.forEach((item) => {
      const id = Number(item.id)
      const parentId =
        item.parent_id !== null && item.parent_id !== undefined ? Number(item.parent_id) : null
      const node = nodeMap.get(id)

      if (parentId !== null && nodeMap.has(parentId)) {
        nodeMap.get(parentId).children.push(node)
      } else {
        roots.push(node)
      }
    })

    return roots
  }

  // تحويل الهيكل الشجري للتصنيفات إلى قائمة مسطحة مع إزاحة بصرية للقوائم المنسدلة
  const buildFlatList = (nodes, level = 0) => {
    let result = []
    if (!Array.isArray(nodes)) return result

    nodes.forEach((node) => {
      result.push({
        ...node,
        level,
        dropdownName:
          '\u00A0\u00A0\u00A0'.repeat(level) +
          (level > 0 ? '└─ ' : '') +
          (node.code ? node.code + ' - ' : '') +
          node.name,
      })
      if (node.children && node.children.length > 0) {
        result = result.concat(buildFlatList(node.children, level + 1))
      }
    })
    return result
  }

  // التحقق من حالة توسيع عقدة معينة
  const isNodeExpanded = (id) => {
    return expandedIds.value.has(Number(id))
  }

  // تبديل حالة الطي والتوسيع لعقدة شجرية
  const toggleNode = (id) => {
    const numericId = Number(id)
    const next = new Set(expandedIds.value)
    if (next.has(numericId)) {
      next.delete(numericId)
    } else {
      next.add(numericId)
    }
    expandedIds.value = next
  }

  // توسيع مسار التصنيف الأب وأجداده تلقائياً لإظهار الابن المُضاف أو المُعدّل
  const expandPathToParent = (parentId) => {
    if (parentId === null || parentId === undefined) return

    const parentLookup = new Map()
    categories.value.forEach((cat) => {
      parentLookup.set(
        Number(cat.id),
        cat.parent_id !== null && cat.parent_id !== undefined ? Number(cat.parent_id) : null,
      )
    })

    const next = new Set(expandedIds.value)
    const visited = new Set()
    let currentId = Number(parentId)

    while (currentId && !visited.has(currentId)) {
      visited.add(currentId)
      next.add(currentId)
      currentId = parentLookup.get(currentId) ?? null
    }

    expandedIds.value = next
  }

  // ==========================
  // 3. Actions
  // ==========================

  // جلب قائمة التصنيفات كاملة لبناء الشجرة بدون اقتطاع
  async function fetchCategories(params = {}) {
    loading.value = true
    error.value = null
    try {
      const requestParams = { all: 1, ...params }
      const response = await categoryService.get(requestParams)
      const data = response.data?.data ?? response.data

      if (Array.isArray(data)) {
        categories.value = data
        categoryTree.value = buildTree(data)
        flatCategories.value = buildFlatList(categoryTree.value)

        // تنظيف المعرّفات المحذوفة من حالة التوسيع مع الحفاظ على العقد المفتوحة حالياً
        const validIds = new Set(data.map((item) => Number(item.id)))
        const cleanedExpanded = new Set()
        expandedIds.value.forEach((id) => {
          if (validIds.has(id)) {
            cleanedExpanded.add(id)
          }
        })
        expandedIds.value = cleanedExpanded
      } else {
        categories.value = []
        categoryTree.value = []
        flatCategories.value = []
      }

      pagination.value = response.data?.meta || response.data?.pagination || null
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل التصنيفات'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  // إنشاء تصنيف جديد
  async function createCategory(payload) {
    loading.value = true
    error.value = null
    try {
      const response = await categoryService.create(payload)
      await fetchCategories()
      if (payload?.parent_id) {
        expandPathToParent(payload.parent_id)
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل إنشاء التصنيف'
      throw err
    } finally {
      loading.value = false
    }
  }

  // تحديث بيانات تصنيف
  async function updateCategory(id, payload) {
    loading.value = true
    error.value = null
    try {
      const response = await categoryService.update(id, payload)
      await fetchCategories()
      if (payload?.parent_id) {
        expandPathToParent(payload.parent_id)
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحديث التصنيف'
      throw err
    } finally {
      loading.value = false
    }
  }

  // حذف تصنيف
  async function deleteCategory(id) {
    loading.value = true
    error.value = null
    try {
      await categoryService.delete(id)
      await fetchCategories()
    } catch (err) {
      error.value =
        err.response?.data?.message || 'فشل حذف التصنيف (قد يحتوي على تصنيفات فرعية أو أصناف)'
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    categories,
    categoryTree,
    flatCategories,
    expandedIds,
    pagination,
    loading,
    error,
    isNodeExpanded,
    toggleNode,
    expandPathToParent,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  }
})
