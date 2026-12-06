<!-- src/components/ui/AppPagination.vue -->
<template>
  <div
    v-if="meta && lastPage > 1"
    class="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4"
  >
    <!-- معلومات الصفحات -->
    <div class="text-sm text-text-muted">
      عرض من <span class="font-bold">{{ meta.from || 0 }}</span> إلى
      <span class="font-bold">{{ meta.to || 0 }}</span> من إجمالي
      <span class="font-bold">{{ meta.total || 0 }}</span>
    </div>

    <!-- أزرار التنقل -->
    <div class="flex flex-wrap items-center gap-1.5">
      <!-- زر السابق -->
      <button
        type="button"
        @click="changePage(currentPage - 1)"
        :disabled="currentPage <= 1"
        class="px-3 py-1 rounded-md text-sm font-medium transition-colors duration-200"
        :class="{
          'bg-surface-ground text-text-secondary hover:bg-primary hover:text-white cursor-pointer':
            currentPage > 1,
          'bg-surface-border text-text-muted cursor-not-allowed': currentPage <= 1,
        }"
      >
        السابق
      </button>

      <!-- أرقام الصفحات الديناميكية -->
      <template v-for="(item, idx) in pages" :key="`${item}-${idx}`">
        <span v-if="item === '...'" class="px-2 py-1 text-sm font-bold text-text-muted select-none">
          ...
        </span>
        <button
          v-else
          type="button"
          @click="changePage(item)"
          class="min-w-[32px] px-3 py-1 rounded-md text-sm font-medium transition-colors duration-200 cursor-pointer"
          :class="{
            'bg-primary text-white font-bold': item === currentPage,
            'bg-surface-ground text-text-secondary hover:bg-primary hover:text-white':
              item !== currentPage,
          }"
        >
          {{ item }}
        </button>
      </template>

      <!-- زر التالي -->
      <button
        type="button"
        @click="changePage(currentPage + 1)"
        :disabled="currentPage >= lastPage"
        class="px-3 py-1 rounded-md text-sm font-medium transition-colors duration-200"
        :class="{
          'bg-surface-ground text-text-secondary hover:bg-primary hover:text-white cursor-pointer':
            currentPage < lastPage,
          'bg-surface-border text-text-muted cursor-not-allowed': currentPage >= lastPage,
        }"
      >
        التالي
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  meta: {
    type: Object,
    required: true,
    default: () => ({
      current_page: 1,
      last_page: 1,
      from: 0,
      to: 0,
      total: 0,
    }),
  },
})

const emit = defineEmits(['page-change'])

const lastPage = computed(() => Math.max(Number(props.meta?.last_page) || 1, 1))
const currentPage = computed(() =>
  Math.min(Math.max(Number(props.meta?.current_page) || 1, 1), lastPage.value),
)

const changePage = (page) => {
  if (page === currentPage.value) return
  if (page > 0 && page <= lastPage.value) {
    emit('page-change', page)
  }
}

// نافذة ديناميكية لعرض أرقام الصفحات تتحرك مع الصفحة الحالية
const pages = computed(() => {
  const total = lastPage.value
  const current = currentPage.value

  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  if (current <= 3) {
    return [1, 2, 3, 4, '...', total]
  }

  if (current >= total - 2) {
    return [1, '...', total - 3, total - 2, total - 1, total]
  }

  return [1, '...', current - 1, current, current + 1, '...', total]
})
</script>
