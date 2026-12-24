<template>
  <div class="space-y-6 text-right font-sans" dir="rtl">
    <!-- ترويسة الصفحة -->
    <div
      class="dashboard-luminous-hero p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
    >
      <div class="relative z-10 flex items-center gap-3.5">
        <div
          class="dashboard-icon-gem flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
        >
          <BuildingLibraryIcon class="h-6 w-6 drop-shadow-sm" stroke-width="2" />
        </div>
        <div>
          <h1 class="text-xl md:text-2xl font-black text-text-primary">
            الميزانية العمومية (المركز المالي)
          </h1>
          <p class="text-xs md:text-sm text-text-muted mt-0.5 font-medium">
            ما تملكه الشركة (الأصول) مقابل ما عليها (الخصوم وحقوق الملكية) في تاريخ محدد
          </p>
        </div>
      </div>

      <div v-if="reportData" class="relative z-10 no-print">
        <button
          type="button"
          @click="printReport"
          class="px-5 py-2.5 rounded-xl border border-surface-border bg-surface-card text-text-primary hover:text-primary hover:border-primary/60 transition-all text-sm font-bold flex items-center gap-2 cursor-pointer"
        >
          <PrinterIcon class="w-5 h-5" />
          طباعة العرض الحالي
        </button>
      </div>
    </div>

    <!-- صندوق الفلاتر -->
    <div
      class="no-print bg-surface-header/60 p-4 rounded-xl border border-surface-border border-t-4 border-t-primary shadow-xs transition-all duration-200"
    >
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div class="md:col-span-2">
          <label class="block text-xs font-bold text-text-secondary mb-1.5 flex items-center gap-1.5">
            <CalendarIcon class="w-4 h-4 text-primary" />
            الميزانية حتى تاريخ
          </label>
          <input
            type="date"
            v-model="filters.as_of_date"
            @change="loadReport"
            class="block w-full h-[42px] px-3 rounded-lg bg-surface-card border border-surface-border text-text-primary text-sm font-bold shadow-2xs hover:border-primary/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <div>
          <label
            class="h-[42px] flex items-center gap-2.5 px-3 rounded-lg bg-surface-card border border-surface-border cursor-pointer group hover:border-primary/70 transition-all"
          >
            <input
              type="checkbox"
              v-model="filters.include_drafts"
              @change="loadReport"
              class="w-4 h-4 accent-primary cursor-pointer"
            />
            <span class="text-xs font-bold text-text-secondary group-hover:text-text-primary leading-tight">
              تضمين القيود المسودة
              <span class="block text-[10px] text-text-muted font-medium">غير المرحّلة</span>
            </span>
          </label>
        </div>

        <div>
          <button
            @click="loadReport"
            :disabled="loading"
            class="w-full h-[42px] bg-primary text-white rounded-lg text-sm font-black transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowPathIcon v-if="loading" class="w-5 h-5 animate-spin" />
            <DocumentChartBarIcon v-else class="w-5 h-5" />
            تحديث الميزانية
          </button>
        </div>
      </div>

      <!-- تواريخ جاهزة -->
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <span class="text-[11px] font-bold text-text-muted">تواريخ سريعة:</span>
        <button
          v-for="preset in datePresets"
          :key="preset.key"
          type="button"
          @click="applyDate(preset.date)"
          class="px-3 py-1 rounded-full border text-[11px] font-extrabold transition-all cursor-pointer"
          :class="
            filters.as_of_date === preset.date
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-surface-card border-surface-border text-text-secondary hover:text-primary hover:border-primary/60'
          "
          :title="preset.date"
        >
          {{ preset.label }}
        </button>
      </div>
    </div>

    <template v-if="reportData">
      <!-- بطاقات الملخص -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <SummaryCard
          title="إجمالي الأصول"
          :value="summary.total_assets"
          :hint="`حتى ${reportData.as_of_date}`"
          :icon="BanknotesIcon"
          accent="59, 130, 246"
          value-class="text-blue-700 dark:text-blue-300"
        />
        <SummaryCard
          title="إجمالي الخصوم"
          :value="summary.total_liabilities"
          hint="الالتزامات تجاه الغير"
          :icon="DocumentTextIcon"
          accent="244, 63, 94"
          value-class="text-rose-700 dark:text-rose-300"
        />
        <SummaryCard
          title="حقوق الملكية (شاملة الأرباح)"
          :value="summary.total_equity_with_profit"
          :hint="`منها صافي أرباح: ${formatAmount(summary.net_profit)}`"
          :icon="ScaleIcon"
          accent="168, 85, 247"
          value-class="text-purple-700 dark:text-purple-300"
        />

        <div
          class="dashboard-luminous-card rounded-xl p-4"
          :class="summary.is_balanced ? 'ring-1 ring-emerald-500/40' : 'ring-1 ring-rose-500/50'"
          :style="{ '--accent-rgb': summary.is_balanced ? '16, 185, 129' : '244, 63, 94' }"
        >
          <div class="relative z-10 flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs font-extrabold text-text-muted">المعادلة المحاسبية</p>
              <p
                class="mt-1.5 text-xl font-black"
                :class="
                  summary.is_balanced
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                "
              >
                {{ summary.is_balanced ? 'الميزانية متوازنة' : 'غير متوازنة!' }}
              </p>
              <p class="mt-1 text-[11px] font-semibold text-text-muted">
                <template v-if="summary.is_balanced">الأصول = الخصوم + حقوق الملكية</template>
                <template v-else>
                  الفرق:
                  <span class="font-mono font-black" dir="ltr">{{ formatAmount(difference) }}</span>
                </template>
              </p>
            </div>
            <div class="dashboard-icon-gem flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <CheckCircleIcon v-if="summary.is_balanced" class="h-5 w-5 drop-shadow-sm" stroke-width="2" />
              <ExclamationTriangleIcon v-else class="h-5 w-5 drop-shadow-sm" stroke-width="2" />
            </div>
          </div>
        </div>
      </div>

      <!-- شريط المستويات والبحث (يتحكم في كل أقسام الميزانية) -->
      <div class="invoice-stage-3d rounded-2xl no-print">
        <TreeToolbar
          v-model="search"
          :levels="levels"
          :level="level"
          :max-depth="maxDepth"
          @set-level="setLevel"
        >
          <template #info>
            <span class="text-[11px] font-semibold text-text-muted">
              اضغط على أي حساب رئيسي لفتح فرعه
            </span>
          </template>
        </TreeToolbar>
      </div>

      <div
        class="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start transition-opacity"
        :class="{ 'opacity-60 pointer-events-none': loading }"
      >
        <!-- الأصول -->
        <div class="space-y-4">
          <div class="invoice-stage-3d rounded-2xl overflow-hidden">
            <FinancialStatementSection
              title="الأصول"
              :icon="BanknotesIcon"
              accent="59, 130, 246"
              :accounts="reportData.assets"
              :total="summary.total_assets"
              total-label="إجمالي الأصول"
              :level="level"
              :level-version="version"
              :search="search"
              :link-to="statementRoute"
              empty-text="لا توجد أرصدة أصول حتى هذا التاريخ."
            />
          </div>
          <TotalBar label="إجمالي الأصول" :value="summary.total_assets" accent="59, 130, 246" />
        </div>

        <!-- الخصوم وحقوق الملكية -->
        <div class="space-y-4">
          <div class="invoice-stage-3d rounded-2xl overflow-hidden">
            <FinancialStatementSection
              title="الخصوم"
              :icon="DocumentTextIcon"
              accent="244, 63, 94"
              :accounts="reportData.liabilities"
              :total="summary.total_liabilities"
              total-label="إجمالي الخصوم"
              :level="level"
              :level-version="version"
              :search="search"
              :link-to="statementRoute"
              empty-text="لا توجد التزامات حتى هذا التاريخ."
            />

            <FinancialStatementSection
              class="border-t-4 border-surface-border"
              title="حقوق الملكية"
              :icon="ScaleIcon"
              accent="168, 85, 247"
              :accounts="reportData.equity"
              :total="summary.total_equity_with_profit"
              total-label="إجمالي حقوق الملكية"
              :level="level"
              :level-version="version"
              :search="search"
              :link-to="statementRoute"
            >
              <!-- الأرباح غير المقفلة: تظهر دائماً لأنها جزء من حقوق الملكية حتى تُقفل في حساباتها -->
              <template #extra>
                <tr v-if="hasPriorYearsProfit" class="invoice-row-3d invoice-row-filled">
                  <td class="py-2.5 pl-3 pr-4">
                    <div class="flex items-center gap-2">
                      <span class="w-5 shrink-0 flex justify-center">
                        <ClockIcon class="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      </span>
                      <div class="min-w-0">
                        <p class="text-sm font-extrabold text-text-primary">
                          {{ summary.prior_years_profit < 0 ? 'خسائر' : 'أرباح' }} سنوات سابقة غير مرحّلة
                        </p>
                        <p class="text-[10px] font-semibold text-text-muted">
                          لم تُقفل بعد في حساب الأرباح المحتجزة
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="px-4 py-2.5 text-sm font-mono tabular-nums font-bold text-left" dir="ltr">
                    <span :class="summary.prior_years_profit < 0 ? 'text-rose-700 dark:text-rose-300' : ''">
                      {{ formatAmount(summary.prior_years_profit) }}
                    </span>
                  </td>
                </tr>

                <tr class="invoice-row-3d invoice-row-filled !bg-emerald-500/5">
                  <td class="py-2.5 pl-3 pr-4">
                    <div class="flex items-center gap-2">
                      <span class="w-5 shrink-0 flex justify-center">
                        <PresentationChartLineIcon
                          class="w-4 h-4"
                          :class="
                            summary.current_year_profit < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          "
                        />
                      </span>
                      <div class="min-w-0">
                        <RouterLink
                          v-if="currentYearIncomeRoute"
                          :to="currentYearIncomeRoute"
                          class="group inline-flex items-center gap-1.5 text-sm font-extrabold text-text-primary hover:text-primary transition-colors"
                          title="عرض قائمة الدخل لهذه الفترة"
                        >
                          <span class="group-hover:underline underline-offset-4">{{ currentYearProfitLabel }}</span>
                          <ArrowTopRightOnSquareIcon
                            class="no-print w-3.5 h-3.5 text-text-muted group-hover:text-primary"
                          />
                        </RouterLink>
                        <p v-else class="text-sm font-extrabold text-text-primary">
                          {{ currentYearProfitLabel }}
                        </p>
                        <p class="text-[10px] font-semibold text-text-muted">
                          {{ summary.fiscal_year_name ? `${summary.fiscal_year_name}: ` : '' }}من
                          {{ summary.current_year_start }} حتى {{ reportData.as_of_date }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="px-4 py-2.5 text-sm font-mono tabular-nums font-black text-left" dir="ltr">
                    <span
                      :class="
                        summary.current_year_profit < 0
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      "
                    >
                      {{ formatAmount(summary.current_year_profit) }}
                    </span>
                  </td>
                </tr>
              </template>
            </FinancialStatementSection>
          </div>
          <TotalBar
            label="إجمالي الخصوم وحقوق الملكية"
            :value="summary.total_liabilities_and_equity"
            :accent="summary.is_balanced ? '168, 85, 247' : '244, 63, 94'"
          />
        </div>
      </div>
    </template>

    <!-- حالة التحميل الأولى -->
    <div
      v-else-if="loading"
      class="py-24 flex flex-col items-center justify-center gap-3 rounded-2xl border border-surface-border bg-surface-section"
    >
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
      <span class="text-xs text-text-muted font-bold">جاري استخراج المركز المالي...</span>
    </div>

    <!-- الحالة الفارغة -->
    <div
      v-else
      class="py-24 px-6 flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed border-surface-border bg-surface-section/60"
    >
      <div class="dashboard-icon-gem flex h-16 w-16 items-center justify-center rounded-2xl mb-4">
        <BuildingLibraryIcon class="h-8 w-8 drop-shadow-sm" stroke-width="1.8" />
      </div>
      <p class="text-text-primary font-black">لم تُستخرج الميزانية بعد</p>
      <p class="text-text-muted text-sm font-medium mt-1">
        حدد التاريخ واضغط على "تحديث الميزانية" لاستخراج المركز المالي
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, h } from 'vue'
import { useRoute } from 'vue-router'
import {
  PrinterIcon,
  ArrowPathIcon,
  DocumentChartBarIcon,
  CalendarIcon,
  BuildingLibraryIcon,
  BanknotesIcon,
  DocumentTextIcon,
  ScaleIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  PresentationChartLineIcon,
  ArrowTopRightOnSquareIcon,
} from '@heroicons/vue/24/outline'

import reportingService from '@/modules/accounting/services/reporting.service'
import SummaryCard from './components/SummaryCard.vue'
import TreeToolbar from './components/TreeToolbar.vue'
import FinancialStatementSection from './components/FinancialStatementSection.vue'
import { formatAmount } from './components/financialFormat'
import { useTreeLevels } from './composables/useAccountTree'
import { useReportLinks } from './composables/useReportLinks'
import {
  todayInput,
  addDays,
  endOfLastMonth,
  startOfYear,
  isValidDateInput,
} from './composables/reportDates'

const route = useRoute()
const { statementRoute: accountStatementRoute, incomeStatementRoute } = useReportLinks()

const loading = ref(false)
const reportData = ref(null)

// الفلاتر: تاريخ اليوم افتراضياً، أو التاريخ القادم في الرابط
const filters = reactive({
  as_of_date: isValidDateInput(route.query.as_of_date) ? route.query.as_of_date : todayInput(),
  include_drafts: route.query.include_drafts === 'true',
})

const summary = computed(() => reportData.value?.summary || {})

const difference = computed(() =>
  Math.abs((summary.value.total_assets || 0) - (summary.value.total_liabilities_and_equity || 0)),
)

// ===== المستويات والبحث المشتركان بين الأقسام =====
const search = ref('')
const { level, levels, maxDepth, version, setLevel } = useTreeLevels(
  computed(() => [
    reportData.value?.assets || [],
    reportData.value?.liabilities || [],
    reportData.value?.equity || [],
  ]),
  'accounting.balanceSheet.level',
)

// ===== التواريخ السريعة =====
// بداية السنة المالية الجارية (لتاريخ اليوم) تُحفظ من أول ميزانية لليوم، فتبقى "نهاية السنة السابقة" ثابتة
const todayFiscalYearStart = ref(null)

const datePresets = computed(() => [
  { key: 'today', label: 'اليوم', date: todayInput() },
  { key: 'last_month_end', label: 'نهاية الشهر الماضي', date: endOfLastMonth() },
  {
    key: 'last_fiscal_year_end',
    label: 'نهاية السنة المالية السابقة',
    date: addDays(todayFiscalYearStart.value || startOfYear(), -1),
  },
])

const applyDate = (date) => {
  filters.as_of_date = date
  loadReport()
}

const loadReport = async () => {
  if (!isValidDateInput(filters.as_of_date)) return
  loading.value = true
  try {
    const params = {
      as_of_date: filters.as_of_date,
      include_drafts: filters.include_drafts ? 1 : 0,
    }
    const response = await reportingService.getBalanceSheet(params)
    reportData.value = response.data.data

    if (reportData.value.as_of_date === todayInput()) {
      todayFiscalYearStart.value = reportData.value.summary.current_year_start
    }
  } catch (err) {
    alert(err.response?.data?.message || 'حدث خطأ أثناء استخراج الميزانية')
  } finally {
    loading.value = false
  }
}

const printReport = () => window.print()

// ===== الروابط =====
// كشف الحساب من بداية السنة المالية حتى تاريخ الميزانية: رصيده الختامي يطابق رصيد الميزانية
const statementRoute = (acc) =>
  accountStatementRoute(acc.id, {
    from: summary.value.current_year_start || startOfYear(reportData.value.as_of_date),
    to: reportData.value.as_of_date,
    includeDrafts: filters.include_drafts,
  })

const currentYearIncomeRoute = computed(() =>
  reportData.value
    ? incomeStatementRoute({
        from: summary.value.current_year_start,
        to: reportData.value.as_of_date,
        includeDrafts: filters.include_drafts,
      })
    : null,
)

const hasPriorYearsProfit = computed(() => Math.abs(summary.value.prior_years_profit || 0) >= 0.005)

const currentYearProfitLabel = computed(() =>
  (summary.value.current_year_profit || 0) < 0 ? 'صافي خسارة السنة الحالية' : 'صافي ربح السنة الحالية',
)

// شريط إجمالي جانب الميزانية
const TotalBar = (props) =>
  h(
    'div',
    {
      class: 'dashboard-luminous-card rounded-xl px-5 py-4 flex items-center justify-between gap-4',
      style: { '--accent-rgb': props.accent },
    },
    [
      h('span', { class: 'relative z-10 text-base font-black text-text-primary' }, props.label),
      h(
        'span',
        {
          class: 'relative z-10 text-xl md:text-2xl font-black font-mono tabular-nums text-text-primary',
          dir: 'ltr',
        },
        formatAmount(props.value),
      ),
    ],
  )
TotalBar.props = ['label', 'value', 'accent']

onMounted(() => {
  loadReport()
})
</script>

<style scoped>
@media print {
  .no-print {
    display: none !important;
  }
  * {
    color: black !important;
  }
}
</style>
