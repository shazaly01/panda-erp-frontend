<!-- src/modules/loyalty/views/LoyaltyReports.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-6xl space-y-6 pb-12">
      <h1 class="text-2xl font-bold text-text-primary">تقارير الولاء</h1>
      <AppSegmented v-model="tab" :options="TABS" />

      <AppCard>
        <div class="space-y-3">
          <AppSegmented :model-value="period" :options="PERIODS" @update:model-value="setPeriod" />
          <div class="grid grid-cols-2 gap-3 sm:max-w-md">
            <AppInput
              id="loyalty-from"
              :model-value="dates.date_from"
              type="date"
              label="من"
              @update:model-value="setDate('date_from', $event)"
            />
            <AppInput
              id="loyalty-to"
              :model-value="dates.date_to"
              type="date"
              label="إلى"
              @update:model-value="setDate('date_to', $event)"
            />
          </div>
        </div>
      </AppCard>

      <component :is="REPORTS[tab]" :filters="filters" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { endOfMonth, format, startOfMonth, startOfWeek, subMonths } from 'date-fns'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import OffersReport from './reports/OffersReport.vue'
import PointsReport from './reports/PointsReport.vue'
import ReviewReport from './reports/ReviewReport.vue'

const TABS = [
  { value: 'offers', label: 'ربح العروض' },
  { value: 'points', label: 'النقاط التي عليكم' },
  { value: 'review', label: 'للمراجعة' },
]
const REPORTS = { offers: OffersReport, points: PointsReport, review: ReviewReport }
const PERIODS = [
  { value: 'today', label: 'اليوم' },
  { value: 'week', label: 'هذا الأسبوع' },
  { value: 'month', label: 'هذا الشهر' },
  { value: 'last_month', label: 'الشهر الماضي' },
]

const day = (date) => format(date, 'yyyy-MM-dd')
const periodDates = (value) => {
  const now = new Date()
  const last = subMonths(now, 1)
  const ranges = {
    today: [now, now],
    week: [startOfWeek(now, { weekStartsOn: 6 }), now], // الأسبوع يبدأ السبت
    month: [startOfMonth(now), now],
    last_month: [startOfMonth(last), endOfMonth(last)],
  }
  const [from, to] = ranges[value]
  return { date_from: day(from), date_to: day(to) }
}

const tab = ref('offers')
const period = ref('month')
const dates = ref(periodDates('month'))

const setPeriod = (value) => {
  period.value = value
  dates.value = periodDates(value)
}

const setDate = (key, value) => {
  const next = { ...dates.value, [key]: value }
  // بداية بعد النهاية تعني أن المستخدم يختار يوماً جديداً
  if (next.date_from && next.date_to && next.date_from > next.date_to) {
    next.date_from = value
    next.date_to = value
  }
  period.value = ''
  dates.value = next
}

const filters = computed(() => ({
  date_from: dates.value.date_from || undefined,
  date_to: dates.value.date_to || undefined,
}))
</script>
