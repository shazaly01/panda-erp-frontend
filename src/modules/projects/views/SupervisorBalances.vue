<!-- src/modules/projects/views/SupervisorBalances.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">مستحقات المشرفين</h1>
        <p v-if="total > 0" class="mt-1 text-sm text-text-muted">
          جملتها <span class="font-bold text-text-primary">{{ formatCurrency(total) }}</span>
        </p>
      </div>

      <AppCard>
        <AppTable :headers="HEADERS" :items="rows" :is-loading="loading" :row-clickable="false">
          <template #cell-name="{ item }">
            <span class="font-bold text-text-primary">{{ item.name }}</span>
          </template>
          <template #cell-type="{ item }">
            <span class="text-text-secondary">{{ TYPE_LABELS[item.party_type] }}</span>
          </template>
          <template #cell-balance="{ item }">
            <span class="font-bold text-text-primary">{{ formatCurrency(item.balance) }}</span>
          </template>
          <template #cell-actions="{ item }">
            <AppButton
              v-if="item.balance > 0 && authStore.can('projects.settlements.pay')"
              size="sm"
              @click="payee = item"
            >
              صرف
            </AppButton>
          </template>
        </AppTable>
        <p v-if="!loading && rows.length === 0" class="mt-3 text-center text-sm text-text-muted">
          تظهر المستحقات هنا بعد حساب نصيب المشرفين من صفحة المشروع.
        </p>
      </AppCard>
    </div>
    <PaymentDialog
      v-if="payee"
      title="صرف مستحقات مشرف"
      :party="payee.name"
      :due="payee.balance"
      direction="payment"
      :submit="pay"
      @close="payee = null"
      @saved="load"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import PaymentDialog from '@/modules/accounting/components/payments/PaymentDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/projects/services/project.service'

const TYPE_LABELS = { member: 'مساهم', employee: 'موظف', partner: 'شريك' }
const HEADERS = [
  { key: 'name', label: 'المشرف' },
  { key: 'type', label: 'الصفة' },
  { key: 'balance', label: 'المستحق له' },
  { key: 'actions', label: '' },
]

const authStore = useAuthStore()
const toast = useToast()
const rows = ref([])
const total = ref(0)
const loading = ref(true)
const payee = ref(null)

const load = async () => {
  try {
    const { data } = await service.supervisorBalances()
    rows.value = data.data
      .filter((item) => item.balance !== 0)
      .map((item) => ({ ...item, id: `${item.party_type}-${item.party_id}` }))
    total.value = data.total
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل المستحقات.'))
  } finally {
    loading.value = false
  }
}
onMounted(load)

const pay = (payload) =>
  service.paySupervisor({
    ...payload,
    party_type: payee.value.party_type,
    party_id: payee.value.party_id,
  })
</script>
