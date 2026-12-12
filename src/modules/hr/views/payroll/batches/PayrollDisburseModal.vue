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
        class="bg-surface-section rounded-xl shadow-2xl p-6 w-full max-w-md border border-surface-border space-y-4"
        role="dialog"
      >
        <div class="flex justify-between items-center border-b border-surface-border pb-3">
          <div>
            <h3 class="text-base font-bold text-text-primary">تسجيل الصرف المحاسبي للمسير</h3>
            <p class="text-xs text-text-muted mt-0.5 font-mono">
              {{ batch?.number }} — المبلغ: {{ formatCurrency(batch?.disbursed_amount) }}
            </p>
          </div>
          <button
            @click="close"
            :disabled="payrollStore.isDisbursing"
            class="text-text-muted hover:text-rose-500 p-1 rounded-full hover:bg-surface-border transition-colors"
          >
            ✕
          </button>
        </div>

        <div class="space-y-3">
          <AppDropdown
            id="disburse-bank-account"
            label="الحساب البنكي (لموظفي التحويل البنكي)"
            v-model="form.bank_account_id"
            :options="bankAccountOptions"
            option-label="displayLabel"
            option-value="id"
            placeholder="-- اختر الحساب البنكي (اختياري) --"
          />

          <AppDropdown
            id="disburse-cash-box"
            label="الخزينة (لموظفي الكاش)"
            v-model="form.box_id"
            :options="boxOptions"
            option-label="displayLabel"
            option-value="id"
            placeholder="-- اختر الخزينة (اختياري) --"
          />

          <AppInput
            id="disburse-date"
            type="date"
            label="تاريخ الصرف"
            v-model="form.disbursement_date"
          />

          <p class="text-[11px] text-text-muted leading-relaxed bg-surface-ground p-2.5 rounded-lg border border-surface-border">
            عند اختيار البنك والخزينة معاً يُخصم نصيب موظفي البنك من الحساب البنكي ونصيب موظفي الكاش من الخزينة؛ وعند اختيار مصدر واحد يُصرف كامل المسير منه.
          </p>
        </div>

        <div class="pt-3 border-t border-surface-border flex justify-end gap-2.5">
          <AppButton variant="secondary" size="sm" @click="close" :disabled="payrollStore.isDisbursing">
            إلغاء
          </AppButton>
          <AppButton
            size="sm"
            @click="submit"
            :disabled="payrollStore.isDisbursing || (!form.bank_account_id && !form.box_id)"
            class="bg-emerald-600 hover:bg-emerald-700 text-white border-none"
          >
            {{ payrollStore.isDisbursing ? 'جاري الترحيل...' : 'ترحيل قيد الصرف' }}
          </AppButton>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { usePayrollStore } from '@/modules/hr/stores/payrollStore'
import { useBankAccountStore } from '@/modules/accounting/stores/bankAccountStore'
import { useBoxStore } from '@/modules/accounting/stores/boxStore'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  batch: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'disbursed'])

const toast = useToast()
const payrollStore = usePayrollStore()
const bankAccountStore = useBankAccountStore()
const boxStore = useBoxStore()

const form = ref({
  bank_account_id: null,
  box_id: null,
  disbursement_date: new Date().toISOString().split('T')[0],
})

const bankAccountOptions = computed(() =>
  (bankAccountStore.bankAccounts || []).map((b) => ({
    id: b.id,
    displayLabel: `${b.bank_name} — ${b.account_name || b.account_number}`,
  })),
)

const boxOptions = computed(() =>
  (boxStore.boxes || []).map((b) => ({
    id: b.id,
    displayLabel: b.name,
  })),
)

watch(
  () => props.modelValue,
  async (isOpen) => {
    if (isOpen) {
      form.value = {
        bank_account_id: props.batch?.bank_account_id || null,
        box_id: props.batch?.box_id || null,
        disbursement_date: new Date().toISOString().split('T')[0],
      }
      if (bankAccountStore.bankAccounts.length === 0) {
        bankAccountStore.fetchBankAccounts({ per_page: 100 }).catch(() => {})
      }
      if (boxStore.boxes.length === 0) {
        boxStore.fetchBoxes({ per_page: 100 }).catch(() => {})
      }
    }
  },
  { immediate: true },
)

const formatCurrency = (value) =>
  Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const close = () => {
  if (payrollStore.isDisbursing) return
  emit('update:modelValue', false)
}

const submit = async () => {
  if (!props.batch?.id) return
  if (!form.value.bank_account_id && !form.value.box_id) {
    return toast.error('يرجى اختيار الحساب البنكي أو الخزينة أولاً.')
  }

  try {
    const res = await payrollStore.disbursePayrollBatch(props.batch.id, {
      bank_account_id: form.value.bank_account_id ? Number(form.value.bank_account_id) : null,
      box_id: form.value.box_id ? Number(form.value.box_id) : null,
      disbursement_date: form.value.disbursement_date || null,
    })
    toast.success(res?.message || 'تم ترحيل قيد الصرف بنجاح.')
    emit('disbursed')
    close()
  } catch (err) {
    toast.error(err.response?.data?.error || err.response?.data?.message || payrollStore.error)
  }
}
</script>
