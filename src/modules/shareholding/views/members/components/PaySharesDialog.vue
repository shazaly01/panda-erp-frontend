<!-- src/modules/shareholding/views/members/components/PaySharesDialog.vue -->
<!-- قبض ما تبقى من ثمن الأسهم -->
<template>
  <PaymentDialog
    title="قبض ثمن أسهم"
    :party="memberName"
    :due="subscription.remaining"
    due-label="المتبقي عليه"
    direction="receipt"
    :submit="submit"
    @close="$emit('close')"
    @saved="$emit('saved')"
  >
    <template #effect="{ amount }">
      <PaymentEffect :subscription-id="subscription.id" :amount="amount" />
    </template>
  </PaymentDialog>
</template>

<script setup>
import PaymentDialog from '@/modules/accounting/components/payments/PaymentDialog.vue'
import PaymentEffect from './PaymentEffect.vue'
import service from '@/modules/shareholding/services/shareholding.service'

const props = defineProps({
  subscription: { type: Object, required: true },
  memberName: { type: String, required: true },
})

defineEmits(['close', 'saved'])

const submit = (payload) => service.paySubscription(props.subscription.id, payload)
</script>
