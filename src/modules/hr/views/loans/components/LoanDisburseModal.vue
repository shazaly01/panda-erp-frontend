<!-- src/modules/hr/views/loans/components/LoanDisburseModal.vue -->
<template>
  <Transition
    enter-active-class="transition ease-out duration-200"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition ease-in duration-150"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="modelValue"
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      @click.self="close"
    >
      <div
        class="bg-surface-section rounded-xl shadow-2xl p-6 w-full max-w-md border border-surface-border space-y-4 text-right font-sans"
        dir="rtl"
        role="dialog"
      >
        <div class="flex justify-between items-center border-b border-surface-border pb-3">
          <div>
            <h3 class="text-base font-bold text-text-primary">صرف السلفة للموظف محاسبياً</h3>
            <p class="text-xs text-text-muted mt-0.5">
              {{ loan?.employee_name }} — المبلغ:
              <strong class="font-mono text-primary">{{ formatCurrency(loan?.amount || 0) }}</strong>
            </p>
          </div>
          <button
            type="button"
            @click="close"
            :disabled="isSubmitting"
            class="text-text-muted hover:text-rose-500 p-1 rounded-full hover:bg-surface-border transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <!-- اختيار طريقة الصرف -->
        <div class="grid grid-cols-3 gap-1 p-1 bg-surface-ground rounded-lg border border-surface-border text-xs">
          <button
            type="button"
            @click="mode = 'box'"
            class="py-1.5 px-2 rounded-md font-bold transition-colors cursor-pointer"
            :class="mode === 'box' ? 'bg-primary text-white shadow-2xs' : 'text-text-muted hover:text-text-primary'"
          >
            من خزينة
          </button>
          <button
            type="button"
            @click="mode = 'bank'"
            class="py-1.5 px-2 rounded-md font-bold transition-colors cursor-pointer"
            :class="mode === 'bank' ? 'bg-primary text-white shadow-2xs' : 'text-text-muted hover:text-text-primary'"
          >
            من حساب بنكي
          </button>
          <button
            type="button"
            @click="mode = 'voucher'"
            class="py-1.5 px-2 rounded-md font-bold transition-colors cursor-pointer"
            :class="mode === 'voucher' ? 'bg-primary text-white shadow-2xs' : 'text-text-muted hover:text-text-primary'"
          >
            ربط بسند قائم
          </button>
        </div>

        <div class="space-y-3">
          <template v-if="mode === 'box'">
            <AppDropdown
              id="loan-disburse-box"
              label="الخزينة *"
              v-model="form.box_id"
              :options="boxOptions"
              option-label="displayLabel"
              option-value="id"
              placeholder="-- اختر الخزينة --"
            />
            <AppInput
              id="loan-disburse-date-box"
              type="date"
              label="تاريخ الصرف *"
              v-model="form.payment_date"
              dir="ltr"
            />
          </template>

          <template v-else-if="mode === 'bank'">
            <AppDropdown
              id="loan-disburse-bank"
              label="الحساب البنكي *"
              v-model="form.bank_account_id"
              :options="bankAccountOptions"
              option-label="displayLabel"
              option-value="id"
              placeholder="-- اختر الحساب البنكي --"
            />
            <AppInput
              id="loan-disburse-date-bank"
              type="date"
              label="تاريخ التحويل *"
              v-model="form.payment_date"
              dir="ltr"
            />
          </template>

          <template v-else>
            <AppInput
              id="loan-disburse-voucher-id"
              type="number"
              min="1"
              label="معرّف سند الصرف المرحّل (Voucher ID) *"
              v-model="form.voucher_id"
              placeholder="أدخل رقم معرف سند الصرف المرحّل"
              class="font-mono text-left"
              dir="ltr"
            />
          </template>

          <p
            class="text-[11px] text-text-muted leading-relaxed bg-surface-ground p-2.5 rounded-lg border border-surface-border"
          >
            <template v-if="mode === 'voucher'">
              سيتم ربط السلفة بسند الصرف المرحّل المحدد وتفعيل خصم أقساطها تلقائياً في مسيرات الرواتب.
            </template>
            <template v-else>
              سيتم إنشاء وترحيل سند صرف محاسبي تلقائياً:
              <strong class="text-text-primary">مدين (11403 سلف وعهد الموظفين)</strong> /
              <strong class="text-text-primary">دائن ({{ mode === 'box' ? 'الخزينة' : 'الحساب البنكي' }})</strong>،
              وتفعيل خصم الأقساط تلقائياً في مسيرات الرواتب.
            </template>
          </p>
        </div>

        <div class="pt-3 border-t border-surface-border flex justify-end gap-2.5">
          <AppButton variant="secondary" size="sm" @click="close" :disabled="isSubmitting">
            إلغاء
          </AppButton>
          <AppButton
            size="sm"
            @click="submit"
            :disabled="isSubmitting || !isValid"
            class="bg-emerald-600 hover:bg-emerald-700 text-white border-none"
          >
            {{ isSubmitting ? 'جاري الترحيل...' : 'تأكيد وصرف السلفة' }}
          </AppButton>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useLoanStore } from '@/modules/hr/stores/loanStore'
import { useBoxStore } from '@/modules/accounting/stores/boxStore'
import { useBankAccountStore } from '@/modules/accounting/stores/bankAccountStore'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { formatCurrency } from '@/utils/formatters'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  loan: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'disbursed'])

const toast = useToast()
const loanStore = useLoanStore()
const boxStore = useBoxStore()
const bankAccountStore = useBankAccountStore()

const mode = ref('box')
const isSubmitting = ref(false)
const form = ref({
  box_id: null,
  bank_account_id: null,
  payment_date: new Date().toISOString().split('T')[0],
  voucher_id: '',
})

const boxOptions = computed(() =>
  (boxStore.boxes || []).map((b) => ({
    id: b.id,
    displayLabel: b.name,
  })),
)

const bankAccountOptions = computed(() =>
  (bankAccountStore.bankAccounts || []).map((b) => ({
    id: b.id,
    displayLabel: `${b.bank_name} — ${b.account_name || b.account_number}`,
  })),
)

const isValid = computed(() => {
  if (mode.value === 'box') return Boolean(form.value.box_id)
  if (mode.value === 'bank') return Boolean(form.value.bank_account_id)
  return Boolean(form.value.voucher_id && Number(form.value.voucher_id) > 0)
})

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      mode.value = 'box'
      form.value = {
        box_id: null,
        bank_account_id: null,
        payment_date: new Date().toISOString().split('T')[0],
        voucher_id: '',
      }
      if (boxStore.boxes.length === 0) {
        boxStore.fetchBoxes({ per_page: 100 }).catch(() => {})
      }
      if (bankAccountStore.bankAccounts.length === 0) {
        bankAccountStore.fetchBankAccounts({ per_page: 100 }).catch(() => {})
      }
    }
  },
  { immediate: true },
)

const close = () => {
  if (isSubmitting.value) return
  emit('update:modelValue', false)
}

const submit = async () => {
  if (!props.loan || !isValid.value) return

  const payload =
    mode.value === 'box'
      ? { box_id: Number(form.value.box_id), payment_date: form.value.payment_date }
      : mode.value === 'bank'
        ? { bank_account_id: Number(form.value.bank_account_id), payment_date: form.value.payment_date }
        : { voucher_id: Number(form.value.voucher_id) }

  isSubmitting.value = true
  try {
    await loanStore.markLoanAsPaid(props.loan.id, payload)
    toast.success('تم صرف السلفة للموظف وترحيل السند المحاسبي بنجاح.')
    emit('disbursed')
    emit('update:modelValue', false)
  } catch (err) {
    const validationErrors = err.response?.data?.errors
    const firstValidationMsg = validationErrors ? Object.values(validationErrors).flat()[0] : null
    toast.error(firstValidationMsg || err.response?.data?.message || err.response?.data?.error || 'فشل صرف السلفة.')
  } finally {
    isSubmitting.value = false
  }
}
</script>
