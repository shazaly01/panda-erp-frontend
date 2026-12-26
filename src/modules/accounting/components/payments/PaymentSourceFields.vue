<!-- src/modules/accounting/components/payments/PaymentSourceFields.vue -->
<!-- من أين دُفع المال: خزينة أو بنك -->
<template>
  <div class="space-y-3">
    <p
      v-if="sources.length === 0"
      class="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm font-semibold text-text-primary"
    >
      لا تملك صلاحية عرض الخزائن أو الحسابات البنكية. اطلبها من مدير النظام لتتمكن من تسجيل المبلغ.
    </p>

    <template v-else>
      <AppSegmented :model-value="source" :options="sources" @update:model-value="choose" />

      <div v-if="source === 'box'">
        <AppDropdown
          :id="`${idPrefix}-box`"
          label="الخزينة"
          :model-value="modelValue.box_id"
          :options="boxes"
          :loading="boxStore.loading"
          :show-clear="false"
          placeholder="اختر الخزينة"
          @update:model-value="update({ box_id: $event })"
        />
        <AppFieldError :message="errors.box_id" />
      </div>

      <template v-else>
        <div>
          <AppDropdown
            :id="`${idPrefix}-bank`"
            label="الحساب البنكي"
            :model-value="modelValue.bank_account_id"
            :options="banks"
            option-label="label"
            :loading="bankStore.loading"
            :show-clear="false"
            placeholder="اختر الحساب البنكي"
            @update:model-value="update({ bank_account_id: $event })"
          />
          <AppFieldError :message="errors.bank_account_id || errors.box_id" />
        </div>
        <AppInput
          :id="`${idPrefix}-bank-ref`"
          label="رقم الإشعار أو الشيك (اختياري)"
          :model-value="modelValue.bank_ref_number"
          dir="ltr"
          @update:model-value="update({ bank_ref_number: $event })"
        />
      </template>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { useBoxStore } from '@/modules/accounting/stores/boxStore'
import { useBankAccountStore } from '@/modules/accounting/stores/bankAccountStore'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'

const props = defineProps({
  // { box_id, bank_account_id, bank_ref_number }
  modelValue: { type: Object, required: true },
  errors: { type: Object, default: () => ({}) },
  idPrefix: { type: String, default: 'payment' },
})

const emit = defineEmits(['update:modelValue'])

const authStore = useAuthStore()
const boxStore = useBoxStore()
const bankStore = useBankAccountStore()

const sources = computed(() =>
  [
    { value: 'box', label: 'الخزينة', permission: 'box.view' },
    { value: 'bank', label: 'البنك', permission: 'bank_account.view' },
  ].filter((option) => authStore.can(option.permission)),
)

const source = ref(sources.value[0]?.value || null)

const boxes = computed(() => boxStore.boxes.filter((box) => box.is_active))
const banks = computed(() =>
  bankStore.bankAccounts
    .filter((bank) => bank.is_active)
    .map((bank) => ({
      id: bank.id,
      label: [bank.bank_name, bank.account_name || bank.account_number].filter(Boolean).join(' — '),
    })),
)

const update = (changes) => emit('update:modelValue', { ...props.modelValue, ...changes })

// الخيار الوحيد يُختار تلقائياً
const onlyId = (list) => (list.length === 1 ? list[0].id : null)

const choose = (key) => {
  source.value = key
  update(
    key === 'box'
      ? { box_id: onlyId(boxes.value), bank_account_id: null, bank_ref_number: '' }
      : { box_id: null, bank_account_id: onlyId(banks.value) },
  )
}

const load = async (key, request) => {
  await request
  if (source.value === key) choose(key)
}

onMounted(() => {
  if (authStore.can('box.view')) load('box', boxStore.fetchBoxes({ per_page: 100 }))
  if (authStore.can('bank_account.view')) {
    load('bank', bankStore.fetchBankAccounts({ per_page: 100 }))
  }
})
</script>
