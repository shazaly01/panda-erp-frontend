<!-- src/modules/shareholding/views/members/components/PaymentEffect.vue -->
<template>
  <p v-if="quote && amount > 0" class="text-sm font-semibold text-text-secondary">
    {{ describeEffect(quote) }}
  </p>
</template>

<script setup>
import { useShareQuote } from '@/modules/shareholding/composables/useShareQuote'
import { describeEffect } from '@/modules/shareholding/shares'

const props = defineProps({
  subscriptionId: { type: Number, required: true },
  amount: { type: Number, required: true },
})

// المبلغ الزائد ترفضه نافذة القبض نفسها تحت حقل المبلغ
const { quote } = useShareQuote(
  () => (props.amount > 0 ? { subscription_id: props.subscriptionId, amount: props.amount } : null),
  (error) => {
    if (error) quote.value = null
  },
)
</script>
