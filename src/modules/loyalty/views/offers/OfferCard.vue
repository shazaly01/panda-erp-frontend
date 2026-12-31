<!-- src/modules/loyalty/views/offers/OfferCard.vue -->
<template>
  <article
    class="flex flex-col rounded-xl border border-surface-border bg-surface-section p-4 transition-colors hover:border-primary/70"
  >
    <RouterLink :to="{ name: 'LoyaltyOfferEdit', params: { id: offer.id } }" class="flex-1">
      <div class="flex items-start justify-between gap-3">
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <component :is="offer.type === 'gift' ? GiftIcon : TagIcon" class="h-6 w-6" />
        </span>
        <AppBadge :variant="OFFER_STATUS_VARIANTS[offer.status]">{{ offer.status_label }}</AppBadge>
      </div>
      <h2 class="mt-3 text-base font-bold text-text-primary">{{ offer.name }}</h2>
      <p class="mt-1 text-sm font-bold" :class="TONES.saving">
        {{
          offer.type === 'gift'
            ? offer.type_label
            : discountText(offer.discount_type, offer.discount_value)
        }}
      </p>

      <dl class="mt-3 space-y-1.5 text-sm">
        <div class="flex gap-2">
          <dt class="w-14 shrink-0 text-text-muted">لمن</dt>
          <dd class="flex flex-wrap gap-x-3 font-bold text-text-primary">
            <template v-if="offer.audience === 'segments'">
              <ColorName
                v-for="segment in offer.segments"
                :key="segment.id"
                :name="segment.name"
                :color="segment.color"
              />
            </template>
            <template v-else>{{ offer.audience_label }}</template>
          </dd>
        </div>
        <div class="flex gap-2">
          <dt class="w-14 shrink-0 text-text-muted">المدة</dt>
          <dd class="font-bold text-text-primary">
            {{ dateText(offer.starts_at) }} —
            {{ offer.ends_at ? dateText(offer.ends_at) : 'مستمر' }}
            <span v-if="daysLeft !== null && daysLeft <= 3" class="block" :class="TONES.notice">
              {{ daysLeft === 0 ? 'آخر يوم اليوم' : `باقي ${daysLeft} يوم` }}
            </span>
          </dd>
        </div>
        <div v-if="offer.code" class="flex gap-2">
          <dt class="w-14 shrink-0 text-text-muted">الكود</dt>
          <dd class="font-bold text-text-primary" dir="ltr">{{ offer.code }}</dd>
        </div>
        <div class="flex gap-2">
          <dt class="w-14 shrink-0 text-text-muted">استُخدم</dt>
          <dd class="font-bold text-text-primary">
            {{ numberText(offer.uses_count) }}
            <template v-if="offer.max_uses">من {{ numberText(offer.max_uses) }}</template>
            فاتورة
          </dd>
        </div>
      </dl>
    </RouterLink>

    <div class="mt-4 flex gap-4 border-t border-surface-border pt-3 text-xs font-bold">
      <button
        v-if="canDuplicate"
        type="button"
        class="text-text-secondary hover:text-primary hover:underline"
        @click="$emit('duplicate', offer)"
      >
        كرّر
      </button>
      <button
        v-if="canStop && ['active', 'scheduled'].includes(offer.status)"
        type="button"
        class="hover:underline"
        :class="TONES.loss"
        @click="$emit('stop', offer)"
      >
        إيقاف
      </button>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { differenceInCalendarDays } from 'date-fns'
import { GiftIcon, TagIcon } from '@heroicons/vue/24/outline'
import AppBadge from '@/components/ui/AppBadge.vue'
import ColorName from '@/modules/loyalty/components/ColorName.vue'
import { OFFER_STATUS_VARIANTS, TONES, dateText, numberText } from '@/modules/loyalty/format'
import { discountText } from '@/modules/loyalty/offerForm'

const props = defineProps({
  offer: { type: Object, required: true },
  canDuplicate: { type: Boolean, default: false },
  canStop: { type: Boolean, default: false },
})
defineEmits(['duplicate', 'stop'])

const daysLeft = computed(() =>
  props.offer.status === 'active' && props.offer.ends_at
    ? differenceInCalendarDays(new Date(props.offer.ends_at), new Date())
    : null,
)
</script>
