<!-- src/modules/shareholding/views/distribution/DistributionPage.vue -->
<!-- توزيع أرباح السنة في أربع خطوات، ولا يُسجَّل توزيع في الحسابات قبل اعتماده -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-5xl space-y-5 pb-12">
      <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 class="text-2xl font-bold text-text-primary">توزيع الأرباح</h1>
        <div class="w-full md:w-64">
          <AppDropdown
            id="distribution-year"
            v-model="yearId"
            :options="years"
            :filter="false"
            :show-clear="false"
            placeholder="السنة المالية"
          />
        </div>
      </div>

      <p v-if="!isReady" class="py-16 text-center text-text-muted">
        {{ loadError || 'جارٍ التحميل...' }}
      </p>

      <template v-else>
        <p
          v-if="yearIsRunning"
          class="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm font-bold text-text-primary"
        >
          هذه السنة لم تنتهِ بعد، وأرباحها ستتغير. الأفضل أن تنتظر نهايتها.
        </p>

        <!-- 1 -->
        <StepCard
          v-if="showsProjects"
          :number="1"
          title="نصيب مشرفي المشاريع"
          :state="projectsState"
          :note="projectsState === 'done' ? 'لا شيء معلّق' : ''"
        >
          <template v-if="pendingProjects.length > 0">
            <p class="text-sm text-text-secondary">
              يُخصم نصيب المشرفين من ربح مشاريعهم أولاً، فالباقي هو ربح المنشأة.
            </p>
            <ul class="divide-y divide-surface-border rounded-lg border border-surface-border px-4">
              <li
                v-for="project in pendingProjects"
                :key="project.id"
                class="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <span class="text-sm">
                  <span class="block font-bold text-text-primary">{{ project.name }}</span>
                  <span class="text-text-muted">
                    {{
                      project.settlement
                        ? project.pending_reason
                        : `${project.profit < 0 ? '' : 'ربح '}${profitText(project.profit)}`
                    }}
                  </span>
                </span>
                <AppButton
                  v-if="!project.settlement && authStore.can('projects.settlements.create')"
                  size="sm"
                  @click="settling = project"
                >
                  حساب
                </AppButton>
                <RouterLink
                  v-else
                  :to="{ name: 'ProjectPage', params: { id: project.id }, query: { year: yearId } }"
                  class="text-sm font-bold text-primary hover:underline"
                >
                  افتح المشروع ←
                </RouterLink>
              </li>
            </ul>
          </template>
        </StepCard>

        <!-- 2 -->
        <StepCard
          :number="showsProjects ? 2 : 1"
          title="حساب الأرباح"
          :state="calculationState"
          :note="calculationState === 'waiting' ? 'بعد نصيب المشرفين' : ''"
        >
          <template v-if="distribution">
            <CalculationLines :rows="distributionRows(distribution)" />
            <button
              v-if="distribution.members.length > 0"
              type="button"
              class="text-sm font-bold text-primary hover:underline"
              @click="showsMembers = !showsMembers"
            >
              {{ showsMembers ? 'إخفاء' : 'عرض' }} نصيب كل مساهم ({{ distribution.members.length }})
            </button>
            <div v-if="showsMembers" class="max-h-96 overflow-y-auto">
              <AppTable
                :headers="MEMBER_HEADERS"
                :items="distribution.members.map((item) => ({ ...item, id: item.member_id }))"
                :row-clickable="false"
              >
                <template #cell-name="{ item }">
                  <span class="font-bold text-text-primary">{{ item.member_name }}</span>
                </template>
                <template #cell-amount="{ item }">
                  <span class="font-bold text-text-primary">{{ formatCurrency(item.amount) }}</span>
                </template>
              </AppTable>
              <p class="mt-2 text-xs text-text-muted">
                السهم الذي اكتمل أثناء السنة يأخذ عن شهوره فقط. 12 شهراً لكل سهم من أول السنة.
              </p>
            </div>
          </template>
          <p v-else class="text-sm text-text-secondary">
            يحسب النظام الفائض ونصيب كل مساهم لتراجعه. لا يُسجَّل شيء في الحسابات الآن.
          </p>

          <template v-if="calculationState === 'current' || isDraft">
            <div v-if="isFirstDistribution && asksForDeficit" class="sm:w-1/2">
              <AppCurrencyInput
                id="opening-deficit"
                v-model="openingDeficit"
                label="خسارة سابقة قبل استخدام النظام"
              />
            </div>
            <div v-if="calculationError" class="text-sm font-bold text-danger" role="alert">
              {{ calculationError.message }}
              <RouterLink
                v-if="
                  calculationError.needsPolicy && authStore.can('shareholding.share_terms.view')
                "
                :to="{ name: 'ShareholdingSettings' }"
                class="mr-2 text-primary hover:underline"
              >
                سجّلها من الإعدادات ←
              </RouterLink>
            </div>
            <div class="flex flex-wrap items-center gap-4">
              <AppButton
                v-if="authStore.can('shareholding.distributions.create')"
                :variant="isDraft ? 'outline' : 'primary'"
                :disabled="calculating"
                @click="calculate"
              >
                {{ calculating ? 'جارٍ الحساب...' : isDraft ? 'إعادة الحساب' : 'احسب الأرباح' }}
              </AppButton>
              <button
                v-if="isFirstDistribution && !asksForDeficit"
                type="button"
                class="text-sm font-bold text-primary hover:underline"
                @click="asksForDeficit = true"
              >
                هل توجد خسارة سابقة قبل النظام؟
              </button>
            </div>
          </template>
        </StepCard>

        <!-- 3 -->
        <StepCard
          :number="showsProjects ? 3 : 2"
          title="اعتماد الجمعية العمومية"
          :state="approvalState"
        >
          <template v-if="isDraft">
            <ul
              v-if="warnings.length > 0"
              class="space-y-1 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm font-bold text-text-primary"
            >
              <li v-for="warning in warnings" :key="warning">{{ warning }}</li>
            </ul>
            <ApprovalForm
              v-else-if="authStore.can('shareholding.distributions.approve')"
              :distribution-id="distribution.id"
              @saved="load"
            />
            <p v-else class="text-sm text-text-muted">بانتظار من يملك صلاحية الاعتماد.</p>
          </template>
          <div v-else-if="distribution" class="flex flex-wrap items-center justify-between gap-3">
            <p class="text-sm text-text-secondary">
              قرار {{ distribution.decision_ref }} بتاريخ
              {{ formatDate(distribution.decision_date) }}
            </p>
            <button
              v-if="authStore.can('shareholding.distributions.cancel')"
              type="button"
              class="text-xs font-bold text-danger hover:underline"
              @click="isCancelling = true"
            >
              إلغاء الاعتماد
            </button>
          </div>
        </StepCard>

        <!-- 4 -->
        <StepCard
          :number="showsProjects ? 4 : 3"
          title="الصرف للمساهمين"
          :state="paymentState"
          :note="paymentState === 'done' ? 'صُرفت كلها' : ''"
        >
          <DividendPayments
            v-if="balances.length > 0"
            :balances="balances"
            :refreshing="refreshing"
            @changed="load"
          />
        </StepCard>
      </template>
    </div>
    <SettlementDialog
      v-if="settling"
      :project-id="settling.id"
      :project-name="settling.name"
      :year-id="yearId"
      @close="settling = null"
      @saved="load"
    />
    <ReasonDialog
      v-if="isCancelling"
      title="إلغاء اعتماد التوزيع"
      message="يُلغى التوزيع بقيد عكسي، ثم يمكنك حسابه من جديد. لا يمكن ذلك بعد صرف أي مبلغ منه."
      :submit="cancelDistribution"
      @close="isCancelling = false"
      @saved="load"
    >
      <AppInput id="cancel-date" v-model="cancelDate" type="date" label="تاريخ الإلغاء" />
    </ReasonDialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import { useBrandingStore } from '@/stores/brandingStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppTable from '@/components/ui/AppTable.vue'
import CalculationLines from '@/components/ui/CalculationLines.vue'
import ReasonDialog from '@/components/ui/ReasonDialog.vue'
import StepCard from './components/StepCard.vue'
import ApprovalForm from './components/ApprovalForm.vue'
import DividendPayments from './components/DividendPayments.vue'
import SettlementDialog from '@/modules/projects/views/components/SettlementDialog.vue'
import projectService from '@/modules/projects/services/project.service'
import { useFiscalYearChoice } from '@/modules/accounting/composables/useFiscalYearChoice'
import { errorMessage } from '@/composables/useFormErrors'
import { profitText } from '@/modules/projects/format'
import { distributionRows } from '@/modules/shareholding/distribution'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { todayString } from '@/utils/dates'
import service from '@/modules/shareholding/services/shareholding.service'

const MEMBER_HEADERS = [
  { key: 'name', label: 'المساهم' },
  { key: 'shares_at_end', label: 'أسهمه آخر السنة' },
  { key: 'share_months', label: 'مجموع الشهور' },
  { key: 'amount', label: 'نصيبه' },
]

const authStore = useAuthStore()
const branding = useBrandingStore()
const toast = useToast()
const { years, year, yearId, loadYears } = useFiscalYearChoice('ended')

const showsProjects =
  !branding.isModuleHidden('projects') && authStore.can('projects.projects.view')

const isReady = ref(false)
const loadError = ref('')
const projects = ref([])
const distribution = ref(null)
const warnings = ref([])
const balances = ref([])
const refreshing = ref(false)
const isFirstDistribution = ref(false)

const settling = ref(null)
const showsMembers = ref(false)
const asksForDeficit = ref(false)
const openingDeficit = ref(null)
const calculating = ref(false)
const calculationError = ref(null)
const isCancelling = ref(false)
const cancelDate = ref(todayString())

const fetchDistribution = async (id) => {
  const { data } = await service.distributions({ per_page: 100 })
  isFirstDistribution.value = !data.data.some((item) => item.status === 'approved')
  const found = data.data.find((item) => item.fiscal_year_id === id && item.status !== 'cancelled')
  return found ? (await service.distribution(found.id)).data : { data: null, warnings: [] }
}

const load = async () => {
  const id = yearId.value
  if (!id) return
  refreshing.value = true
  try {
    const [overview, current, dividends] = await Promise.all([
      showsProjects ? projectService.yearOverview(id) : null,
      fetchDistribution(id),
      service.dividendBalances(),
    ])
    if (id !== yearId.value) return
    projects.value = overview?.data.data || []
    distribution.value = current.data
    warnings.value = current.warnings
    balances.value = dividends.data.data.filter((item) => item.balance > 0)
    isReady.value = true
  } catch (error) {
    if (isReady.value) toast.error(errorMessage(error, 'تعذر تحديث الأرقام.'))
    else loadError.value = errorMessage(error, 'تعذر تحميل التوزيع.')
  } finally {
    if (id === yearId.value) refreshing.value = false
  }
}

watch(yearId, () => {
  isReady.value = false
  calculationError.value = null
  showsMembers.value = false
  load()
})
onMounted(async () => {
  await loadYears()
  if (!yearId.value) loadError.value = 'لا توجد سنة مالية ظاهرة لك.'
})

const yearIsRunning = computed(() => year.value?.end_date >= todayString())
const pendingProjects = computed(() => projects.value.filter((item) => item.pending_reason))
const isDraft = computed(() => distribution.value?.status === 'draft')
const isApproved = computed(() => distribution.value?.status === 'approved')

const projectsState = computed(() =>
  pendingProjects.value.length === 0 || isApproved.value ? 'done' : 'current',
)
const calculationState = computed(() => {
  if (distribution.value) return 'done'
  return showsProjects && projectsState.value === 'current' ? 'waiting' : 'current'
})
const approvalState = computed(() => {
  if (isApproved.value) return 'done'
  return isDraft.value ? 'current' : 'waiting'
})
// أرباح سنوات سابقة لم تُصرف تبقى قابلة للصرف مهما كانت السنة المختارة
const paymentState = computed(() => {
  if (balances.value.length > 0) return 'current'
  return isApproved.value ? 'done' : 'waiting'
})

const calculate = async () => {
  calculationError.value = null
  calculating.value = true
  try {
    await service.calculateDistribution({
      fiscal_year_id: yearId.value,
      ...(isFirstDistribution.value && openingDeficit.value !== null
        ? { opening_deficit: Number(openingDeficit.value) }
        : {}),
    })
    await load()
  } catch (error) {
    calculationError.value = {
      message: errorMessage(error, 'تعذر الحساب.'),
      needsPolicy: Boolean(error.response?.data?.errors?.policy),
    }
  } finally {
    calculating.value = false
  }
}

const cancelDistribution = (reason) =>
  service.cancelDistribution(distribution.value.id, { reason, date: cancelDate.value })
</script>
