<!-- src/modules/kitchen/views/reports/VarianceReport.vue -->
<!-- الوفر والعجز لكل طباخ من الورديات التي جُردت -->
<template>
  <div class="space-y-4">
    <p v-if="loading && !report" class="py-10 text-center text-text-muted">جارٍ التحميل...</p>
    <p v-else-if="cooks.length === 0" class="py-10 text-center text-text-muted">
      لا توجد ورديات مُسلَّمة في هذه الفترة.
    </p>
    <template v-else>
      <div class="grid grid-cols-2 gap-3">
        <FigureCard
          label="العجز"
          :value="formatCurrency(-report.data.shortage_value || 0)"
          :tone="report.data.shortage_value < 0 ? 'danger' : ''"
        />
        <FigureCard
          label="الوفر"
          :value="formatCurrency(report.data.surplus_value)"
          :tone="report.data.surplus_value > 0 ? 'success' : ''"
        />
      </div>

      <AppCard v-for="cook in cooks" :key="cook.key">
        <button
          type="button"
          class="flex w-full flex-wrap items-center justify-between gap-3 text-right"
          :aria-expanded="openKey === cook.key"
          @click="openKey = openKey === cook.key ? '' : cook.key"
        >
          <span>
            <span class="block text-base font-bold text-text-primary">{{ cook.cook_name }}</span>
            <span class="text-xs text-text-muted">
              {{ cook.section_name }} · عدد الورديات {{ cook.shifts_count }}
            </span>
          </span>
          <span class="flex flex-wrap items-center gap-4 text-sm font-bold">
            <span v-if="cook.shortage_value" class="text-danger">
              {{ varianceText(cook.shortage_value) }}
            </span>
            <span v-if="cook.surplus_value" class="text-success">
              {{ varianceText(cook.surplus_value) }}
            </span>
            <span v-if="!cook.shortage_value && !cook.surplus_value" class="text-text-muted">
              مطابق
            </span>
            <span class="text-primary">{{ openKey === cook.key ? 'إخفاء' : 'التفاصيل' }}</span>
          </span>
        </button>

        <div v-if="openKey === cook.key" class="mt-4 space-y-2">
          <AppTable :headers="HEADERS" :items="cook.rows" :row-clickable="false">
            <template #cell-product_name="{ item }">
              <span class="block font-bold text-text-primary">{{ item.product_name }}</span>
              <span v-if="item.uncounted_shifts" class="text-xs text-warning">
                لم تُجرد في {{ item.uncounted_shifts }} وردية
              </span>
            </template>
            <template #cell-consumed="{ item }">
              {{ usedText(item.consumed, item.unit_name) }}
            </template>
            <template #cell-variance="{ item }">
              <span class="block font-bold" :class="varianceClass(item.variance)">
                {{ varianceText(item.variance, (value) => quantityText(value, item.unit_name)) }}
              </span>
              <span v-if="item.shared_variance" class="text-xs text-warning">
                ومشترك مع غيره:
                {{
                  varianceText(item.shared_variance, (value) => quantityText(value, item.unit_name))
                }}
              </span>
            </template>
            <template #cell-variance_value="{ item }">
              {{ item.variance_value ? formatCurrency(Math.abs(item.variance_value)) : '—' }}
            </template>
            <template #cell-variance_percent="{ item }">
              <AppBadge v-if="item.over_tolerance" variant="danger">
                {{ percentText(item.variance_percent) }} خارج المسموح
              </AppBadge>
              <span v-else class="text-text-secondary">
                {{ percentText(item.variance_percent) }}
              </span>
            </template>
          </AppTable>
          <p class="text-xs text-text-muted">
            الفرق المسموح به في القسم {{ cook.tolerance_percent }}%.
          </p>
        </div>
      </AppCard>
    </template>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import FigureCard from '@/components/ui/FigureCard.vue'
import { useKitchenReport } from '@/modules/kitchen/composables/useKitchenReport'
import { quantityText, usedText, varianceClass, varianceText } from '@/modules/kitchen/format'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/kitchen/services/kitchen.service'

const HEADERS = [
  { key: 'product_name', label: 'المادة' },
  { key: 'consumed', label: 'استهلاك المبيعات' },
  { key: 'variance', label: 'الفرق' },
  { key: 'variance_value', label: 'قيمته' },
  { key: 'variance_percent', label: 'نسبته من الاستهلاك' },
]

const props = defineProps({
  filters: { type: Object, required: true },
})

const openKey = ref('')
const { report, loading } = useKitchenReport(
  () => props.filters,
  (filters) => service.report('variance', filters),
)

const cooks = computed(() =>
  (report.value?.data.cooks || []).map((cook) => ({
    ...cook,
    key: `${cook.cook_id}-${cook.section_id}`,
    rows: cook.materials.map((item) => ({ ...item, id: item.product_id })),
  })),
)

const percentText = (value) => (value === null ? '' : `${Math.abs(value)}%`)
</script>
