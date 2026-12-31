<!-- src/modules/loyalty/views/reports/OffersReport.vue -->
<!-- هل ربح العرض؟ الربح أولاً، ثم الأرقام التي صنعته -->
<template>
  <p v-if="loading && !report" class="py-10 text-center text-text-muted">جارٍ التحميل...</p>
  <p v-else-if="offers.length === 0" class="py-10 text-center text-text-secondary">
    لم يُستخدم أي عرض في هذه الفترة.
  </p>
  <div v-else class="space-y-4" :class="{ 'opacity-60': loading }">
    <AppCard v-for="offer in offers" :key="offer.offer_id">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <RouterLink
            :to="{ name: 'LoyaltyOfferEdit', params: { id: offer.offer_id } }"
            class="text-lg font-bold text-text-primary hover:text-primary hover:underline"
          >
            {{ offer.offer_name }}
          </RouterLink>
          <p class="mt-1 text-sm text-text-secondary">
            {{ STATUS[offer.status] }} · {{ numberText(offer.invoices) }} فاتورة
          </p>
        </div>
        <div class="text-left">
          <p class="text-xs text-text-muted">{{ offer.profit < 0 ? 'خسارته' : 'ربحه' }}</p>
          <p class="text-2xl font-bold" :class="profitTone(offer)">
            {{ formatCurrency(Math.abs(offer.profit)) }}
          </p>
          <p class="text-sm text-text-secondary">
            {{ numberText(offer.profit_percent) }}% من مبيعاته
          </p>
        </div>
      </div>

      <dl class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div v-for="figure in FIGURES" :key="figure.key">
          <dt class="text-xs text-text-muted">{{ figure.label }}</dt>
          <dd class="text-base font-bold text-text-primary">
            {{ formatCurrency(offer[figure.key]) }}
          </dd>
        </div>
      </dl>

      <DetailsFold v-if="offer.segments.length > 1" class="mt-4" title="حسب الشريحة">
        <ul class="divide-y divide-surface-border">
          <li
            v-for="segment in offer.segments"
            :key="segment.segment_id ?? 'none'"
            class="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2.5 text-sm"
          >
            <span class="min-w-[7rem] flex-1 font-bold text-text-primary">
              {{ segment.segment_name }}
            </span>
            <span class="text-text-secondary">
              باع
              <strong class="text-text-primary">{{ formatCurrency(segment.sales) }}</strong>
            </span>
            <span class="text-text-secondary">
              {{ segment.profit < 0 ? 'خسر' : 'ربح' }}
              <strong :class="profitTone(segment)">
                {{ formatCurrency(Math.abs(segment.profit)) }}
              </strong>
            </span>
          </li>
        </ul>
      </DetailsFold>
    </AppCard>
    <p class="text-xs text-text-secondary">
      المبيعات والتكلفة للأصناف التي أخذت العرض، وتكلفة الهدية محسوبة معها.
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import AppCard from '@/components/ui/AppCard.vue'
import DetailsFold from '@/modules/loyalty/components/DetailsFold.vue'
import { useKitchenReport as useReport } from '@/modules/kitchen/composables/useKitchenReport'
import { TONES, numberText } from '@/modules/loyalty/format'
import service from '@/modules/loyalty/services/loyalty.service'
import { formatCurrency } from '@/utils/formatters'

const STATUS = { scheduled: 'لم يبدأ', active: 'سارٍ', ended: 'منتهٍ', stopped: 'موقوف' }
const FIGURES = [
  { key: 'sales', label: 'مبيعاته بعد الخصم' },
  { key: 'cost', label: 'تكلفة البضاعة' },
  { key: 'discount', label: 'ما وفّره العملاء' },
]

const props = defineProps({ filters: { type: Object, required: true } })

const { report, loading } = useReport(
  () => props.filters,
  (filters) => service.report('offers', filters),
)
const offers = computed(() => report.value?.data || [])

const profitTone = (row) => (row.profit < 0 ? TONES.loss : TONES.saving)
</script>
