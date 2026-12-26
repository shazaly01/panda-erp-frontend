<!-- src/modules/shareholding/views/home/ShareholdingHome.vue -->
<template>
  <div class="mx-auto max-w-7xl space-y-6 pb-12" dir="rtl">
    <h1 class="text-2xl font-bold text-text-primary">المساهمون</h1>

    <p v-if="!summary" class="py-16 text-center text-text-muted">
      {{ loadError || 'جارٍ التحميل...' }}
    </p>

    <template v-else>
      <AppCard>
        <h2 class="mb-3 text-base font-bold text-text-primary">يحتاج انتباهك</h2>
        <p v-if="alerts.length === 0" class="flex items-center gap-2 text-sm text-text-secondary">
          <CheckCircleIcon class="h-5 w-5 text-success" />
          لا يوجد شيء معلّق.
        </p>
        <ul v-else class="divide-y divide-surface-border">
          <li v-for="alert in alerts" :key="alert.text">
            <component
              :is="alert.to ? RouterLink : 'div'"
              :to="alert.to"
              class="flex items-center justify-between gap-3 py-3 text-sm"
              :class="{ 'hover:text-primary': alert.to }"
            >
              <span class="font-bold" :class="alert.urgent ? 'text-danger' : 'text-text-primary'">
                {{ alert.text }}
              </span>
              <span v-if="alert.to" class="shrink-0 font-bold text-primary">
                {{ alert.action }} ←
              </span>
            </component>
          </li>
        </ul>
      </AppCard>

      <div class="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <FigureCard label="المساهمون" :value="String(summary.members.by_status.active || 0)" />
        <FigureCard
          label="الأسهم"
          :value="summary.shares.total.toLocaleString('en-US')"
          :hint="
            summary.shares.current_value
              ? `قيمة السهم ${formatCurrency(summary.shares.current_value)}`
              : ''
          "
        />
        <FigureCard label="رأس المال" :value="formatCurrency(summary.balances.capital)" />
        <FigureCard
          label="الاحتياطي القانوني"
          :value="formatCurrency(summary.balances.legal_reserve)"
        />
        <FigureCard
          label="الاحتياطي العام"
          :value="formatCurrency(summary.balances.general_reserve)"
        />
        <FigureCard
          v-if="summary.last_distribution"
          label="آخر أرباح وُزعت على المساهمين"
          :value="formatCurrency(summary.last_distribution.members_amount)"
        />
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { CheckCircleIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import AppCard from '@/components/ui/AppCard.vue'
import FigureCard from '@/components/ui/FigureCard.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/shareholding/services/shareholding.service'

const authStore = useAuthStore()
const summary = ref(null)
const reconciliation = ref(null)
const loadError = ref('')

onMounted(async () => {
  try {
    const [first, second] = await Promise.all([service.summary(), service.reconciliation()])
    reconciliation.value = second.data.data
    summary.value = first.data.data
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل الأرقام.')
  }
})

// الرابط يظهر لمن يملك صلاحية الشاشة فقط
const link = (permission, name, query) =>
  authStore.can(`shareholding.${permission}.view`) ? { name, query } : null

const alerts = computed(() => {
  const { shares, balances, open_subscriptions, pending_requests } = summary.value
  const list = []

  if (shares.current_value === null) {
    list.push({
      text: 'لم تُسجَّل قيمة السهم بعد، ولا يمكن بيع أسهم قبلها.',
      urgent: true,
      action: 'سجّلها',
      to: link('share_terms', 'ShareholdingSettings'),
    })
  }
  if (!reconciliation.value.is_matched) {
    const names = reconciliation.value.differences.map((item) => item.member_name)
    list.push({
      text: names.length
        ? `سجل الأسهم لا يطابق الحسابات عند: ${names.join('، ')}. راجع المحاسب.`
        : 'في حساب رأس مال المساهمين قيد بلا اسم مساهم. راجع المحاسب.',
      urgent: true,
    })
  }
  if (pending_requests.count > 0) {
    list.push({
      text: pending_requests.overdue
        ? `طلبات بانتظار القرار: ${pending_requests.count}، منها ${pending_requests.overdue} متأخرة`
        : `طلبات بانتظار القرار: ${pending_requests.count}`,
      urgent: pending_requests.overdue > 0,
      action: 'افتحها',
      to: link('requests', 'ShareholdingRequests'),
    })
  }
  if (open_subscriptions.remaining > 0) {
    list.push({
      text: `متبقٍ على المساهمين من ثمن أسهمهم ${formatCurrency(open_subscriptions.remaining)}`,
      action: 'من هم؟',
      to: link('subscriptions', 'ShareholdingMembers', { view: 'owing' }),
    })
  }
  if (balances.dividends_due > 0) {
    list.push({
      text: `أرباح لم يستلمها أصحابها ${formatCurrency(balances.dividends_due)}`,
      action: 'اصرفها',
      to: link('distributions', 'ShareholdingDistribution'),
    })
  }
  if (balances.redemption_due > 0) {
    list.push({
      text: `مستحق لمن خرجوا من العضوية ${formatCurrency(balances.redemption_due)}`,
      action: 'افتح الطلبات',
      to: link('requests', 'ShareholdingRequests', { view: 'all' }),
    })
  }

  return list
})
</script>
