<!-- src/modules/kitchen/views/reports/SectionCostsReport.vue -->
<!-- ما صُرف لكل قسم مقابل مبيعات أصنافه -->
<template>
  <div class="space-y-4">
    <div v-if="report" class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <FigureCard label="مصروف المواد" :value="formatCurrency(report.data.totals.expense)" />
      <FigureCard label="صافي المبيعات" :value="formatCurrency(report.data.totals.sales)" />
      <FigureCard
        label="تكلفة المبيع حسب الوصفات"
        :value="formatCurrency(report.data.totals.recipe_cost)"
      />
      <FigureCard
        label="الباقي في الأقسام الآن"
        :value="formatCurrency(report.data.totals.remaining_value)"
      />
    </div>
    <AppCard>
      <AppTable :headers="HEADERS" :items="rows" :is-loading="loading" :row-clickable="false">
        <template #cell-section_name="{ item }">
          <span class="block font-bold text-text-primary">{{ item.section_name }}</span>
          <span class="text-xs text-text-muted">{{ item.cost_center_name }}</span>
        </template>
        <template #cell-expense="{ item }">
          <span class="font-bold text-text-primary">{{ formatCurrency(item.expense) }}</span>
        </template>
        <template #cell-sales="{ item }">{{ formatCurrency(item.sales) }}</template>
        <template #cell-expense_percent="{ item }">
          <span class="font-bold text-text-primary">
            {{ item.expense_percent === null ? '—' : `${item.expense_percent}%` }}
          </span>
        </template>
        <template #cell-recipe_cost="{ item }">{{ formatCurrency(item.recipe_cost) }}</template>
        <template #cell-lost="{ item }">{{
          formatCurrency(item.waste + item.hospitality)
        }}</template>
        <template #cell-remaining_value="{ item }">
          {{ formatCurrency(item.remaining_value) }}
        </template>
      </AppTable>
      <p class="mt-3 text-xs text-text-muted">
        المصروف هو كل ما صُرف للقسم في الفترة، وقد يكون جزء منه باقياً في القسم لم يُستهلك بعد.
      </p>
    </AppCard>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import FigureCard from '@/components/ui/FigureCard.vue'
import { useKitchenReport } from '@/modules/kitchen/composables/useKitchenReport'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/kitchen/services/kitchen.service'

const HEADERS = [
  { key: 'section_name', label: 'القسم' },
  { key: 'expense', label: 'مصروف المواد' },
  { key: 'sales', label: 'صافي المبيعات' },
  { key: 'expense_percent', label: 'المصروف من المبيعات' },
  { key: 'recipe_cost', label: 'حسب الوصفات' },
  { key: 'lost', label: 'تالف وضيافة' },
  { key: 'remaining_value', label: 'الباقي الآن' },
]

const props = defineProps({
  filters: { type: Object, required: true },
})

const { report, loading } = useKitchenReport(
  () => props.filters,
  (filters) => service.report('section-costs', filters),
)

const rows = computed(() =>
  (report.value?.data.sections || []).map((item) => ({ ...item, id: item.section_id })),
)
</script>
