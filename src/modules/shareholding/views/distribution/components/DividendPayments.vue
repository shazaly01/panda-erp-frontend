<!-- src/modules/shareholding/views/distribution/components/DividendPayments.vue -->
<!-- من لهم أرباح لم يستلموها، والصرف لواحد أو للكل -->
<template>
  <div>
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-text-secondary">
          لم يُصرف بعد
          <span class="font-bold text-text-primary">{{ formatCurrency(total) }}</span> لـ
          {{ rows.length }} من المساهمين
        </p>
        <AppButton
          v-if="canPay"
          :disabled="refreshing"
          @click="payee = { name: 'كل المساهمين', balance: total }"
        >
          صرف للكل
        </AppButton>
      </div>

      <AppInput
        v-if="rows.length > 10"
        id="dividends-search"
        v-model="searchText"
        placeholder="ابحث بالاسم أو رقم العضوية"
      />
      <div class="max-h-96 overflow-y-auto">
        <AppTable :headers="HEADERS" :items="visibleRows" :row-clickable="false">
          <template #cell-name="{ item }">
            <span class="font-bold text-text-primary">{{ item.name }}</span>
            <span class="mr-2 text-xs text-text-muted">{{ item.code }}</span>
          </template>
          <template #cell-balance="{ item }">{{ formatCurrency(item.balance) }}</template>
          <template #cell-actions="{ item }">
            <AppButton
              v-if="canPay"
              size="sm"
              variant="outline"
              :disabled="refreshing"
              @click="payee = item"
              >صرف</AppButton
            >
          </template>
        </AppTable>
      </div>
    </div>
    <PaymentDialog
      v-if="payee"
      title="صرف أرباح"
      :party="payee.name"
      :due="payee.balance"
      :due-label="payee.party_id ? 'المستحق له' : 'المستحق لهم'"
      direction="payment"
      :fixed-amount="!payee.party_id"
      :submit="pay"
      @close="payee = null"
      @saved="$emit('changed')"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTable from '@/components/ui/AppTable.vue'
import PaymentDialog from '@/modules/accounting/components/payments/PaymentDialog.vue'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/shareholding/services/shareholding.service'

const HEADERS = [
  { key: 'name', label: 'المساهم' },
  { key: 'balance', label: 'المستحق له' },
  { key: 'actions', label: '' },
]

const props = defineProps({
  // [{ party_id, code, name, balance }]
  balances: { type: Array, required: true },
  // أثناء تحديث الأرصدة لا يُصرف مبلغ قديم
  refreshing: { type: Boolean, default: false },
})

defineEmits(['changed'])

const authStore = useAuthStore()
const canPay = authStore.can('shareholding.distributions.pay')
const searchText = ref('')
const payee = ref(null)

const rows = computed(() => props.balances.map((item) => ({ ...item, id: item.party_id })))
const total = computed(
  () => Math.round(rows.value.reduce((sum, item) => sum + item.balance, 0) * 100) / 100,
)
const visibleRows = computed(() => {
  const query = searchText.value.trim()
  if (!query) return rows.value
  return rows.value.filter((item) => item.name.includes(query) || item.code.includes(query))
})

// بدون تحديد أعضاء يصرف الخادم لكل من له رصيد بسند واحد
const pay = (payload) =>
  service.payDividends(
    payee.value.party_id ? { ...payload, member_ids: [payee.value.party_id] } : payload,
  )
</script>
