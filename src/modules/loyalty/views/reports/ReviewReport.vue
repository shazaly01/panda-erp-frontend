<!-- src/modules/loyalty/views/reports/ReviewReport.vue -->
<!-- ما يستحق نظرة المدير. ليس اتهاماً، فلكل سطر تفسير محتمل -->
<template>
  <p v-if="loading && !report" class="py-10 text-center text-text-muted">جارٍ التحميل...</p>
  <p v-else-if="report && isEmpty" class="py-10 text-center font-bold" :class="TONES.saving">
    لا يوجد ما يحتاج مراجعة في هذه الفترة.
  </p>
  <div v-else-if="report" class="space-y-4" :class="{ 'opacity-60': loading }">
    <AppCard v-if="data.repeated_invoices.length > 0">
      <h2 class="text-lg font-bold text-text-primary">فواتير كثيرة لعضو واحد في يوم واحد</h2>
      <p class="mb-2 mt-1 text-sm text-text-secondary">
        قد يكون عميلاً نشطاً، وقد يسجّل الكاشير فواتير غيره برقمه.
      </p>
      <ul class="divide-y divide-surface-border">
        <li v-for="(row, index) in data.repeated_invoices" :key="index" :class="LINE">
          <MemberLink :row="row" />
          <span class="text-text-secondary">
            <strong class="text-base" :class="TONES.notice">
              {{ numberText(row.invoices) }} فواتير
            </strong>
            يوم {{ dateText(row.day) }}
          </span>
          <span class="text-text-secondary">
            كسب <strong class="text-points">{{ pointsText(row.points) }}</strong>
          </span>
          <span class="text-text-secondary">
            الكاشير <strong class="text-text-primary">{{ row.cashier || '—' }}</strong>
          </span>
        </li>
      </ul>
    </AppCard>

    <AppCard v-if="data.approvals.length > 0">
      <h2 class="mb-2 text-lg font-bold text-text-primary">من وافق على الدفع بالنقاط</h2>
      <ul class="divide-y divide-surface-border">
        <li v-for="(row, index) in data.approvals" :key="index" :class="LINE">
          <span class="min-w-[10rem] flex-1 text-text-secondary">
            المشرف <strong class="text-text-primary">{{ row.supervisor || '—' }}</strong>
          </span>
          <span class="text-text-secondary">
            للكاشير <strong class="text-text-primary">{{ row.cashier || '—' }}</strong>
          </span>
          <span class="text-text-secondary">
            عدد المرات <strong class="text-text-primary">{{ numberText(row.times) }}</strong>
          </span>
          <span class="text-text-secondary">
            بمبلغ <strong class="text-points">{{ formatCurrency(row.total) }}</strong>
          </span>
        </li>
      </ul>
    </AppCard>

    <AppCard v-if="data.adjustments.length > 0">
      <h2 class="mb-2 text-lg font-bold text-text-primary">تسويات يدوية للنقاط</h2>
      <ul class="divide-y divide-surface-border">
        <li v-for="(row, index) in data.adjustments" :key="index" :class="LINE">
          <MemberLink :row="row" />
          <strong class="text-base" :class="row.points < 0 ? TONES.loss : TONES.points">
            {{ row.points > 0 ? '+' : '' }}{{ pointsText(row.points) }}
          </strong>
          <span class="flex-1 text-text-primary">{{ row.reason }}</span>
          <span class="text-text-secondary">
            {{ row.created_by || '—' }} · {{ dateTimeText(row.created_at) }}
          </span>
        </li>
      </ul>
    </AppCard>
  </div>
</template>

<script setup>
import { computed, h } from 'vue'
import { RouterLink } from 'vue-router'
import AppCard from '@/components/ui/AppCard.vue'
import { useKitchenReport as useReport } from '@/modules/kitchen/composables/useKitchenReport'
import { TONES, dateText, dateTimeText, numberText, pointsText } from '@/modules/loyalty/format'
import service from '@/modules/loyalty/services/loyalty.service'
import { formatCurrency } from '@/utils/formatters'

const LINE = 'flex flex-wrap items-center gap-x-6 gap-y-1 py-2.5 text-sm'

const props = defineProps({ filters: { type: Object, required: true } })

const { report, loading } = useReport(
  () => props.filters,
  (filters) => service.report('review', filters),
)
const data = computed(() => report.value?.data)
const isEmpty = computed(() => Object.values(data.value).every((rows) => rows.length === 0))

const MemberLink = ({ row }) =>
  h(
    RouterLink,
    {
      to: { name: 'LoyaltyMember', params: { id: row.member_id } },
      class: 'min-w-[10rem] flex-1 font-bold text-text-primary hover:text-primary hover:underline',
    },
    () => row.member_name || row.member_number,
  )
MemberLink.props = ['row']
</script>
