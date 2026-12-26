<!-- src/modules/accounting/components/payments/PaymentDialog.vue -->
<!-- نافذة واحدة لكل قبض أو صرف: المبلغ جاهز، ثم الخزينة أو البنك، ثم طباعة السند -->
<template>
  <AppDialog
    :model-value="true"
    :title="title"
    size="md"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <PaymentDone
      v-if="done"
      :message="done.message"
      :voucher-id="done.voucherId"
      :direction="direction"
      @close="$emit('close')"
    />

    <form v-else id="payment-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <div class="flex items-center justify-between gap-3 rounded-lg bg-surface-ground px-4 py-3">
        <span class="text-sm font-bold text-text-primary">{{ party }}</span>
        <span class="text-left">
          <span class="block text-xs text-text-muted">{{ dueLabel }}</span>
          <span class="text-base font-bold text-text-primary">{{ formatCurrency(due) }}</span>
        </span>
      </div>

      <div v-if="!fixedAmount">
        <AppCurrencyInput id="payment-amount" v-model="amount" label="المبلغ" />
        <AppFieldError :message="errors.amount" />
      </div>

      <slot name="effect" :amount="Number(amount) || 0" />

      <PaymentSourceFields v-model="source" :errors="errors" />

      <div>
        <AppInput id="payment-date" v-model="date" type="date" label="التاريخ" />
        <AppFieldError :message="errors.date" />
      </div>

      <AppFieldError :message="generalError" />
    </form>

    <template v-if="!done" #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="payment-form" :disabled="saving || !canSave">
        {{ saving ? 'جارٍ الحفظ...' : direction === 'receipt' ? 'حفظ وقبض' : 'حفظ وصرف' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import PaymentSourceFields from './PaymentSourceFields.vue'
import PaymentDone from './PaymentDone.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { formatCurrency } from '@/utils/formatters'
import { todayString } from '@/utils/dates'

const props = defineProps({
  title: { type: String, required: true },
  party: { type: String, required: true },
  due: { type: Number, required: true },
  dueLabel: { type: String, default: 'المستحق له' },
  direction: { type: String, required: true }, // receipt | payment
  fixedAmount: { type: Boolean, default: false }, // يُدفع المستحق كاملاً دون تعديل
  submit: { type: Function, required: true }, // (payload) => رد الخادم وفيه message وvoucher
})

const emit = defineEmits(['close', 'saved'])

const amount = ref(props.due)
const date = ref(todayString())
const source = ref({ box_id: null, bank_account_id: null, bank_ref_number: '' })
const saving = ref(false)
const done = ref(null)

const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'amount',
  'date',
  'box_id',
  'bank_account_id',
])

const canSave = computed(
  () => Number(amount.value) > 0 && (source.value.box_id || source.value.bank_account_id),
)

const save = async () => {
  if (saving.value || !canSave.value) return
  if (Number(amount.value) > props.due) {
    errors.value = { amount: `المبلغ أكبر من ${props.dueLabel}: ${formatCurrency(props.due)}` }
    return
  }

  clearErrors()
  saving.value = true
  try {
    const { data } = await props.submit({
      ...source.value,
      date: date.value,
      ...(props.fixedAmount ? {} : { amount: Number(amount.value) }),
    })
    done.value = { message: data.message, voucherId: data.voucher?.id }
    emit('saved', data)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
