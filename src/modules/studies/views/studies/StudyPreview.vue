<!-- src/modules/studies/views/studies/StudyPreview.vue -->
<!-- الدراسة بأرقامها كما يراها مستخدم التطبيق -->
<template>
  <article class="overflow-hidden rounded-2xl border border-surface-border bg-surface-section">
    <img
      v-if="detail.image_url"
      :src="photoUrl(detail.image_url)"
      alt=""
      class="aspect-[16/9] w-full object-cover"
    />
    <div class="space-y-5 p-4">
      <div>
        <h3 class="text-lg font-bold text-text-primary">{{ detail.name }}</h3>
        <p class="mt-1 text-sm text-text-secondary">{{ detail.summary }}</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          v-for="option in detail.sizes"
          :key="option.id"
          type="button"
          class="rounded-full border px-3 py-1.5 text-xs font-bold transition-colors"
          :class="
            option.id === size.id
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-surface-border text-text-secondary hover:border-primary/70'
          "
          :aria-pressed="option.id === size.id"
          @click="$emit('update:sizeId', option.id)"
        >
          {{ option.name }}
        </button>
      </div>

      <div class="rounded-xl bg-surface-ground p-4">
        <p class="text-xs font-semibold text-text-muted">محتاج</p>
        <p class="text-2xl font-bold text-text-primary">{{ formatCurrency(size.capital) }}</p>
        <div class="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p class="text-xs font-semibold text-text-muted">
              {{ size.profit < 0 ? 'الخسارة المتوقعة' : 'الربح المتوقع' }} كل
              {{ detail.cycle_name }}
            </p>
            <p
              class="text-base font-bold"
              :class="size.profit < 0 ? 'text-danger' : 'text-success'"
            >
              {{ formatCurrency(Math.abs(size.profit)) }}
            </p>
            <p class="text-xs text-text-muted">خلال {{ daysText(detail.cycle_days) }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-text-muted">ممكن تخسر</p>
            <p class="text-base font-bold text-danger">{{ formatCurrency(size.max_loss) }}</p>
            <p class="text-xs text-text-muted">في أسوأ احتمال</p>
          </div>
        </div>
        <p v-if="size.payback_days" class="mt-3 text-xs text-text-secondary">
          ترجع تكلفة التأسيس بعد {{ daysText(size.payback_days) }} تقريباً.
        </p>
      </div>

      <section>
        <h4 class="mb-2 text-sm font-bold text-text-primary">الاحتمالات</h4>
        <ul class="space-y-3">
          <li v-for="scenario in size.scenarios" :key="scenario.type">
            <div class="flex justify-between gap-3 text-sm">
              <span class="text-text-secondary">{{ scenario.label }}</span>
              <span
                class="font-bold"
                :class="scenario.profit < 0 ? 'text-danger' : 'text-text-primary'"
              >
                {{ profitText(scenario.profit) }}
              </span>
            </div>
            <div class="mt-1 h-2 rounded-full bg-surface-ground">
              <div
                class="h-2 rounded-full"
                :class="scenario.profit < 0 ? 'bg-danger' : 'bg-success'"
                :style="{ width: barWidth(scenario.profit) }"
              />
            </div>
            <p v-if="scenario.note" class="mt-1 text-xs text-text-muted">{{ scenario.note }}</p>
          </li>
        </ul>
        <p v-if="size.break_even" class="mt-3 text-xs text-text-secondary">{{ breakEvenText }}</p>
      </section>

      <p class="rounded-lg bg-surface-ground px-3 py-2 text-xs text-text-secondary">
        {{ qualityText }}
      </p>

      <DetailsFold
        v-for="section in costSections"
        :key="section.value"
        :title="section.label"
        :hint="formatCurrency(section.total)"
      >
        <ul class="divide-y divide-surface-border">
          <li
            v-for="(line, index) in section.lines"
            :key="index"
            class="flex justify-between gap-3 py-2 text-sm"
          >
            <span>
              <span class="font-bold text-text-primary">{{ line.name }}</span>
              <span class="block text-xs text-text-muted">
                {{ formatNumber(line.quantity) }} {{ line.unit }} ×
                {{ formatCurrency(line.price) }}
              </span>
              <span v-if="line.note" class="block text-xs text-text-muted">{{ line.note }}</span>
              <AppBadge v-if="line.status !== 'confirmed'" :variant="PRICE_VARIANTS[line.status]">
                {{ line.status_label }}
              </AppBadge>
              <AppBadge v-if="line.is_old" variant="warning">سعر قديم</AppBadge>
            </span>
            <span class="whitespace-nowrap font-bold text-text-primary">
              {{ formatCurrency(line.total) }}
            </span>
          </li>
        </ul>
      </DetailsFold>

      <DetailsFold title="الخطة" :hint="`${detail.steps.length} خطوة`">
        <StepsTimeline :steps="detail.steps" />
        <ol class="divide-y divide-surface-border">
          <li v-for="(step, index) in detail.steps" :key="index" class="py-2 text-sm">
            <div class="flex justify-between gap-3">
              <span class="font-bold text-text-primary">{{ index + 1 }}. {{ step.title }}</span>
              <span v-if="size.step_budgets[index]" class="whitespace-nowrap font-bold">
                {{ formatCurrency(size.step_budgets[index]) }}
              </span>
            </div>
            <p v-if="step.details" class="whitespace-pre-line text-xs text-text-secondary">
              {{ step.details }}
            </p>
          </li>
        </ol>
      </DetailsFold>

      <DetailsFold title="المخاطر وكيف تتفاداها" :hint="`${detail.risks.length} مخاطر`">
        <div v-for="(risk, index) in detail.risks" :key="index" class="text-sm">
          <p class="font-bold text-text-primary">{{ risk.title }}</p>
          <p class="whitespace-pre-line text-text-secondary">{{ risk.impact }}</p>
          <p class="whitespace-pre-line text-success">{{ risk.prevention }}</p>
        </div>
      </DetailsFold>

      <DetailsFold v-if="detail.description" title="الشرح">
        <p class="whitespace-pre-line text-sm text-text-secondary">{{ detail.description }}</p>
      </DetailsFold>

      <div class="space-y-1 text-xs text-text-muted">
        <p v-if="detail.reviewed_by">
          راجعها {{ detail.reviewed_by }}
          <template v-if="detail.reviewed_at"> في {{ formatDate(detail.reviewed_at) }}</template>
        </p>
        <p>{{ detail.disclaimer }}</p>
        <p>{{ detail.commission_notice }}</p>
      </div>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import DetailsFold from '@/modules/loyalty/components/DetailsFold.vue'
import StepsTimeline from '@/modules/studies/components/StepsTimeline.vue'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { profitText } from '@/modules/projects/format'
import { PRICE_VARIANTS, daysText, formatNumber, photoUrl } from '@/modules/studies/format'
import { SECTIONS } from '@/modules/studies/studyForm'

const props = defineProps({
  detail: { type: Object, required: true },
  sizeId: { type: Number, default: null },
})

defineEmits(['update:sizeId'])

const size = computed(
  () => props.detail.sizes.find((item) => item.id === props.sizeId) || props.detail.sizes[0],
)

const largest = computed(() =>
  Math.max(...size.value.scenarios.map((scenario) => Math.abs(scenario.profit)), 1),
)
const barWidth = (profit) => `${(Math.abs(profit) / largest.value) * 100}%`

const costSections = computed(() =>
  SECTIONS.map((section) => {
    const lines = size.value.lines.filter((line) => line.section === section.value)
    return { ...section, lines, total: lines.reduce((sum, line) => sum + line.total, 0) }
  }).filter((section) => section.lines.length),
)

const breakEvenText = computed(() => {
  const { sale_price_drop_percent: drop, item, unit, price } = size.value.break_even
  if (drop <= 0) return 'البيع بأسعار اليوم لا يغطي التشغيل.'
  const limit = `تبدأ الخسارة إذا نزل سعر البيع أكثر من ${drop}%`
  return item ? `${limit}، أي أقل من ${formatCurrency(price)} لكل ${unit} ${item}.` : `${limit}.`
})

const qualityText = computed(() => {
  const quality = size.value.price_quality
  const parts = [
    quality.confirmed && `${quality.confirmed} مؤكد`,
    quality.estimated && `${quality.estimated} تقديري`,
    quality.trial && `${quality.trial} تجريبي`,
    quality.old && `${quality.old} قديم`,
  ].filter(Boolean)
  return `الأسعار: ${parts.join('، ')}. أقدمها بتاريخ ${formatDate(quality.oldest_date)}.`
})
</script>
