<!-- src/modules/loyalty/views/reports/PointsReport.vue -->
<!-- النقاط دَين على المحل: كم قيمتها الآن، وكيف تحركت في الفترة -->
<template>
  <p v-if="loading && !report" class="py-10 text-center text-text-muted">جارٍ التحميل...</p>
  <div v-else-if="data" class="space-y-4" :class="{ 'opacity-60': loading }">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div class="rounded-xl border border-points/30 bg-points/10 p-5">
        <p class="text-xs font-semibold text-text-secondary">نقاط العملاء الآن تساوي</p>
        <p class="mt-1 text-3xl font-bold text-points">
          {{ formatCurrency(data.outstanding_value) }}
        </p>
        <p class="mt-1 text-sm text-text-secondary">
          {{ pointsText(data.outstanding_points) }}، والنقطة بـ
          {{ formatCurrency(data.point_value) }}
        </p>
      </div>
      <div class="rounded-xl border border-surface-border bg-surface-section p-5">
        <p class="text-xs font-semibold text-text-secondary">
          ينتهي منها خلال {{ data.expiring_in_days }} يوماً
        </p>
        <p class="mt-1 text-3xl font-bold text-text-primary">
          {{ formatCurrency(data.expiring_value) }}
        </p>
        <p class="mt-1 text-sm text-text-secondary">{{ pointsText(data.expiring_points) }}</p>
      </div>
    </div>

    <AppCard>
      <h2 class="mb-3 text-lg font-bold text-text-primary">حركة النقاط في الفترة</h2>
      <dl class="divide-y divide-surface-border">
        <div
          v-for="row in MOVEMENTS"
          :key="row.type"
          class="flex items-center justify-between gap-4 py-2.5"
        >
          <dt class="text-sm text-text-secondary">{{ row.label }}</dt>
          <dd class="text-base font-bold text-text-primary">
            {{ pointsText(row.signed ? data.period[row.type] : Math.abs(data.period[row.type])) }}
          </dd>
        </div>
      </dl>
    </AppCard>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppCard from '@/components/ui/AppCard.vue'
import { useKitchenReport as useReport } from '@/modules/kitchen/composables/useKitchenReport'
import { pointsText } from '@/modules/loyalty/format'
import service from '@/modules/loyalty/services/loyalty.service'
import { formatCurrency } from '@/utils/formatters'

const MOVEMENTS = [
  { type: 'earn', label: 'كسبها العملاء' },
  { type: 'redeem', label: 'دفعوا بها' },
  { type: 'expire', label: 'انتهت دون استخدام' },
  { type: 'adjust', label: 'تسويات يدوية (الصافي)', signed: true },
]

const props = defineProps({ filters: { type: Object, required: true } })

const { report, loading } = useReport(
  () => props.filters,
  (filters) => service.report('liability', filters),
)
const data = computed(() => report.value?.data)
</script>
