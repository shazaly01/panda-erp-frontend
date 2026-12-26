<!-- src/modules/shareholding/views/members/components/MemberSubscriptions.vue -->
<!-- مرات الشراء، وتحت كل مرة ما دُفع فيها -->
<template>
  <div>
    <p v-if="subscriptions.length === 0" class="py-10 text-center text-text-muted">
      لم يشترِ أسهماً بعد.
    </p>

    <ul class="space-y-3">
      <li
        v-for="item in subscriptions"
        :key="item.id"
        class="rounded-xl border border-surface-border bg-surface-section p-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="font-bold text-text-primary">
              {{ sharesText(item.shares_count) }} × {{ formatCurrency(item.share_value) }}
              <AppBadge :variant="STATUS_VARIANTS[item.status]">{{ item.status_label }}</AppBadge>
            </p>
            <p class="mt-1 text-xs text-text-muted">
              {{ item.number }} · {{ formatDate(item.date) }} · اكتمل
              {{ item.shares_completed || 0 }} من {{ item.shares_count }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <span
              v-if="item.remaining > 0 && item.status === 'open'"
              class="text-sm text-text-muted"
            >
              المتبقي
              <span class="font-bold text-danger">{{ formatCurrency(item.remaining) }}</span>
            </span>
            <AppButton
              v-if="item.status === 'open' && can('pay')"
              size="sm"
              @click="$emit('pay', item)"
            >
              قبض
            </AppButton>
            <AppButton size="sm" variant="outline" @click="toggle(item.id)">
              {{ openId === item.id ? 'إخفاء الدفعات' : 'الدفعات' }}
            </AppButton>
            <AppButton v-if="canCancel(item)" size="sm" variant="outline" @click="toCancel = item">
              إلغاء
            </AppButton>
          </div>
        </div>

        <div v-if="openId === item.id" class="mt-3 border-t border-surface-border pt-3">
          <p v-if="loading" class="text-sm text-text-muted">جارٍ التحميل...</p>
          <p
            v-else-if="payments.length === 0 && item.opening_paid === 0"
            class="text-sm text-text-muted"
          >
            لا توجد دفعات.
          </p>
          <p v-if="item.opening_paid > 0" class="text-sm text-text-secondary">
            مدفوع قبل استخدام النظام: {{ formatCurrency(item.opening_paid) }}
          </p>
          <div
            v-for="(payment, index) in payments"
            :key="index"
            class="flex items-center justify-between gap-3 py-1.5 text-sm text-text-secondary"
          >
            <span>
              {{ formatDate(payment.date) }} ·
              {{ payment.description || payment.voucher_number }}</span
            >
            <span class="flex items-center gap-3">
              <span class="font-bold text-text-primary">{{ formatCurrency(payment.amount) }}</span>
              <button
                v-if="authStore.can('receipt.view')"
                type="button"
                class="font-bold text-primary hover:underline"
                @click="printVoucher(payment.voucher_id)"
              >
                اطبع
              </button>
            </span>
          </div>
        </div>
      </li>
    </ul>

    <Teleport to="body">
      <AppConfirmDialog
        :model-value="Boolean(toCancel)"
        title="إلغاء شراء الأسهم"
        :message="`سيُلغى الاشتراك ${toCancel?.number || ''}. لم يُدفع فيه شيء.`"
        @update:model-value="toCancel = null"
        @confirmed="cancel"
      />
    </Teleport>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import { useVoucherPrint } from '@/modules/accounting/composables/useVoucherPrint'
import { errorMessage } from '@/composables/useFormErrors'
import { sharesText } from '@/modules/shareholding/shares'
import { formatCurrency, formatDate } from '@/utils/formatters'
import service from '@/modules/shareholding/services/shareholding.service'

const STATUS_VARIANTS = { open: 'warning', completed: 'success', cancelled: 'neutral' }

const props = defineProps({
  subscriptions: { type: Array, required: true },
})

const emit = defineEmits(['pay', 'changed'])

const authStore = useAuthStore()
const toast = useToast()
const printVoucher = useVoucherPrint()
const can = (action) => authStore.can(`shareholding.subscriptions.${action}`)

const openId = ref(null)
const payments = ref([])
const loading = ref(false)
const toCancel = ref(null)

const canCancel = (item) =>
  item.status === 'open' && item.shares_paid === 0 && item.fee_paid === 0 && can('cancel')

const loadPayments = async (id) => {
  loading.value = true
  try {
    const { data } = await service.subscription(id)
    if (openId.value === id) payments.value = data.data.payments
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل الدفعات.'))
  } finally {
    loading.value = false
  }
}

const toggle = (id) => {
  payments.value = []
  openId.value = openId.value === id ? null : id
  if (openId.value) loadPayments(id)
}

// بعد قبض دفعة تتجدد القائمة المفتوحة
watch(
  () => props.subscriptions,
  () => openId.value && loadPayments(openId.value),
)

const cancel = async () => {
  const { id } = toCancel.value
  toCancel.value = null
  try {
    const { data } = await service.cancelSubscription(id)
    toast.success(data.message)
    emit('changed')
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
