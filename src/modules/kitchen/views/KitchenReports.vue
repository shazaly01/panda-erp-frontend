<!-- src/modules/kitchen/views/KitchenReports.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <h1 class="text-2xl font-bold text-text-primary">تقارير الإنتاج</h1>

      <div class="overflow-x-auto pb-1">
        <AppSegmented v-model="tab" class="min-w-[44rem]" :options="TABS" />
      </div>

      <AppCard>
        <div class="space-y-3">
          <AppSegmented :model-value="period" :options="PERIODS" @update:model-value="setPeriod" />
          <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <AppInput
              id="report-from"
              :model-value="dates.date_from"
              type="date"
              label="من"
              @update:model-value="setDate('date_from', $event)"
            />
            <AppInput
              id="report-to"
              :model-value="dates.date_to"
              type="date"
              label="إلى"
              @update:model-value="setDate('date_to', $event)"
            />
            <AppDropdown
              v-if="centers.length > 1"
              id="report-center"
              v-model="centerId"
              label="المطعم"
              :options="centers"
              placeholder="كل المطاعم"
            />
            <AppDropdown
              id="report-section"
              v-model="sectionId"
              label="القسم"
              :options="centerSections"
              option-label="label"
              placeholder="كل الأقسام"
            />
            <AppDropdown
              v-if="hasCookFilter"
              id="report-cook"
              v-model="cookId"
              label="الطباخ"
              :options="cooks"
              placeholder="كل الطباخين"
            />
          </div>
        </div>
      </AppCard>

      <component :is="REPORTS[tab]" :filters="filters" />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { format, startOfMonth, startOfWeek, subMonths, endOfMonth } from 'date-fns'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import QuantitiesReport from './reports/QuantitiesReport.vue'
import VarianceReport from './reports/VarianceReport.vue'
import SectionCostsReport from './reports/SectionCostsReport.vue'
import LossesReport from './reports/LossesReport.vue'
import ShiftsReport from './reports/ShiftsReport.vue'
import AlertsReport from './reports/AlertsReport.vue'
import { useSectionOptions } from '@/modules/kitchen/composables/useSectionOptions'
import service from '@/modules/kitchen/services/kitchen.service'

const TABS = [
  { value: 'variance', label: 'الوفر والعجز' },
  { value: 'quantities', label: 'الكميات' },
  { value: 'costs', label: 'المصروف والمبيعات' },
  { value: 'losses', label: 'التالف والضيافة' },
  { value: 'shifts', label: 'الورديات' },
  { value: 'alerts', label: 'التنبيهات' },
]
const REPORTS = {
  variance: VarianceReport,
  quantities: QuantitiesReport,
  costs: SectionCostsReport,
  losses: LossesReport,
  shifts: ShiftsReport,
  alerts: AlertsReport,
}
const PERIODS = [
  { value: 'today', label: 'اليوم' },
  { value: 'week', label: 'هذا الأسبوع' },
  { value: 'month', label: 'هذا الشهر' },
  { value: 'last_month', label: 'الشهر الماضي' },
]

const day = (date) => format(date, 'yyyy-MM-dd')
const periodDates = (period) => {
  const now = new Date()
  if (period === 'today') return { date_from: day(now), date_to: day(now) }
  // الأسبوع يبدأ السبت
  if (period === 'week') {
    return { date_from: day(startOfWeek(now, { weekStartsOn: 6 })), date_to: day(now) }
  }
  if (period === 'last_month') {
    const last = subMonths(now, 1)
    return { date_from: day(startOfMonth(last)), date_to: day(endOfMonth(last)) }
  }
  return { date_from: day(startOfMonth(now)), date_to: day(now) }
}

const tab = ref('variance')
const period = ref('month')
const dates = ref(periodDates('month'))
const centerId = ref(null)
const sectionId = ref(null)
const cookId = ref(null)
const cooks = ref([])
const { sections, centers, loadSections } = useSectionOptions()

const setPeriod = (value) => {
  period.value = value
  dates.value = periodDates(value)
}
const setDate = (key, value) => {
  const next = { ...dates.value, [key]: value }
  // تاريخ بداية بعد النهاية يعني أن المستخدم يختار يوماً جديداً
  if (next.date_from && next.date_to && next.date_from > next.date_to) {
    next.date_from = value
    next.date_to = value
  }
  period.value = ''
  dates.value = next
}

const centerSections = computed(() =>
  centerId.value
    ? sections.value.filter((item) => item.cost_center_id === centerId.value)
    : sections.value,
)
watch(centerId, () => {
  if (!centerSections.value.some((item) => item.id === sectionId.value)) sectionId.value = null
})

// المصروف والتنبيهات للقسم كله لا لطباخ
const hasCookFilter = computed(() => !['costs', 'alerts'].includes(tab.value))

const filters = computed(() => ({
  date_from: dates.value.date_from || undefined,
  date_to: dates.value.date_to || undefined,
  cost_center_id: centerId.value || undefined,
  section_id: sectionId.value || undefined,
  cook_id: (hasCookFilter.value && cookId.value) || undefined,
}))

onMounted(async () => {
  loadSections()
  try {
    const { data } = await service.cooks({ per_page: 200 })
    cooks.value = data.data
  } catch (error) {
    // الفلتر اختياري، والتقارير تعمل بدونه
    console.error('تعذر تحميل الطباخين:', error)
  }
})
</script>
