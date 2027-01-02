<!-- src/modules/studies/views/prices/PriceRow.vue -->
<!-- بند واحد: سعره الساري، وتأكيده بنقرة، أو كتابة سعره الجديد في مكانه -->
<template>
  <li class="grid grid-cols-1 gap-3 px-4 py-3 md:grid-cols-[1.3fr_1.2fr_1.5fr] md:items-center">
    <div class="min-w-0">
      <button
        type="button"
        class="text-right text-sm font-bold text-text-primary hover:text-primary hover:underline"
        title="سجل أسعار البند"
        @click="$emit('history')"
      >
        {{ row.item_name }}
      </button>
      <p class="text-xs text-text-muted">
        {{ row.type_label }} لكل {{ row.unit }} · {{ row.region_name }}
      </p>
      <p v-if="row.supplier_name" class="truncate text-xs text-text-muted">
        من {{ row.supplier_name }}
      </p>
    </div>

    <div>
      <p class="text-base font-bold text-text-primary">
        {{ formatCurrency(row.today.price) }}
        <AppBadge :variant="PRICE_VARIANTS[row.today.status]" size="xs">
          {{ row.today.status_label }}
        </AppBadge>
      </p>
      <p class="text-xs" :class="row.today.is_old ? 'font-bold text-warning' : 'text-text-muted'">
        {{ row.today.is_old ? 'قديم: ' : '' }}{{ ageText(row.today.age_days) }}
        <template v-if="isEstimated">
          · آخر سعر مؤكد {{ formatCurrency(row.recorded_price) }}
        </template>
      </p>
    </div>

    <div v-if="canManage">
      <div class="flex items-center gap-2">
        <span
          v-if="row.isJustConfirmed && !draft"
          class="inline-flex h-[42px] flex-1 items-center justify-center gap-1 text-sm font-bold text-success"
        >
          <CheckCircleIcon class="h-5 w-5" /> تأكد اليوم
        </span>
        <button
          v-else
          type="button"
          class="h-[42px] flex-1 rounded-lg border border-surface-border bg-surface-section px-2 text-xs font-bold text-text-secondary transition-colors hover:border-success hover:text-success disabled:opacity-50"
          :disabled="confirming || Boolean(draft)"
          @click="$emit('confirm')"
        >
          {{ confirmLabel }}
        </button>
        <AppCurrencyInput
          :id="`price-${row.id}`"
          data-price-input
          class="flex-1"
          :model-value="draft"
          placeholder="سعر جديد"
          input-class="placeholder:font-sans"
          :aria-label="`سعر جديد: ${row.item_name}`"
          @update:model-value="$emit('write', $event)"
        />
      </div>
      <AppFieldError :message="error" />
    </div>
  </li>
</template>

<script setup>
import { computed } from 'vue'
import { CheckCircleIcon } from '@heroicons/vue/24/outline'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import { formatCurrency } from '@/utils/formatters'
import { PRICE_VARIANTS, ageText } from '@/modules/studies/format'

const props = defineProps({
  row: { type: Object, required: true },
  draft: { type: [String, Number], default: '' },
  error: { type: String, default: '' },
  canManage: { type: Boolean, default: false },
  confirming: { type: Boolean, default: false },
})

defineEmits(['write', 'confirm', 'history'])

const isEstimated = computed(() => props.row.today.price !== props.row.recorded_price)
// المعروض تقدير، فالتأكيد يذكر الرقم الذي سيُسجل
const confirmLabel = computed(() =>
  isEstimated.value ? `لسه ${formatCurrency(props.row.recorded_price)}` : 'السعر زي ما هو',
)
</script>
