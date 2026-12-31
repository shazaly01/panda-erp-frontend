<!-- src/modules/loyalty/views/offers/OfferSummary.vue -->
<!-- العرض بجملة واحدة، وأثره على الربح قبل الحفظ -->
<template>
  <AppCard>
    <p class="text-xs font-semibold text-text-muted">العرض كما يفهمه العميل</p>
    <p v-if="sentence" class="mt-1 text-base font-bold leading-7 text-text-primary">
      {{ sentence }}.
    </p>
    <p v-else class="mt-1 text-sm text-text-secondary">
      {{
        form.type === 'price'
          ? 'اكتب قيمة الخصم واختر الأصناف.'
          : 'اختر ما يشتريه العميل ثم الهدية.'
      }}
    </p>

    <template v-if="canPreview && sentence">
      <div class="mt-5 border-t border-surface-border pt-4" :class="{ 'opacity-60': loading }">
        <h2 class="text-sm font-bold text-text-primary">أثره على ربحك</h2>
        <p v-if="failed" class="mt-2 text-sm text-text-secondary">
          تعذر حساب الربح.
          <button type="button" class="font-bold text-primary hover:underline" @click="load">
            إعادة المحاولة
          </button>
        </p>
        <p v-else-if="!preview" class="mt-2 text-sm text-text-muted">جارٍ الحساب...</p>

        <template v-else-if="form.type === 'gift'">
          <dl class="mt-3 space-y-2 text-sm">
            <div class="flex items-baseline justify-between">
              <dt class="text-text-secondary">يدفع العميل</dt>
              <dd class="text-base font-bold text-text-primary">
                {{ formatCurrency(preview.summary.customer_pays) }}
              </dd>
            </div>
            <div class="flex items-baseline justify-between">
              <dt class="text-text-secondary">تكلفتك مع الهدية</dt>
              <dd class="text-base font-bold text-text-primary">
                {{ formatCurrency(preview.summary.cost) }}
              </dd>
            </div>
            <div class="flex items-baseline justify-between border-t border-surface-border pt-2">
              <dt class="font-bold text-text-primary">
                {{ preview.summary.below_cost ? 'خسارتك' : 'ربحك' }}
              </dt>
              <dd
                class="text-xl font-bold"
                :class="preview.summary.below_cost ? TONES.loss : TONES.saving"
              >
                {{ formatCurrency(Math.abs(preview.summary.margin)) }}
              </dd>
            </div>
          </dl>
          <p class="mt-2 text-xs text-text-secondary">
            كأنك أعطيت خصم {{ numberText(preview.summary.discount_percent) }}%.
            <template v-if="preview.rows.some((row) => row.is_cheapest_of_many)">
              حُسب بأرخص صنف يمكن للعميل اختياره.
            </template>
          </p>
        </template>

        <template v-else>
          <ul class="mt-3 divide-y divide-surface-border">
            <li
              v-for="row in shownRows"
              :key="`${row.product_id}-${row.unit_name}`"
              class="py-2 text-sm"
            >
              <p class="font-bold text-text-primary">
                {{ row.product_name }}
                <span class="font-normal text-text-secondary">{{ row.unit_name }}</span>
              </p>
              <p class="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-3">
                <span>
                  <s class="inline-block text-text-muted">{{ numberText(row.price) }}</s>
                  <strong class="inline-block mr-1.5 text-base text-text-primary">
                    {{ formatCurrency(row.price_after) }}
                  </strong>
                </span>
                <span class="font-bold" :class="row.below_cost ? TONES.loss : TONES.saving">
                  {{ row.below_cost ? 'خسارة' : 'ربح' }}
                  {{ formatCurrency(Math.abs(row.margin)) }}
                </span>
              </p>
            </li>
          </ul>
          <button
            v-if="preview.rows.length > FIRST_ROWS"
            type="button"
            class="mt-1 text-xs font-bold text-primary hover:underline"
            @click="showAll = !showAll"
          >
            {{ showAll ? 'عرض أقل' : `عرض ${preview.rows.length} صنف` }}
          </button>
          <p v-if="preview.rows.length === 0" class="mt-2 text-sm" :class="TONES.notice">
            لا يوجد سعر بيع مسجل لهذه الأصناف.
          </p>
        </template>

        <ul v-if="warnings.length > 0" class="mt-3 space-y-1.5" role="status">
          <li
            v-for="warning in warnings"
            :key="warning.text"
            class="rounded-lg border px-3 py-2 text-sm font-bold"
            :class="
              warning.isLoss
                ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300'
                : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300'
            "
          >
            {{ warning.text }}
          </li>
        </ul>
      </div>
    </template>
    <slot />
  </AppCard>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import AppCard from '@/components/ui/AppCard.vue'
import { TONES, numberText } from '@/modules/loyalty/format'
import { hasOfferContent, offerPayload, offerSentence } from '@/modules/loyalty/offerForm'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/loyalty/services/loyalty.service'

const FIRST_ROWS = 4

const props = defineProps({
  form: { type: Object, required: true },
  segments: { type: Array, default: () => [] },
  canPreview: { type: Boolean, default: false },
})

const preview = ref(null)
const loading = ref(false)
const failed = ref(false)
const showAll = ref(false)

const sentence = computed(() => offerSentence(props.form, props.segments))
const shownRows = computed(() =>
  showAll.value ? preview.value.rows : preview.value.rows.slice(0, FIRST_ROWS),
)

// الربح لا يتأثر بالاسم والجمهور والمدة، فلا يُعاد حسابه عند تغييرها
const content = computed(() => {
  if (!hasOfferContent(props.form)) return ''
  const { type, discount_type, discount_value, targets, buy_items, gift } = offerPayload(props.form)
  return JSON.stringify({ type, discount_type, discount_value, targets, buy_items, gift })
})

let latest = 0
const load = async () => {
  const current = ++latest
  loading.value = true
  failed.value = false
  try {
    const { data } = await service.previewOffer({
      ...JSON.parse(content.value),
      name: 'معاينة',
      audience: 'everyone',
      starts_at: '2000-01-01',
    })
    if (current === latest) preview.value = data.data
  } catch (error) {
    if (current !== latest) return
    console.error('تعذر حساب أثر العرض:', error)
    failed.value = true
  } finally {
    if (current === latest) loading.value = false
  }
}

let timer = null
watch(
  content,
  (value, old) => {
    clearTimeout(timer)
    latest++
    // شكل الرد يختلف بين الهدية والسعر
    if (!value || !old || JSON.parse(value).type !== JSON.parse(old).type) preview.value = null
    if (value && props.canPreview) timer = setTimeout(load, 500)
  },
  { immediate: true },
)
onBeforeUnmount(() => clearTimeout(timer))

const warnings = computed(() => {
  const summary = preview.value?.summary
  if (!summary) return []
  if (props.form.type === 'gift') {
    return summary.below_cost
      ? [{ isLoss: true, text: 'تبيع بخسارة في كل مرة يُستخدم العرض.' }]
      : []
  }
  return [
    summary.below_cost && {
      isLoss: true,
      text: `${summary.below_cost} من ${summary.products} يُباع بأقل من تكلفته.`,
    },
    summary.below_min_price && {
      text: `${summary.below_min_price} من ${summary.products} ينزل عن أقل سعر حددته للصنف.`,
    },
    summary.no_effect && {
      text: `${summary.no_effect} من ${summary.products} لا يتغير سعره بهذا العرض.`,
    },
  ].filter(Boolean)
})
</script>
