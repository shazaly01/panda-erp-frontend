<!-- src/modules/projects/views/ProjectsList.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 class="text-2xl font-bold text-text-primary">المشاريع</h1>
        <AppButton v-if="authStore.can('projects.projects.create')" @click="isCreating = true">
          + مشروع جديد
        </AppButton>
      </div>

      <AppCard>
        <div class="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <AppInput id="projects-search" v-model="searchText" placeholder="ابحث باسم المشروع" />
          <AppDropdown
            id="projects-year"
            v-model="yearId"
            :options="years"
            :filter="false"
            :show-clear="false"
            placeholder="السنة المالية"
          />
        </div>

        <AppTable
          :headers="HEADERS"
          :items="visibleProjects"
          :is-loading="loading"
          @row-click="open($event.id)"
        >
          <template #cell-name="{ item }">
            <span class="block font-bold text-text-primary">{{ item.name }}</span>
            <span class="text-xs text-text-muted">
              {{ item.funding_type_label }}
              <template v-if="item.status !== 'active'"> · {{ item.status_label }}</template>
            </span>
          </template>
          <template #cell-revenues="{ item }">{{ formatCurrency(item.revenues) }}</template>
          <template #cell-expenses="{ item }">{{ formatCurrency(item.expenses) }}</template>
          <template #cell-profit="{ item }">
            <span class="font-bold" :class="item.profit < 0 ? 'text-danger' : 'text-success'">
              {{ profitText(item.profit) }}
            </span>
          </template>
          <template #cell-supervisors="{ item }">
            <AppBadge v-if="item.pending_reason" variant="warning">لم يُحسب بعد</AppBadge>
            <span v-else-if="item.settlement" class="text-text-secondary">
              {{ formatCurrency(item.settlement.supervisors_amount) }}
            </span>
            <span v-else class="text-text-muted">—</span>
          </template>
        </AppTable>
      </AppCard>
    </div>
    <ProjectFormDialog v-if="isCreating" @close="isCreating = false" @saved="open($event.id)" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import ProjectFormDialog from './components/ProjectFormDialog.vue'
import { useFiscalYearChoice } from '@/modules/accounting/composables/useFiscalYearChoice'
import { errorMessage } from '@/composables/useFormErrors'
import { formatCurrency } from '@/utils/formatters'
import { profitText } from '@/modules/projects/format'
import service from '@/modules/projects/services/project.service'

const HEADERS = [
  { key: 'name', label: 'المشروع' },
  { key: 'revenues', label: 'الإيراد' },
  { key: 'expenses', label: 'المصروف' },
  { key: 'profit', label: 'الربح' },
  { key: 'supervisors', label: 'نصيب المشرفين' },
]

const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const { years, yearId, loadYears } = useFiscalYearChoice()
const projects = ref([])
const loading = ref(true)
const searchText = ref('')
const isCreating = ref(false)

const visibleProjects = computed(() => {
  const text = searchText.value.trim()
  return text ? projects.value.filter((item) => item.name.includes(text)) : projects.value
})

const load = async () => {
  const id = yearId.value
  loading.value = true
  try {
    const { data } = await service.yearOverview(id)
    if (id === yearId.value) projects.value = data.data
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل المشاريع.'))
  } finally {
    loading.value = false
  }
}
watch(yearId, (id) => id && load())

onMounted(async () => {
  await loadYears()
  if (!yearId.value) {
    loading.value = false
    toast.error('لا توجد سنة مالية ظاهرة لك. أضف سنة مالية أو اطلب صلاحية عرضها.')
  }
})

const open = (id) =>
  router.push({ name: 'ProjectPage', params: { id }, query: { year: yearId.value } })
</script>
