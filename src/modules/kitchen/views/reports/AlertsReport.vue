<!-- src/modules/kitchen/views/reports/AlertsReport.vue -->
<!-- ما يجعل أرقام المتابعة ناقصة أو يحتاج مراجعة -->
<template>
  <p v-if="loading && !report" class="py-10 text-center text-text-muted">جارٍ التحميل...</p>
  <p v-else-if="groups.length === 0" class="py-10 text-center font-bold text-success">
    لا توجد تنبيهات.
  </p>
  <div v-else class="space-y-4">
    <AppCard v-for="group in groups" :key="group.type">
      <h2 class="mb-3 text-base font-bold text-text-primary">
        {{ group.title }}
        <span class="text-sm font-normal text-text-muted">({{ group.alerts.length }})</span>
      </h2>
      <ul class="space-y-2">
        <li
          v-for="(alert, index) in group.alerts"
          :key="index"
          class="rounded-lg bg-surface-ground px-3 py-2 text-sm text-text-secondary"
        >
          <span v-if="alert.section_name" class="font-bold text-text-primary">
            {{ alert.section_name }}:
          </span>
          {{ alert.message }}
        </li>
      </ul>
    </AppCard>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppCard from '@/components/ui/AppCard.vue'
import { useKitchenReport } from '@/modules/kitchen/composables/useKitchenReport'
import service from '@/modules/kitchen/services/kitchen.service'

// بترتيب الأهمية
const TITLES = {
  negative_stock: 'بيع أكثر من المستلم',
  dish_without_recipe: 'وجبات بلا وصفة',
  long_shift: 'عهدة مفتوحة منذ أكثر من يوم',
  unattended_sales: 'مبيعات دون طباخ مستلم',
  dish_without_section: 'أصناف لا تتبع أي قسم',
  cross_center_sales: 'مبيعات على مركز تكلفة آخر',
}

const props = defineProps({
  filters: { type: Object, required: true },
})

const { report, loading } = useKitchenReport(
  () => props.filters,
  (filters) => service.report('alerts', filters),
)

const groups = computed(() =>
  Object.entries(TITLES)
    .map(([type, title]) => ({
      type,
      title,
      alerts: (report.value?.data || []).filter((alert) => alert.type === type),
    }))
    .filter((group) => group.alerts.length > 0),
)
</script>
