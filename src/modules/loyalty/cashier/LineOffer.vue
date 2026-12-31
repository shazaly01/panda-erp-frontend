<!-- src/modules/loyalty/cashier/LineOffer.vue -->
<!-- اسم العرض الذي أخذه السطر. يلمع مرة عند تطبيقه -->
<template>
  <span
    v-if="line.loyalty_offer_id"
    :key="line.loyalty_offer_id"
    class="animate-loyalty-offer inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold"
    :class="TONES.saving"
  >
    <component :is="isGift ? GiftIcon : TagIcon" class="h-3.5 w-3.5 shrink-0" />
    <span class="truncate">{{ isGift ? 'هدية' : 'عرض' }}: {{ line.loyalty_offer_name }}</span>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { GiftIcon, TagIcon } from '@heroicons/vue/24/outline'
import { TONES } from '@/modules/loyalty/format'

const props = defineProps({ line: { type: Object, required: true } })

// السطر المجاني كله هدية
const isGift = computed(() => Number(props.line.total_amount) === 0)
</script>
