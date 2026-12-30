<!-- src/modules/kitchen/views/reports/QuantitiesReport.vue -->
<!-- ما أخذه كل طباخ أو قسم من المواد، وأين ذهب -->
<template>
  <div class="space-y-4">
    <AppSegmented v-model="groupBy" :options="GROUPS" />

    <p v-if="loading && !report" class="py-10 text-center text-text-muted">جارٍ التحميل...</p>
    <p v-else-if="groups.length === 0" class="py-10 text-center text-text-muted">
      لا توجد حركات في هذه الفترة.
    </p>
    <template v-else>
      <FigureCard
        label="قيمة المصروف في الفترة"
        :value="formatCurrency(report.data.total_issued_value)"
      />
      <AppCard v-for="group in groups" :key="`${group.cook_id}-${group.section_id}`">
        <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 class="text-base font-bold text-text-primary">
            {{ group.cook_name || group.section_name }}
            <span v-if="group.cook_name" class="text-sm font-normal text-text-muted">
              {{ group.section_name }}
            </span>
          </h2>
          <span class="text-sm text-text-secondary">
            صُرف له بقيمة
            <span class="font-bold text-text-primary">{{
              formatCurrency(group.issued_value)
            }}</span>
          </span>
        </div>
        <AppTable :headers="HEADERS" :items="group.rows" :row-clickable="false">
          <template #cell-product_name="{ item }">
            <span class="font-bold text-text-primary">{{ item.product_name }}</span>
          </template>
          <template #cell-issued="{ item }">
            <span class="font-bold text-text-primary">
              {{ usedText(item.issued, item.unit_name) }}
            </span>
          </template>
          <template #cell-consumed="{ item }">
            {{ usedText(item.consumed, item.unit_name) }}
          </template>
          <template #cell-waste="{ item }">{{ usedText(item.waste, item.unit_name) }}</template>
          <template #cell-hospitality="{ item }">
            {{ usedText(item.hospitality, item.unit_name) }}
          </template>
          <template #cell-returned="{ item }">
            {{ usedText(item.returned, item.unit_name) }}
          </template>
          <template #cell-issued_value="{ item }">{{ formatCurrency(item.issued_value) }}</template>
        </AppTable>
      </AppCard>
    </template>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import FigureCard from '@/components/ui/FigureCard.vue'
import { useKitchenReport } from '@/modules/kitchen/composables/useKitchenReport'
import { usedText } from '@/modules/kitchen/format'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/kitchen/services/kitchen.service'

const GROUPS = [
  { value: 'cook', label: 'حسب الطباخ' },
  { value: 'section', label: 'حسب القسم' },
]
const HEADERS = [
  { key: 'product_name', label: 'المادة' },
  { key: 'issued', label: 'صُرف' },
  { key: 'consumed', label: 'استهلاك المبيعات' },
  { key: 'waste', label: 'تالف' },
  { key: 'hospitality', label: 'ضيافة' },
  { key: 'returned', label: 'عاد للمخزن' },
  { key: 'issued_value', label: 'قيمة المصروف' },
]

const props = defineProps({
  filters: { type: Object, required: true },
})

const groupBy = ref('cook')
const { report, loading } = useKitchenReport(
  () => ({ ...props.filters, group_by: groupBy.value }),
  (filters) => service.report('quantities', filters),
)

const groups = computed(() =>
  (report.value?.data.groups || []).map((group) => ({
    ...group,
    rows: group.materials.map((item) => ({ ...item, id: item.product_id })),
  })),
)
</script>
