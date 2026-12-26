<!-- src/modules/accounting/components/payments/PaymentDone.vue -->
<!-- تأكيد الحفظ مع طباعة السند -->
<template>
  <div class="flex flex-col items-center gap-4 py-4 text-center">
    <CheckCircleIcon class="h-14 w-14 text-success" />
    <p class="text-base font-bold text-text-primary">{{ message }}</p>
    <div class="flex flex-wrap justify-center gap-3">
      <AppButton v-if="canPrint" @click="print">اطبع السند</AppButton>
      <AppButton variant="secondary" @click="$emit('close')">إغلاق</AppButton>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { CheckCircleIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import { useVoucherPrint } from '@/modules/accounting/composables/useVoucherPrint'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps({
  message: { type: String, required: true },
  voucherId: { type: Number, default: null },
  direction: { type: String, required: true }, // receipt | payment
})

defineEmits(['close'])

const authStore = useAuthStore()
const printVoucher = useVoucherPrint()

const canPrint = computed(() => props.voucherId && authStore.can(`${props.direction}.view`))
const print = () => printVoucher(props.voucherId)
</script>
