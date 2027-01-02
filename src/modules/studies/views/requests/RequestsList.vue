<!-- src/modules/studies/views/requests/RequestsList.vue -->
<template>
  <div class="space-y-6">
    <div v-if="summary" class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <FigureCard
        label="تنتظر ردك"
        :value="formatNumber(summary.counts.new)"
        hint="طلبات جديدة لم تتواصل مع أصحابها"
        :tone="summary.counts.new ? 'warning' : ''"
      />
      <FigureCard
        label="عمولات عند الموردين"
        :value="formatCurrency(summary.commission_due)"
        hint="العميل اشترى ولم تقبض بعد"
      />
      <FigureCard
        label="عمولات قبضتها"
        :value="formatCurrency(summary.commission_paid)"
        tone="success"
      />
    </div>

    <AppCard>
      <div class="mb-4 space-y-3">
        <div class="flex gap-2 overflow-x-auto pb-1">
          <button
            v-for="option in statuses"
            :key="option.value"
            type="button"
            class="whitespace-nowrap rounded-full border px-4 py-2 text-xs font-bold transition-colors"
            :class="
              status === option.value
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-surface-border bg-surface-section text-text-secondary hover:border-primary/70'
            "
            :aria-pressed="status === option.value"
            @click="status = option.value"
          >
            {{ option.label }}
          </button>
        </div>
        <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
          <AppInput
            id="requests-search"
            v-model="searchText"
            placeholder="ابحث بالاسم أو الهاتف أو رقم الطلب"
            @update:model-value="search"
          />
          <AppDropdown
            v-if="studies.length"
            id="requests-study"
            v-model="studyId"
            :options="studies"
            placeholder="كل الدراسات"
          />
        </div>
      </div>

      <AppTable
        :headers="HEADERS"
        :items="items"
        :is-loading="loading && !items.length"
        @row-click="opened = $event"
      >
        <template #cell-name="{ item }">
          <span class="block font-bold text-text-primary">{{ item.name }}</span>
          <span class="text-xs text-text-muted">
            رقم {{ item.id }} · <span dir="ltr">{{ item.phone }}</span>
          </span>
        </template>
        <template #cell-study="{ item }">
          <span class="block text-text-primary">{{ item.study_name }}</span>
          <span class="text-xs text-text-muted">
            {{ [item.size_name, item.region_name].filter(Boolean).join(' · ') }}
          </span>
        </template>
        <template #cell-status="{ item }">
          <AppBadge :variant="LEAD_VARIANTS[item.status]">{{ item.status_label }}</AppBadge>
        </template>
        <template #cell-supplier="{ item }">
          <span class="text-text-secondary">{{ item.supplier_name || '—' }}</span>
        </template>
        <template #cell-commission="{ item }">
          <span class="font-bold text-text-primary">
            {{ item.commission_amount === null ? '—' : formatCurrency(item.commission_amount) }}
          </span>
        </template>
        <template #cell-date="{ item }">
          <span class="text-text-secondary">{{ formatDate(item.created_at) }}</span>
        </template>
      </AppTable>
      <AppPagination :meta="meta" @page-change="load" />
    </AppCard>
    <RequestDialog
      v-if="opened"
      :request="opened"
      @close="opened = null"
      @saved="finish"
      @terms="$emit('terms')"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppTable from '@/components/ui/AppTable.vue'
import FigureCard from '@/components/ui/FigureCard.vue'
import RequestDialog from './RequestDialog.vue'
import { usePagedList } from '@/composables/usePagedList'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { LEAD_VARIANTS, formatNumber } from '@/modules/studies/format'
import service from '@/modules/studies/services/requests.service'
import studiesService from '@/modules/studies/services/studies.service'

const HEADERS = [
  { key: 'name', label: 'صاحب الطلب' },
  { key: 'study', label: 'عايز يبدأ' },
  { key: 'status', label: 'الحالة' },
  { key: 'supplier', label: 'المورد' },
  { key: 'commission', label: 'العمولة' },
  { key: 'date', label: 'التاريخ' },
]
const STATUSES = [
  { value: '', label: 'الكل' },
  { value: 'new', label: 'جديد' },
  { value: 'connected', label: 'وصل بالمورد' },
  { value: 'bought', label: 'اشترى' },
  { value: 'commission_paid', label: 'قُبضت العمولة' },
  { value: 'cancelled', label: 'ملغي' },
]

defineEmits(['terms'])

const authStore = useAuthStore()
const status = ref('')
const searchText = ref('')
const studyId = ref(null)
const studies = ref([])
const summary = ref(null)
const opened = ref(null)

const request = async (params) => {
  const response = await service.list(params)
  summary.value = response.data.summary
  return response
}
const { items, meta, loading, load, reload, search } = usePagedList(request, () => ({
  status: status.value,
  search: searchText.value.trim(),
  study_id: studyId.value,
}))
watch([status, studyId], () => load())

const statuses = computed(() =>
  STATUSES.map((option) => {
    const count = summary.value?.counts[option.value]
    return count ? { ...option, label: `${option.label} (${count})` } : option
  }),
)

onMounted(async () => {
  load()
  if (!authStore.can('studies.studies.view')) return
  try {
    studies.value = (await studiesService.list({ per_page: 100 })).data.data
  } catch {
    // التصفية بالدراسة مساعدة فقط، والقائمة تعمل دونها
  }
})

const finish = () => {
  opened.value = null
  reload()
}
</script>
