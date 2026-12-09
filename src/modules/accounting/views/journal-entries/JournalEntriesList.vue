<!-- src/modules/accounting/views/journal-entries/JournalEntriesList.vue -->
<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">القيود اليومية</h1>
        <p class="text-sm text-text-muted mt-1">
          إدارة العمليات المحاسبية، المسودات، والقيود المُرحلة
        </p>
      </div>
      <AppButton v-if="authStore.can('journal_entry.create')" @click="goToCreatePage">
        إضافة قيد جديد
      </AppButton>
    </div>

    <JournalEntriesFilter
      :search-query="listFilters.search"
      :source-filter="listFilters.source"
      :status-filter="listFilters.status"
      :start-date="listFilters.start_date"
      :end-date="listFilters.end_date"
      @update:search-query="onSearchUpdate"
      @update:source-filter="onFilterChange('source', $event)"
      @update:status-filter="onFilterChange('status', $event)"
      @update:start-date="onFilterChange('start_date', $event)"
      @update:end-date="onFilterChange('end_date', $event)"
      @reset="onResetFilters"
    />

    <JournalEntriesTable
      :journal-entries="entries"
      :pagination="pagination"
      :loading="loading"
      @page-change="handlePageChange"
      @view="openViewModal"
      @edit="goToEditPage"
      @post="openPostDialog"
      @delete="openDeleteDialog"
    />

    <JournalEntryViewModal
      v-if="isViewModalOpen"
      v-model="isViewModalOpen"
      :entry-id="selectedEntry?.id"
    />

    <AppConfirmDialog
      v-model="isPostDialogOpen"
      title="تأكيد ترحيل القيد"
      :message="`هل أنت متأكد من رغبتك في ترحيل القيد للاعتماد؟ لا يمكن التعديل عليه أو حذفه بعد الترحيل.`"
      confirm-text="ترحيل واعتماد"
      confirm-variant="primary"
      @confirmed="postSelectedEntry"
    />

    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف مسودة القيد"
      :message="`هل أنت متأكد من رغبتك في حذف مسودة القيد المحاسبي بشكل نهائي؟`"
      @confirmed="deleteSelectedEntry"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import { useJournalEntryStore } from '@/modules/accounting/stores/journalEntryStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import JournalEntriesFilter from './JournalEntriesFilter.vue'
import JournalEntriesTable from './JournalEntriesTable.vue'
import JournalEntryViewModal from './components/JournalEntryViewModal.vue'

// -- إدارة الحالة --
const router = useRouter()
const authStore = useAuthStore()
const journalStore = useJournalEntryStore()
const toast = useToast()

const { entries, pagination, loading, listFilters } = storeToRefs(journalStore)

let searchTimeout = null

const onSearchUpdate = (value) => {
  journalStore.setListFilters({ search: value ?? '' })
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    handlePageChange(1)
  }, 450)
}

const onFilterChange = (field, value) => {
  clearTimeout(searchTimeout)
  journalStore.setListFilters({ [field]: value ?? '' })
  handlePageChange(1)
}

const onResetFilters = () => {
  clearTimeout(searchTimeout)
  journalStore.resetListFilters()
  handlePageChange(1)
}

// -- جلب البيانات مع الحفاظ على الفلاتر والصفحة الحالية --
const handlePageChange = async (page = 1) => {
  try {
    await journalStore.fetchEntries({ page })
  } catch (error) {
    toast.error('حدث خطأ أثناء جلب قائمة القيود.')
  }
}

onMounted(() => {
  handlePageChange(listFilters.value.page || 1)
})

onBeforeUnmount(() => {
  clearTimeout(searchTimeout)
})

// -- التنقل لصفحات الإدخال والتعديل (Full Page) --
const goToCreatePage = () => {
  router.push({ name: 'journal-entries.create' })
}

const goToEditPage = (entry) => {
  if (entry.source !== 'manual') {
    toast.warning('لا يمكن تعديل القيود الآلية الناتجة عن الشاشات الأخرى من هنا.')
    return
  }
  if (entry.status === 'void') {
    toast.warning('القيود الملغاة غير قابلة للتعديل.')
    return
  }
  router.push({ name: 'journal-entries.edit', params: { id: entry.id } })
}

// -- نافذة العرض السريعة --
const isViewModalOpen = ref(false)
const selectedEntry = ref(null)

const openViewModal = (entry) => {
  selectedEntry.value = entry
  isViewModalOpen.value = true
}

// -- إدارة الترحيل (Posting) --
const isPostDialogOpen = ref(false)
const entryToPost = ref(null)

const openPostDialog = (entry) => {
  entryToPost.value = entry
  isPostDialogOpen.value = true
}

const postSelectedEntry = async () => {
  if (entryToPost.value) {
    try {
      await journalStore.postEntry(entryToPost.value.id)
      toast.success('تم ترحيل القيد واعتماده بنجاح.')
      await handlePageChange(pagination.value?.current_page || listFilters.value.page || 1)
    } catch (error) {
      toast.error(journalStore.error || 'حدث خطأ أثناء ترحيل القيد.')
    } finally {
      isPostDialogOpen.value = false
      entryToPost.value = null
    }
  }
}

// -- إدارة الحذف --
const isDeleteDialogOpen = ref(false)
const entryToDelete = ref(null)

const openDeleteDialog = (entry) => {
  if (entry.status === 'posted') {
    toast.warning('لا يمكن حذف القيود المُرحلة.')
    return
  }
  entryToDelete.value = entry
  isDeleteDialogOpen.value = true
}

const deleteSelectedEntry = async () => {
  if (entryToDelete.value) {
    try {
      await journalStore.deleteEntry(entryToDelete.value.id)
      toast.success('تم حذف المسودة بنجاح.')

      const currentPage = pagination.value?.current_page || listFilters.value.page || 1
      const targetPage =
        entries.value.length === 0 && currentPage > 1 ? currentPage - 1 : currentPage

      await handlePageChange(targetPage)
    } catch (error) {
      toast.error(journalStore.error || 'فشل الحذف.')
    } finally {
      isDeleteDialogOpen.value = false
      entryToDelete.value = null
    }
  }
}
</script>
