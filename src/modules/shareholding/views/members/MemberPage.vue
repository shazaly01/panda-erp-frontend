<!-- src/modules/shareholding/views/members/MemberPage.vue -->
<!-- كل ما يخص المساهم في صفحة واحدة -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <RouterLink
        :to="{ name: 'ShareholdingMembers' }"
        class="text-sm font-bold text-primary hover:underline"
      >
        → كل المساهمين
      </RouterLink>

      <p v-if="!member" class="py-16 text-center text-text-muted">
        {{ loadError || 'جارٍ التحميل...' }}
      </p>

      <template v-else>
        <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 class="flex flex-wrap items-center gap-3 text-2xl font-bold text-text-primary">
              {{ member.name }}
              <AppBadge size="md" :variant="MEMBER_STATUS_VARIANTS[member.status]">
                {{ member.status_label }}
              </AppBadge>
            </h1>
            <p class="mt-1 text-sm text-text-muted">
              رقم العضوية {{ member.member_number }}
              <template v-if="member.phone">
                · <span dir="ltr">{{ member.phone }}</span>
              </template>
              <template v-if="member.joined_at">
                · عضو منذ {{ formatDate(member.joined_at) }}
              </template>
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <AppButton v-if="canCollect" @click="payer = openSubscriptions[0]"
              >قبض المتبقي</AppButton
            >
            <AppButton
              v-if="canBuy"
              :variant="canCollect ? 'outline' : 'primary'"
              @click="isBuying = true"
            >
              شراء أسهم
            </AppButton>
            <AppButton v-if="canRequest" variant="outline" @click="isRequesting = true">
              تنازل أو خروج
            </AppButton>
            <AppButton v-if="can('members.update')" variant="outline" @click="isEditing = true">
              تعديل
            </AppButton>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <FigureCard
            label="الأسهم المكتملة"
            :value="String(summary.shares)"
            :hint="`${summary.ownership_percent}% من كل الأسهم`"
          />
          <FigureCard label="دفع في الأسهم" :value="formatCurrency(summary.paid_capital)" />
          <FigureCard
            label="المتبقي عليه"
            :value="formatCurrency(summary.remaining_due)"
            :tone="summary.remaining_due > 0 ? 'danger' : ''"
          />
          <FigureCard
            label="أرباح لم يستلمها"
            :value="formatCurrency(summary.dividends_due)"
            :tone="summary.dividends_due > 0 ? 'success' : ''"
          >
            <button
              v-if="summary.dividends_due > 0 && can('distributions.pay')"
              type="button"
              class="text-sm font-bold text-primary hover:underline"
              @click="isPayingDividends = true"
            >
              صرف
            </button>
          </FigureCard>
          <FigureCard
            v-if="summary.redemption_due > 0"
            label="مستحق له بعد الخروج"
            :value="formatCurrency(summary.redemption_due)"
            tone="warning"
          />
          <FigureCard
            v-if="summary.debts > 0"
            label="ديون عليه كعميل أو موظف"
            :value="formatCurrency(summary.debts)"
            tone="danger"
          />
        </div>

        <AppCard>
          <AppSegmented v-model="tab" :options="tabs" class="mb-4" />

          <MemberSubscriptions
            v-if="tab === 'subscriptions'"
            :subscriptions="member.subscriptions"
            @pay="payer = $event"
            @changed="load"
          />

          <AppTable
            v-else-if="tab === 'movements'"
            :headers="MOVEMENT_HEADERS"
            :items="member.movements"
            :row-clickable="false"
          >
            <template #cell-date="{ item }">{{ formatDate(item.effective_date) }}</template>
            <template #cell-shares="{ item }">
              <span class="font-bold" :class="item.shares > 0 ? 'text-success' : 'text-danger'">
                <span dir="ltr">{{ item.shares > 0 ? `+${item.shares}` : item.shares }}</span>
              </span>
            </template>
            <template #cell-unit_value="{ item }">{{ formatCurrency(item.unit_value) }}</template>
            <template #cell-counts_from="{ item }">{{ formatDate(item.counts_from) }}</template>
          </AppTable>

          <AppTable
            v-else-if="tab === 'certificates'"
            :headers="CERTIFICATE_HEADERS"
            :items="member.certificates"
            :row-clickable="false"
          >
            <template #cell-serials="{ item }">
              <span dir="ltr">{{ item.serial_from }} – {{ item.serial_to }}</span>
            </template>
            <template #cell-issued_at="{ item }">{{ formatDate(item.issued_at) }}</template>
            <template #cell-status="{ item }">
              <AppBadge :variant="item.status === 'active' ? 'success' : 'neutral'">
                {{ item.status_label }}
              </AppBadge>
            </template>
            <template #cell-actions="{ item }">
              <AppButton
                v-if="item.status === 'active'"
                size="sm"
                variant="outline"
                @click="printCertificate(item.id)"
              >
                اطبع الشهادة
              </AppButton>
            </template>
          </AppTable>

          <AppTable
            v-else
            :headers="REQUEST_HEADERS"
            :items="member.requests"
            @row-click="openRequestId = $event.id"
          >
            <template #cell-request_date="{ item }">{{ formatDate(item.request_date) }}</template>
            <template #cell-status="{ item }">
              <AppBadge :variant="REQUEST_STATUS_VARIANTS[item.status]">
                {{ item.status_label }}
              </AppBadge>
            </template>
          </AppTable>
        </AppCard>
      </template>
    </div>
    <template v-if="member">
      <BuySharesDialog v-if="isBuying" :member="member" @close="isBuying = false" @saved="load" />
      <PaySharesDialog
        v-if="payer"
        :subscription="payer"
        :member-name="member.name"
        @close="payer = null"
        @saved="load"
      />
      <MemberFormDialog
        v-if="isEditing"
        :member="member"
        @close="isEditing = false"
        @saved="load"
      />
      <RequestFormDialog
        v-if="isRequesting"
        :member="member"
        @close="isRequesting = false"
        @saved="load"
      />
      <RequestDialog
        v-if="openRequestId"
        :request-id="openRequestId"
        @close="openRequestId = null"
        @changed="load"
      />
      <PaymentDialog
        v-if="isPayingDividends"
        title="صرف أرباح"
        :party="member.name"
        :due="summary.dividends_due"
        direction="payment"
        :submit="payDividends"
        @close="isPayingDividends = false"
        @saved="load"
      />
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import FigureCard from '@/components/ui/FigureCard.vue'
import PaymentDialog from '@/modules/accounting/components/payments/PaymentDialog.vue'
import MemberSubscriptions from './components/MemberSubscriptions.vue'
import MemberFormDialog from './components/MemberFormDialog.vue'
import BuySharesDialog from './components/BuySharesDialog.vue'
import PaySharesDialog from './components/PaySharesDialog.vue'
import RequestFormDialog from '../requests/components/RequestFormDialog.vue'
import RequestDialog from '../requests/components/RequestDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { MEMBER_STATUS_VARIANTS, REQUEST_STATUS_VARIANTS } from '@/modules/shareholding/shares'
import { formatCurrency, formatDate } from '@/utils/formatters'
import service from '@/modules/shareholding/services/shareholding.service'

const MOVEMENT_HEADERS = [
  { key: 'date', label: 'التاريخ' },
  { key: 'type_label', label: 'الحركة' },
  { key: 'shares', label: 'الأسهم' },
  { key: 'unit_value', label: 'قيمة السهم' },
  { key: 'counts_from', label: 'يُحسب في الأرباح من' },
]
const CERTIFICATE_HEADERS = [
  { key: 'number', label: 'رقم الشهادة' },
  { key: 'shares_count', label: 'الأسهم' },
  { key: 'serials', label: 'أرقام الأسهم' },
  { key: 'issued_at', label: 'التاريخ' },
  { key: 'status', label: 'الحالة' },
  { key: 'actions', label: '' },
]
const REQUEST_HEADERS = [
  { key: 'type_label', label: 'الطلب' },
  { key: 'number', label: 'الرقم' },
  { key: 'request_date', label: 'التاريخ' },
  { key: 'status', label: 'الحالة' },
]

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const can = (action) => authStore.can(`shareholding.${action}`)

const member = ref(null)
const summary = ref(null)
const loadError = ref('')

const tab = ref('subscriptions')
const isBuying = ref(false)
const isEditing = ref(false)
const isRequesting = ref(false)
const isPayingDividends = ref(false)
const payer = ref(null)
const openRequestId = ref(null)

const load = async () => {
  const id = route.params.id
  try {
    const { data } = await service.member(id)
    if (id !== route.params.id) return
    summary.value = data.summary
    member.value = data.data
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل بيانات المساهم.')
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (!id) return
    member.value = null
    loadError.value = ''
    load()
  },
  { immediate: true },
)

const openSubscriptions = computed(() =>
  member.value.subscriptions.filter((item) => item.status === 'open').reverse(),
)
const isMember = computed(() => ['pending', 'active'].includes(member.value.status))
const canCollect = computed(
  () => openSubscriptions.value.length > 0 && can('subscriptions.pay') && isMember.value,
)
const canBuy = computed(() => isMember.value && can('subscriptions.create'))
const canRequest = computed(() => isMember.value && can('requests.create'))

const tabs = computed(() =>
  [
    { value: 'subscriptions', label: 'شراء الأسهم' },
    { value: 'movements', label: 'حركة الأسهم' },
    { value: 'certificates', label: 'الشهادات' },
    { value: 'requests', label: 'الطلبات' },
  ].filter((option) => option.value !== 'requests' || can('requests.view')),
)

const payDividends = (payload) =>
  service.payDividends({ ...payload, member_ids: [member.value.id] })

const printCertificate = (id) => {
  window.open(router.resolve({ name: 'ShareCertificatePrint', params: { id } }).href, '_blank')
}
</script>
