<!-- src/modules/kitchen/views/reports/ShiftsReport.vue -->
<template>
  <AppCard>
    <AppTable
      :headers="HEADERS"
      :items="report?.data || []"
      :is-loading="loading"
      @row-click="shiftId = $event.id"
    >
      <template #cell-cook="{ item }">
        <span class="font-bold text-text-primary">{{ item.cook.name }}</span>
      </template>
      <template #cell-section="{ item }">
        <span class="text-text-secondary">{{ item.section.name }}</span>
      </template>
      <template #cell-opened_at="{ item }">{{ dateTimeText(item.opened_at) }}</template>
      <template #cell-closed_at="{ item }">
        <AppBadge v-if="!item.closed_at" variant="success">مستلم الآن</AppBadge>
        <span v-else>{{ dateTimeText(item.closed_at) }}</span>
      </template>
      <template #cell-actions>
        <span class="text-xs font-bold text-primary">التفاصيل</span>
      </template>
    </AppTable>
    <AppPagination v-if="report" :meta="report.meta" @page-change="page = $event" />
    <ShiftDialog v-if="shiftId" :shift-id="shiftId" @close="shiftId = null" @saved="load" />
  </AppCard>
</template>

<script setup>
import { ref, watch } from 'vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import ShiftDialog from '../components/ShiftDialog.vue'
import { useKitchenReport } from '@/modules/kitchen/composables/useKitchenReport'
import { dateTimeText } from '@/modules/kitchen/format'
import service from '@/modules/kitchen/services/kitchen.service'

const HEADERS = [
  { key: 'cook', label: 'الطباخ' },
  { key: 'section', label: 'القسم' },
  { key: 'opened_at', label: 'استلم' },
  { key: 'closed_at', label: 'سلّم' },
  { key: 'actions', label: '' },
]

const props = defineProps({
  filters: { type: Object, required: true },
})

const shiftId = ref(null)
const page = ref(1)
watch(
  () => props.filters,
  () => {
    page.value = 1
  },
)

const { report, loading, load } = useKitchenReport(
  () => ({ ...props.filters, page: page.value }),
  (filters) => service.shifts(filters),
)
</script>
