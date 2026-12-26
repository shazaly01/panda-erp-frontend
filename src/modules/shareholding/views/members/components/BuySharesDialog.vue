<!-- src/modules/shareholding/views/members/components/BuySharesDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    title="شراء أسهم"
    size="md"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <PaymentDone
      v-if="done"
      :message="done.message"
      :voucher-id="done.voucherId"
      direction="receipt"
      @close="$emit('close')"
    />

    <form v-else id="buy-shares-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <p class="rounded-lg bg-surface-ground px-4 py-3 text-sm font-bold text-text-primary">
        {{ member.name }}
      </p>

      <div>
        <AppInput
          id="shares-count"
          v-model="sharesCount"
          type="number"
          min="1"
          step="1"
          label="كم سهماً يريد؟"
          input-class="text-lg"
        />
        <AppFieldError :message="errors.shares_count" />
      </div>

      <dl
        v-if="quote"
        class="space-y-2 rounded-lg border border-surface-border px-4 py-3 text-sm"
        :class="{ 'opacity-60': quoting }"
      >
        <div class="flex justify-between text-text-secondary">
          <dt>{{ sharesText(quote.shares_count) }} × {{ formatCurrency(quote.share_value) }}</dt>
          <dd class="font-bold">{{ formatCurrency(quote.shares_total) }}</dd>
        </div>
        <div v-if="quote.entry_fee > 0" class="flex justify-between text-text-secondary">
          <dt>رسوم الدخول (مرة واحدة)</dt>
          <dd class="font-bold">{{ formatCurrency(quote.entry_fee) }}</dd>
        </div>
        <div
          class="flex justify-between border-t border-surface-border pt-2 text-base font-bold text-text-primary"
        >
          <dt>المطلوب</dt>
          <dd>{{ formatCurrency(quote.due) }}</dd>
        </div>
      </dl>

      <template v-if="quote && canPay">
        <div>
          <AppCurrencyInput id="shares-paid" v-model="amount" label="كم دفع الآن؟" />
          <AppFieldError :message="errors.amount" />
          <p v-if="!errors.amount" class="mt-2 text-sm font-semibold text-text-secondary">
            {{ describeEffect(quote) }}
          </p>
        </div>
        <PaymentSourceFields v-if="paid > 0" v-model="source" :errors="errors" />
      </template>

      <div>
        <AppInput id="shares-date" v-model="date" type="date" label="التاريخ" />
        <AppFieldError :message="errors.date" />
      </div>

      <AppFieldError :message="generalError" />
    </form>

    <template v-if="!done" #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="buy-shares-form" :disabled="saving || !canSave">
        {{ saving ? 'جارٍ الحفظ...' : canPay && paid > 0 ? 'حفظ وقبض' : 'حفظ دون قبض' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import PaymentSourceFields from '@/modules/accounting/components/payments/PaymentSourceFields.vue'
import PaymentDone from '@/modules/accounting/components/payments/PaymentDone.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { useShareQuote } from '@/modules/shareholding/composables/useShareQuote'
import { describeEffect, sharesText } from '@/modules/shareholding/shares'
import { formatCurrency } from '@/utils/formatters'
import { todayString } from '@/utils/dates'
import service from '@/modules/shareholding/services/shareholding.service'

const props = defineProps({
  member: { type: Object, required: true },
})

const emit = defineEmits(['close', 'saved'])

const authStore = useAuthStore()
const canPay = authStore.can('shareholding.subscriptions.pay')

const sharesCount = ref('')
const date = ref(todayString())
const source = ref({ box_id: null, bank_account_id: null, bank_ref_number: '' })
const typedAmount = ref(null)
const saving = ref(false)
const done = ref(null)

const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'shares_count',
  'date',
  'amount',
  'box_id',
  'bank_account_id',
])

const count = computed(() => {
  const value = Number(sharesCount.value)
  return Number.isInteger(value) && value > 0 ? value : 0
})

const { quote, quoting } = useShareQuote(
  () =>
    count.value && date.value
      ? {
          member_id: props.member.id,
          date: date.value,
          shares_count: count.value,
          ...(typedAmount.value !== null ? { amount: typedAmount.value } : {}),
        }
      : null,
  (error) => (error ? showErrors(error) : clearErrors()),
)

// المبلغ يتبع المطلوب حتى يكتب المستخدم غيره
const amount = computed({
  get: () => typedAmount.value ?? quote.value?.due ?? null,
  set: (value) => (typedAmount.value = Number(value) || 0),
})
const paid = computed(() => Number(amount.value) || 0)

const hasSource = computed(() => source.value.box_id || source.value.bank_account_id)
const canSave = computed(
  () =>
    quote.value &&
    !quoting.value &&
    !errors.value.amount &&
    (!canPay || paid.value === 0 || hasSource.value),
)

const save = async () => {
  if (saving.value || !canSave.value) return

  clearErrors()
  saving.value = true
  try {
    const { data } = await service.createSubscription({
      member_id: props.member.id,
      date: date.value,
      shares_count: count.value,
      ...(canPay && paid.value > 0 ? { payment: { ...source.value, amount: paid.value } } : {}),
    })
    done.value = {
      message: data.message,
      voucherId: data.data.payments?.[0]?.voucher_id,
    }
    emit('saved')
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
