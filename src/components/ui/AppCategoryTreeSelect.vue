<!-- src/components/ui/AppCategoryTreeSelect.vue -->
<template>
  <div ref="rootRef" class="relative w-full text-right font-sans" dir="rtl">
    <div
      v-if="label || (multiple && showClear && !disabled && selectedNodes.length > 0)"
      class="flex justify-between items-center gap-2 mb-1.5"
    >
      <label
        v-if="label"
        :for="id"
        class="block text-xs font-semibold text-text-muted tracking-normal select-none"
      >
        {{ label }}
        <span v-if="required" class="text-danger mr-0.5">*</span>
      </label>

      <div class="flex items-center gap-2 ms-auto">
        <button
          v-if="multiple && showClear && !disabled && selectedNodes.length > 0"
          type="button"
          class="text-[11px] font-bold text-text-muted hover:text-danger transition-colors cursor-pointer"
          @click="clearSelection"
        >
          مسح الكل ({{ selectedNodes.length }})
        </button>
        <slot name="label-append"></slot>
      </div>
    </div>

    <!-- زر/حقل التشغيل الرئيسي -->
    <div
      :id="id"
      ref="triggerRef"
      role="combobox"
      :aria-expanded="isOpen"
      :aria-haspopup="'tree'"
      :tabindex="disabled ? -1 : 0"
      @click="toggleDropdown"
      @keydown="handleTriggerKeydown"
      class="w-full inline-flex items-center justify-between gap-2 px-3 rounded-lg border transition-all duration-200 shadow-2xs select-none"
      :class="[
        multiple && selectedNodes.length > 0
          ? 'min-h-[42px] h-auto py-1.5'
          : 'min-h-[42px] h-[42px]',
        error
          ? 'bg-surface-section dark:bg-surface-ground/85 border-danger ring-1 ring-danger/20'
          : isOpen
            ? 'bg-surface-section dark:bg-surface-section border-primary ring-2 ring-primary/20 outline-none'
            : 'bg-surface-section dark:bg-surface-ground/85 border-surface-border hover:border-primary/70',
        disabled
          ? 'opacity-60 cursor-not-allowed pointer-events-none bg-surface-ground'
          : 'cursor-pointer',
      ]"
    >
      <!-- محتوى القيمة المختارة أو النص التوضيحي -->
      <div class="flex items-center gap-1.5 flex-1 min-w-0 overflow-hidden text-sm">
        <!-- وضع الاختيار المتعدد -->
        <template v-if="multiple && selectedNodes.length > 0">
          <div class="flex flex-wrap items-center gap-1.5 w-full">
            <span
              v-for="node in selectedNodes"
              :key="node.id"
              :title="getNodeBreadcrumbText(node)"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-primary/10 text-primary border border-primary/25 dark:bg-primary/15 dark:text-primary-light dark:border-primary/30"
            >
              <span class="max-w-[180px] truncate">{{ node.name }}</span>
              <button
                v-if="!disabled"
                type="button"
                class="p-0.2 rounded hover:text-danger transition-colors cursor-pointer shrink-0"
                :title="`إزالة ${node.name}`"
                tabindex="-1"
                @click.stop="removeSelectedId(node.id)"
              >
                <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2.4"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </span>
          </div>
        </template>

        <!-- وضع الاختيار الفردي -->
        <template v-else-if="!multiple && selectedNode">
          <!-- أيقونة وسم القسم المختار -->
          <svg
            class="w-4 h-4 text-primary shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2.2"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
            />
          </svg>

          <!-- المسار الهرمي المقروء -->
          <div class="flex items-center gap-1.5 truncate">
            <template v-for="(segment, idx) in selectedBreadcrumbs" :key="idx">
              <span
                v-if="idx < selectedBreadcrumbs.length - 1"
                class="text-xs text-text-muted font-medium truncate max-w-[140px]"
              >
                {{ segment }}
              </span>
              <span
                v-if="idx < selectedBreadcrumbs.length - 1"
                class="text-xs text-text-muted/60 font-bold shrink-0"
              >
                ›
              </span>
              <span
                v-if="idx === selectedBreadcrumbs.length - 1"
                class="text-sm text-text-primary font-bold truncate"
              >
                {{ segment }}
              </span>
            </template>
          </div>

          <span
            v-if="selectedNode.code"
            class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-ground text-text-muted border border-surface-border shrink-0 hidden sm:inline-block"
          >
            {{ selectedNode.code }}
          </span>
        </template>

        <span v-else class="text-sm text-text-muted/65 font-normal truncate">
          {{ placeholder }}
        </span>
      </div>

      <!-- أيقونات التحميل والمسح والسهم -->
      <div class="flex items-center gap-1 shrink-0">
        <svg
          v-if="loading"
          class="animate-spin w-3.5 h-3.5 text-primary"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            class="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            stroke-width="4"
          ></circle>
          <path
            class="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>

        <button
          v-if="!multiple && showClear && selectedNode && !disabled"
          type="button"
          @click.stop="clearSelection"
          class="p-0.5 text-text-muted hover:text-danger rounded transition-colors cursor-pointer"
          title="مسح الاختيار"
          tabindex="-1"
        >
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2.2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        <svg
          class="w-3.5 h-3.5 text-text-muted transition-transform duration-200"
          :class="{ 'rotate-180 text-primary': isOpen }"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2.2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </div>
    </div>

    <!-- رسالة الخطأ أو التلميح -->
    <p v-if="error" class="mt-1 text-xs font-medium text-danger">
      {{ error }}
    </p>
    <p v-else-if="hint" class="mt-1 text-[11px] text-text-muted">
      {{ hint }}
    </p>

    <!-- القائمة الشجرية المنبثقة -->
    <Teleport to="body">
      <div
        v-if="isOpen"
        ref="panelRef"
        :style="panelStyle"
        dir="rtl"
        class="fixed z-[9999] bg-surface-section border border-surface-border text-text-primary rounded-xl shadow-2xl overflow-hidden flex flex-col font-sans text-right"
      >
        <!-- شريط البحث الفوري -->
        <div class="p-2 border-b border-surface-border bg-surface-ground">
          <div class="relative flex items-center">
            <input
              ref="searchInputRef"
              v-model="searchQuery"
              type="text"
              :placeholder="searchPlaceholder"
              @keydown="handleSearchKeydown"
              class="w-full py-1.5 pe-8 ps-2.5 text-xs border border-surface-border rounded-lg bg-surface-section text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-right font-medium"
            />
            <button
              v-if="searchQuery"
              type="button"
              @click="searchQuery = ''"
              class="absolute left-2 text-text-muted hover:text-text-primary cursor-pointer"
              tabindex="-1"
            >
              <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
            <svg
              v-else
              class="w-3.5 h-3.5 text-text-muted absolute left-2.5 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>

        <!-- جسم الشجرة -->
        <div
          ref="listContainerRef"
          role="tree"
          :aria-multiselectable="multiple || undefined"
          class="p-1.5 max-h-64 overflow-y-auto custom-scrollbar space-y-0.5 bg-surface-section"
        >
          <template v-if="visibleRows.length > 0">
            <div
              v-for="(row, rowIdx) in visibleRows"
              :key="row.node.id"
              :data-tree-row-idx="rowIdx"
              role="treeitem"
              :aria-expanded="row.hasChildren ? row.isExpanded : undefined"
              :aria-selected="!row.hasChildren && row.isSelected"
              @click="handleRowClick(row)"
              @mouseenter="highlightedIndex = rowIdx"
              class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors select-none cursor-pointer"
              :class="[
                row.hasChildren
                  ? highlightedIndex === rowIdx
                    ? 'bg-surface-ground text-text-primary font-black'
                    : 'text-text-primary font-black hover:bg-surface-ground/70'
                  : row.isSelected
                    ? 'bg-primary/12 text-primary font-extrabold'
                    : highlightedIndex === rowIdx
                      ? 'bg-surface-ground text-text-primary font-bold'
                      : 'text-text-secondary font-bold hover:bg-surface-ground/70 hover:text-text-primary',
              ]"
            >
              <!-- الجانب الأيمن: الإزاحة + سهم التوسيع + مربع الاختيار (للمتعدد) + الأيقونة + الاسم -->
              <div class="flex items-center gap-1.5 min-w-0 flex-1">
                <!-- إزاحة المستوى الهرمي -->
                <div v-if="row.level > 0" class="flex items-center shrink-0 self-stretch">
                  <span
                    v-for="i in row.level"
                    :key="i"
                    class="w-4 h-4 border-r border-dashed border-surface-border/90 mr-1 inline-block"
                  ></span>
                </div>

                <!-- سهم الطي والتوسيع للآباء -->
                <span class="w-4 h-4 flex items-center justify-center shrink-0">
                  <svg
                    v-if="row.hasChildren"
                    class="w-3.5 h-3.5 text-text-muted transition-transform duration-150"
                    :class="{ '-rotate-90': !row.isExpanded }"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </span>

                <!-- مربع اختيار في وضع الاختيار المتعدد للأقسام الفرعية -->
                <span
                  v-if="multiple && !row.hasChildren"
                  class="inline-flex items-center justify-center w-4 h-4 rounded border transition-colors shrink-0"
                  :class="
                    row.isSelected
                      ? 'bg-primary border-primary text-white'
                      : 'bg-surface-section border-surface-border'
                  "
                >
                  <svg
                    v-if="row.isSelected"
                    class="w-3 h-3 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    stroke-width="2.8"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>

                <!-- أيقونة مجلد للأب أو وسم للفرع القابل للاختيار -->
                <span class="w-4 h-4 flex items-center justify-center shrink-0">
                  <svg
                    v-if="row.hasChildren && row.isExpanded"
                    class="w-4 h-4 text-warning"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path
                      d="M19 20H4C2.89 20 2 19.1 2 18V6C2 4.89 2.89 4 4 4H10L12 6H19C20.1 6 21 6.89 21 8V18C21 19.1 20.1 20 19 20M19 10H4V18H19V10Z"
                    />
                  </svg>
                  <svg
                    v-else-if="row.hasChildren && !row.isExpanded"
                    class="w-4 h-4 text-warning"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path
                      d="M10 4H4C2.89 4 2 4.89 2 6V18C2 19.1 2.89 20 4 20H20C21.1 20 22 19.1 22 18V8C22 6.89 21.1 6 20 6H12L10 4Z"
                    />
                  </svg>
                  <svg
                    v-else
                    class="w-3.5 h-3.5"
                    :class="row.isSelected ? 'text-primary' : 'text-info'"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                    />
                  </svg>
                </span>

                <!-- اسم التصنيف -->
                <span class="truncate" :title="row.node.name">
                  {{ row.node.name }}
                </span>
              </div>

              <!-- الجانب الأيسر: شارة توضيحية (عدد الفروع للأب / علامة اختيار أو كود للفرع) -->
              <div class="flex items-center gap-1.5 shrink-0">
                <span
                  v-if="row.node.code"
                  class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-ground text-text-muted border border-surface-border"
                >
                  {{ row.node.code }}
                </span>

                <span
                  v-if="row.hasChildren"
                  class="text-[10px] font-medium px-1.5 py-0.2 rounded-md bg-warning/10 text-warning border border-warning/25"
                  title="تصنيف رئيسي للتنظيم — انقر لعرض الأقسام الفرعية"
                >
                  {{ row.node.children.length }} فروع
                </span>

                <svg
                  v-else-if="!multiple && row.isSelected"
                  class="w-4 h-4 text-primary"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2.5"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          </template>

          <!-- حالة عدم وجود نتائج مطابقة -->
          <div v-else class="py-6 px-3 text-center text-xs text-text-muted">
            {{
              searchQuery.trim()
                ? 'لا توجد أقسام مطابقة لعبارة البحث.'
                : 'لا توجد تصنيفات متاحة حالياً.'
            }}
          </div>
        </div>

        <!-- تذييل إرشادي مختصر -->
        <div
          class="px-3 py-1.5 bg-surface-ground/70 border-t border-surface-border text-[10px] text-text-muted flex items-center justify-between"
        >
          <span v-if="multiple">
            المجلدات الرئيسية للتنظيم — حدد الأقسام المطلوبة ({{ selectedNodes.length }})
          </span>
          <span v-else>المجلدات الرئيسية للتنظيم فقط — اختر القسم الفرعي</span>
          <span class="font-mono">{{
            multiple ? 'Enter للتحديد / الإلغاء' : 'Enter للاختيار'
          }}</span>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, default: '' },
  modelValue: { type: [Number, String, Array], default: null },
  categories: { type: Array, default: () => [] },
  multiple: { type: Boolean, default: false },
  placeholder: { type: String, default: 'اختر القسم...' },
  searchPlaceholder: { type: String, default: 'ابحث باسم القسم أو الكود...' },
  loading: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  showClear: { type: Boolean, default: true },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const rootRef = ref(null)
const triggerRef = ref(null)
const panelRef = ref(null)
const searchInputRef = ref(null)
const listContainerRef = ref(null)

const isOpen = ref(false)
const searchQuery = ref('')
const expandedIds = ref(new Set())
const highlightedIndex = ref(0)
const panelStyle = ref({})

// بناء خريطة العقد والهيكل الشجري من مصفوفة التصنيفات المسطحة
const treeData = computed(() => {
  const nodeMap = new Map()
  const items = Array.isArray(props.categories) ? props.categories : []

  items.forEach((cat) => {
    const id = Number(cat.id)
    const parentId =
      cat.parent_id !== null && cat.parent_id !== undefined ? Number(cat.parent_id) : null
    nodeMap.set(id, {
      ...cat,
      id,
      parentId,
      children: [],
    })
  })

  const roots = []
  nodeMap.forEach((node) => {
    if (node.parentId !== null && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId).children.push(node)
    } else {
      roots.push(node)
    }
  })

  return { roots, nodeMap }
})

// المعرّفات المختارة في وضع الاختيار المتعدد
const selectedIdSet = computed(() => {
  if (!props.multiple || !Array.isArray(props.modelValue)) return new Set()
  return new Set(props.modelValue.map((id) => Number(id)))
})

// التصنيفات المختارة في وضع الاختيار المتعدد
const selectedNodes = computed(() => {
  if (!props.multiple || !Array.isArray(props.modelValue)) return []
  return props.modelValue.map((id) => treeData.value.nodeMap.get(Number(id))).filter(Boolean)
})

// التصنيف المختار حالياً في وضع الاختيار الفردي
const selectedNode = computed(() => {
  if (props.multiple) return null
  if (props.modelValue === null || props.modelValue === undefined || props.modelValue === '') {
    return null
  }
  return treeData.value.nodeMap.get(Number(props.modelValue)) || null
})

// بناء مسار التتبع (Breadcrumbs) لأي عقدة
const getNodeBreadcrumbs = (node) => {
  if (!node) return []

  const segments = []
  const visited = new Set()
  let current = node

  while (current && !visited.has(current.id)) {
    visited.add(current.id)
    segments.unshift(current.name)
    current = current.parentId !== null ? treeData.value.nodeMap.get(current.parentId) : null
  }

  return segments
}

const getNodeBreadcrumbText = (node) => {
  return getNodeBreadcrumbs(node).join(' › ')
}

const selectedBreadcrumbs = computed(() => {
  return getNodeBreadcrumbs(selectedNode.value)
})

// تصفية الشجرة عند البحث مع توسيع الفروع المطابقة تلقائياً
const filteredTree = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) {
    return { roots: treeData.value.roots, autoExpanded: null }
  }

  const autoExpanded = new Set()

  const filterNode = (node) => {
    const nameMatch = (node.name || '').toLowerCase().includes(query)
    const codeMatch = (node.code || '').toLowerCase().includes(query)
    const selfMatches = nameMatch || codeMatch

    if (selfMatches && node.children.length > 0) {
      autoExpanded.add(node.id)
      return {
        ...node,
        children: node.children,
      }
    }

    const matchedChildren = node.children.map(filterNode).filter(Boolean)

    if (matchedChildren.length > 0) {
      autoExpanded.add(node.id)
      return {
        ...node,
        children: matchedChildren,
      }
    }

    if (selfMatches) {
      return {
        ...node,
        children: [],
      }
    }

    return null
  }

  const roots = treeData.value.roots.map(filterNode).filter(Boolean)
  return { roots, autoExpanded }
})

// تسوية العقد الظاهرة حالياً في قائمة خطية لسهولة العرض والتنقل بلوحة المفاتيح
const visibleRows = computed(() => {
  const rows = []
  const activeExpanded = filteredTree.value.autoExpanded || expandedIds.value
  const singleSelectedId = selectedNode.value ? selectedNode.value.id : null

  const traverse = (nodes, level = 0) => {
    nodes.forEach((node) => {
      const hasChildren = Array.isArray(node.children) && node.children.length > 0
      const isExpanded = hasChildren && activeExpanded.has(node.id)
      const isSelected = props.multiple
        ? selectedIdSet.value.has(node.id)
        : singleSelectedId !== null && node.id === singleSelectedId

      rows.push({
        node,
        level,
        hasChildren,
        isExpanded,
        isSelected,
      })

      if (isExpanded) {
        traverse(node.children, level + 1)
      }
    })
  }

  traverse(filteredTree.value.roots, 0)
  return rows
})

// توسيع مسار الآباء لتصنيف معين
const expandAncestorsOf = (categoryId) => {
  const node = treeData.value.nodeMap.get(Number(categoryId))
  if (!node) return

  const next = new Set(expandedIds.value)
  const visited = new Set()
  let currentParentId = node.parentId

  while (currentParentId !== null && !visited.has(currentParentId)) {
    visited.add(currentParentId)
    next.add(currentParentId)
    const parentNode = treeData.value.nodeMap.get(currentParentId)
    currentParentId = parentNode ? parentNode.parentId : null
  }

  expandedIds.value = next
}

const toggleNodeExpand = (nodeId) => {
  const id = Number(nodeId)
  const next = new Set(expandedIds.value)
  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }
  expandedIds.value = next
}

const selectLeafNode = (node) => {
  if (props.multiple) {
    const current = Array.isArray(props.modelValue) ? [...props.modelValue] : []
    const existingIndex = current.findIndex((id) => Number(id) === node.id)

    if (existingIndex !== -1) {
      current.splice(existingIndex, 1)
    } else {
      current.push(node.id)
    }

    emit('update:modelValue', current)
    nextTick(() => {
      updatePanelPosition()
    })
    return
  }

  emit('update:modelValue', node.id)
  closeDropdown()
  nextTick(() => {
    triggerRef.value?.focus()
  })
}

const removeSelectedId = (categoryId) => {
  if (!props.multiple || !Array.isArray(props.modelValue)) return
  const targetId = Number(categoryId)
  const updated = props.modelValue.filter((id) => Number(id) !== targetId)
  emit('update:modelValue', updated)
  if (isOpen.value) {
    nextTick(() => {
      updatePanelPosition()
    })
  }
}

const clearSelection = () => {
  emit('update:modelValue', props.multiple ? [] : null)
  if (isOpen.value) {
    nextTick(() => {
      updatePanelPosition()
    })
  }
}

const handleRowClick = (row) => {
  if (row.hasChildren) {
    toggleNodeExpand(row.node.id)
  } else {
    selectLeafNode(row.node)
  }
}

// حساب تموضع القائمة المنسدلة بالنسبة للشاشة
const updatePanelPosition = () => {
  if (!triggerRef.value) return
  const rect = triggerRef.value.getBoundingClientRect()
  const viewportHeight = window.innerHeight
  const spaceBelow = viewportHeight - rect.bottom
  const spaceAbove = rect.top
  const estimatedPanelHeight = 320

  const openUpward = spaceBelow < estimatedPanelHeight && spaceAbove > spaceBelow

  panelStyle.value = {
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    ...(openUpward
      ? { bottom: `${viewportHeight - rect.top + 4}px` }
      : { top: `${rect.bottom + 4}px` }),
  }
}

const openDropdown = () => {
  if (props.disabled || isOpen.value) return
  isOpen.value = true
  searchQuery.value = ''

  if (props.multiple) {
    selectedNodes.value.forEach((node) => expandAncestorsOf(node.id))
  } else if (selectedNode.value) {
    expandAncestorsOf(selectedNode.value.id)
  }

  updatePanelPosition()

  nextTick(() => {
    const selectedIdx = visibleRows.value.findIndex((r) => r.isSelected)
    highlightedIndex.value = selectedIdx !== -1 ? selectedIdx : 0
    scrollHighlightedIntoView()
    searchInputRef.value?.focus()
  })

  window.addEventListener('mousedown', handleOutsideClick)
  window.addEventListener('resize', updatePanelPosition)
  window.addEventListener('scroll', handleWindowScroll, true)
}

const closeDropdown = () => {
  if (!isOpen.value) return
  isOpen.value = false
  searchQuery.value = ''
  window.removeEventListener('mousedown', handleOutsideClick)
  window.removeEventListener('resize', updatePanelPosition)
  window.removeEventListener('scroll', handleWindowScroll, true)
}

const toggleDropdown = () => {
  if (isOpen.value) {
    closeDropdown()
  } else {
    openDropdown()
  }
}

const handleOutsideClick = (e) => {
  if (
    rootRef.value &&
    !rootRef.value.contains(e.target) &&
    panelRef.value &&
    !panelRef.value.contains(e.target)
  ) {
    closeDropdown()
  }
}

const handleWindowScroll = (e) => {
  if (panelRef.value && panelRef.value.contains(e.target)) {
    return
  }
  updatePanelPosition()
}

const scrollHighlightedIntoView = () => {
  nextTick(() => {
    if (!listContainerRef.value) return
    const el = listContainerRef.value.querySelector(
      `[data-tree-row-idx="${highlightedIndex.value}"]`,
    )
    if (el) {
      el.scrollIntoView({ block: 'nearest' })
    }
  })
}

// التنقل بلوحة المفاتيح من الحقل الرئيسي
const handleTriggerKeydown = (e) => {
  if (props.disabled) return
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
    e.preventDefault()
    openDropdown()
  }
}

// التنقل بلوحة المفاتيح داخل حقل البحث والشجرة
const handleSearchKeydown = (e) => {
  const total = visibleRows.value.length

  if (e.key === 'Escape') {
    e.preventDefault()
    closeDropdown()
    triggerRef.value?.focus()
    return
  }

  if (total === 0) return

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    highlightedIndex.value = (highlightedIndex.value + 1) % total
    scrollHighlightedIntoView()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    highlightedIndex.value = (highlightedIndex.value - 1 + total) % total
    scrollHighlightedIntoView()
  } else if (e.key === 'ArrowLeft') {
    const row = visibleRows.value[highlightedIndex.value]
    if (row && row.hasChildren && !row.isExpanded && !searchQuery.value.trim()) {
      e.preventDefault()
      toggleNodeExpand(row.node.id)
    }
  } else if (e.key === 'ArrowRight') {
    const row = visibleRows.value[highlightedIndex.value]
    if (row && row.hasChildren && row.isExpanded && !searchQuery.value.trim()) {
      e.preventDefault()
      toggleNodeExpand(row.node.id)
    }
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const row = visibleRows.value[highlightedIndex.value]
    if (row) {
      handleRowClick(row)
    }
  }
}

watch(searchQuery, (val) => {
  if (!val.trim()) {
    highlightedIndex.value = 0
    return
  }
  const firstLeafIdx = visibleRows.value.findIndex((r) => !r.hasChildren)
  highlightedIndex.value = firstLeafIdx !== -1 ? firstLeafIdx : 0
})

onBeforeUnmount(() => {
  window.removeEventListener('mousedown', handleOutsideClick)
  window.removeEventListener('resize', updatePanelPosition)
  window.removeEventListener('scroll', handleWindowScroll, true)
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: rgb(var(--color-surface-border));
  border-radius: 20px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background-color: rgb(var(--color-text-muted));
}
</style>
