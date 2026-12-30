<!-- src/modules/kitchen/views/CooksList.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 class="text-2xl font-bold text-text-primary">الطباخون</h1>
        <AppButton v-if="authStore.can('kitchen.cooks.create')" @click="openForm(null)">
          + طباخ جديد
        </AppButton>
      </div>

      <AppCard>
        <div class="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <AppInput id="cooks-search" v-model="searchText" placeholder="ابحث باسم الطباخ" />
          <AppDropdown
            id="cooks-section"
            v-model="sectionId"
            :options="sections"
            option-label="label"
            placeholder="كل الأقسام"
          />
        </div>

        <AppTable
          :headers="HEADERS"
          :items="cooks"
          :is-loading="loading"
          :row-clickable="authStore.can('kitchen.cooks.update')"
          @row-click="openForm"
        >
          <template #cell-name="{ item }">
            <span class="block font-bold text-text-primary">{{ item.name }}</span>
            <span
              v-if="item.employee && item.employee.name !== item.name"
              class="text-xs text-text-muted"
            >
              {{ item.employee.name }}
            </span>
          </template>
          <template #cell-section="{ item }">
            <span class="text-text-secondary">{{ item.section?.name || '—' }}</span>
          </template>
          <template #cell-status="{ item }">
            <AppBadge v-if="item.working_in" variant="success">
              مستلم الآن: {{ item.working_in }}
            </AppBadge>
            <AppBadge v-else-if="!item.is_active">موقوف</AppBadge>
            <span v-else class="text-text-muted">—</span>
          </template>
          <template #cell-actions="{ item }">
            <button
              v-if="authStore.can('kitchen.cooks.delete')"
              type="button"
              class="text-xs font-bold text-danger hover:underline"
              @click.stop="askToDelete(item)"
            >
              حذف
            </button>
          </template>
        </AppTable>
        <AppPagination v-if="meta" :meta="meta" @page-change="load" />
      </AppCard>
    </div>

    <CookFormDialog
      v-if="isFormOpen"
      :cook="selected"
      :sections="sections"
      @close="isFormOpen = false"
      @saved="load(meta?.current_page || 1)"
    />
    <AppConfirmDialog
      v-model="isDeleting"
      title="حذف الطباخ"
      :message="`يُحذف الطباخ «${selected?.name}». من له ورديات مسجلة لا يُحذف، ويمكنك إيقافه من التعديل.`"
      @confirmed="remove"
    />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import CookFormDialog from './components/CookFormDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { useSectionOptions } from '@/modules/kitchen/composables/useSectionOptions'
import service from '@/modules/kitchen/services/kitchen.service'

const HEADERS = [
  { key: 'name', label: 'الطباخ' },
  { key: 'section', label: 'قسمه المعتاد' },
  { key: 'status', label: 'الحالة' },
  { key: 'actions', label: '' },
]

const authStore = useAuthStore()
const toast = useToast()

const { sections, loadSections } = useSectionOptions()
const cooks = ref([])
const meta = ref(null)
const loading = ref(true)
const searchText = ref('')
const sectionId = ref(null)
const selected = ref(null)
const isFormOpen = ref(false)
const isDeleting = ref(false)

let lastRequest = 0
const load = async (page = 1) => {
  const current = ++lastRequest
  loading.value = true
  try {
    const { data } = await service.cooks({
      page,
      search: searchText.value.trim() || undefined,
      section_id: sectionId.value || undefined,
    })
    if (current !== lastRequest) return
    cooks.value = data.data
    meta.value = data.meta
  } catch (error) {
    if (current === lastRequest) toast.error(errorMessage(error, 'تعذر تحميل الطباخين.'))
  } finally {
    if (current === lastRequest) loading.value = false
  }
}
onMounted(() => {
  load()
  loadSections()
})

let timer = null
watch(searchText, () => {
  clearTimeout(timer)
  timer = setTimeout(load, 300)
})
watch(sectionId, () => load())
onBeforeUnmount(() => clearTimeout(timer))

const openForm = (cook) => {
  selected.value = cook
  isFormOpen.value = true
}

const askToDelete = (cook) => {
  selected.value = cook
  isDeleting.value = true
}

const remove = async () => {
  try {
    const { data } = await service.deleteCook(selected.value.id)
    toast.success(data.message)
    load(meta.value?.current_page || 1)
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
