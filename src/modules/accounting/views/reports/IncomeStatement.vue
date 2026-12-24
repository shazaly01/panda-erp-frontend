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
          <PresentationChartLineIcon class="h-6 w-6 drop-shadow-sm" stroke-width="2" />
        </div>
        <div>
          <h1 class="text-xl md:text-2xl font-black text-text-primary">قائمة الدخل (الأرباح والخسائر)</h1>
          <p class="text-xs md:text-sm text-text-muted mt-0.5 font-medium">
            {{
              isMatrix
                ? 'ربح وخسارة كل مركز تكلفة جنباً إلى جنب، وكل مركز يجمع المراكز التابعة له'
                : 'من الإيرادات إلى صافي الربح على مراحل: مجمل الربح، ثم الربح التشغيلي، ثم صافي الربح'
            }}
          </p>
          <span
            v-if="!isMatrix && reportData?.cost_center"
            class="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-0.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-[11px] font-black"
          >
            <BuildingOffice2Icon class="w-3.5 h-3.5" />
            مركز التكلفة: {{ reportData.cost_center.name }} (مع المراكز التابعة)
          </span>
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
      <!-- طريقة العرض -->
      <div class="mb-4 inline-flex rounded-xl border border-surface-border bg-surface-card p-1 gap-1" role="tablist">
        <button
          v-for="option in viewOptions"
          :key="option.key"
          type="button"
          role="tab"
          :aria-selected="filters.view === option.key"
          @click="setView(option.key)"
          class="px-3.5 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          :class="
            filters.view === option.key
              ? 'bg-primary text-white shadow-sm'
              : 'text-text-secondary hover:text-primary'
          "
        >
          <component :is="option.icon" class="w-4 h-4" />
          {{ option.label }}
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
        <div class="md:col-span-1">
          <label class="block text-xs font-bold text-text-secondary mb-1.5 flex items-center gap-1.5">
            <CalendarIcon class="w-4 h-4 text-primary" />
            من تاريخ
          </label>
          <input
            type="date"
            v-model="filters.from_date"
            @change="loadReport"
            :max="filters.to_date"
            class="block w-full h-[42px] px-3 rounded-lg bg-surface-card border border-surface-border text-text-primary text-sm font-bold shadow-2xs hover:border-primary/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <div class="md:col-span-1">
          <label class="block text-xs font-bold text-text-secondary mb-1.5 flex items-center gap-1.5">
            <CalendarIcon class="w-4 h-4 text-primary" />
            إلى تاريخ
          </label>
          <input
            type="date"
            v-model="filters.to_date"
            @change="loadReport"
            :min="filters.from_date"
            class="block w-full h-[42px] px-3 rounded-lg bg-surface-card border border-surface-border text-text-primary text-sm font-bold shadow-2xs hover:border-primary/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <!-- مركز التكلفة: حصر القائمة الموحدة في مركز وتوابعه، أو تفصيل المصفوفة إلى أبنائه -->
        <div class="md:col-span-1">
          <label
            for="income-cost-center"
            class="block text-xs font-bold text-text-secondary mb-1.5 flex items-center gap-1.5"
          >
            <BuildingOffice2Icon class="w-4 h-4 text-primary" />
            {{ isMatrix ? 'تفصيل مركز' : 'مركز التكلفة' }}
          </label>
          <select
            id="income-cost-center"
            v-model="selectedCostCenter"
            @change="loadReport"
            :disabled="!costCenterOptions.length"
            class="block w-full h-[42px] px-3 rounded-lg bg-surface-card border border-surface-border text-text-primary text-sm font-bold shadow-2xs hover:border-primary/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all disabled:opacity-50"
          >
            <option :value="null">{{ isMatrix ? 'المراكز الرئيسية' : 'كل المراكز (الشركة كاملة)' }}</option>
            <option
              v-for="cc in costCenterOptions"
              :key="cc.id"
              :value="cc.id"
              :disabled="isMatrix && !cc.has_children"
            >
              {{ '\u00A0\u00A0'.repeat(cc.depth - 1) }}{{ cc.code }} - {{ cc.name }}
            </option>
          </select>
        </div>

        <div class="md:col-span-1">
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
            تحديث التقرير
          </button>
        </div>
      </div>

      <!-- فترات جاهزة -->
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <span class="text-[11px] font-bold text-text-muted">فترات سريعة:</span>
        <button
          v-for="preset in periodPresets"
          :key="preset.key"
          type="button"
          @click="applyPeriod(preset)"
          class="px-3 py-1 rounded-full border text-[11px] font-extrabold transition-all cursor-pointer"
          :class="
            filters.from_date === preset.from && filters.to_date === preset.to
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-surface-card border-surface-border text-text-secondary hover:text-primary hover:border-primary/60'
          "
          :title="`${preset.from} ← ${preset.to}`"
        >
          {{ preset.label }}
        </button>
      </div>
    </div>

    <template v-if="reportData">
      <!-- بطاقات الملخص -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4" :class="hasCostOfSales ? 'xl:grid-cols-4' : 'xl:grid-cols-3'">
        <SummaryCard
          title="إجمالي الإيرادات"
          :value="summary.total_revenues"
          :hint="periodLabel"
          :icon="ArrowTrendingUpIcon"
          accent="16, 185, 129"
          value-class="text-emerald-700 dark:text-emerald-300"
        />
        <SummaryCard
          title="إجمالي المصروفات"
          :value="summary.total_expenses"
          :hint="periodLabel"
          :icon="ArrowTrendingDownIcon"
          accent="244, 63, 94"
          value-class="text-rose-700 dark:text-rose-300"
        />
        <SummaryCard
          v-if="hasCostOfSales"
          title="مجمل الربح"
          :value="summary.gross_profit"
          :hint="percentBase ? `هامش مجمل الربح ${formatPercentOf(summary.gross_profit, percentBase)}` : ''"
          :icon="ChartBarIcon"
          accent="59, 130, 246"
          :value-class="summary.gross_profit < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-blue-700 dark:text-blue-300'"
        />
        <SummaryCard
          :title="summary.net_profit < 0 ? 'صافي الخسارة' : 'صافي الربح'"
          :value="summary.net_profit"
          :hint="percentBase ? `هامش صافي الربح ${formatPercentOf(summary.net_profit, percentBase)}` : periodLabel"
          :icon="summary.net_profit < 0 ? ExclamationTriangleIcon : SparklesIcon"
          :accent="summary.net_profit < 0 ? '244, 63, 94' : 'var(--primary-rgb)'"
          :value-class="summary.net_profit < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-primary'"
          highlight
        />
      </div>

      <!-- القائمة متعددة المراحل -->
      <div
        class="invoice-stage-3d rounded-2xl overflow-hidden transition-opacity"
        :class="{ 'opacity-60 pointer-events-none': loading }"
      >
        <TreeToolbar
          v-model="search"
          class="border-b border-surface-border"
          :levels="levels"
          :level="level"
          :max-depth="maxDepth"
          @set-level="setLevel"
        >
          <template #info>
            <span v-if="isMatrix" class="text-[11px] font-semibold text-text-muted">
              عمود "الإجمالي" يطابق {{ reportData.parent ? `قائمة دخل ${reportData.parent.name}` : 'قائمة الدخل الموحدة' }}
            </span>
            <span v-else-if="percentBase" class="text-[11px] font-semibold text-text-muted">
              النسب من {{ summary.operating_revenue > 0 ? 'الإيرادات التشغيلية' : 'إجمالي الإيرادات' }}
            </span>
          </template>
        </TreeToolbar>

        <!-- عرض المصفوفة حسب مراكز التكلفة -->
        <IncomeStatementMatrix
          v-if="isMatrix"
          :data="reportData"
          :section-meta="sectionMeta"
          :level="level"
          :level-version="version"
          :search="search"
          :link-to="matrixStatementRoute"
          @drill="drillTo"
          @open-center="openCenterStatement"
        />

        <template v-else>
        <!-- ترويسة الأعمدة -->
        <div class="invoice-thead-3d">
          <div class="grid items-center" :class="percentBase ? 'grid-cols-[1fr_10rem_6rem]' : 'grid-cols-[1fr_10rem]'">
            <span class="px-4 py-2.5 text-xs font-extrabold">البيان</span>
            <span class="px-4 py-2.5 text-xs font-extrabold text-left">المبلغ</span>
            <span v-if="percentBase" class="px-3 py-2.5 text-xs font-extrabold text-left">% من الإيرادات</span>
          </div>
        </div>

        <div v-if="!blocks.some((b) => b.type === 'section')" class="p-10 text-center text-sm text-text-muted font-bold">
          لا توجد إيرادات أو مصروفات خلال هذه الفترة.
        </div>

        <template v-for="block in blocks" :key="block.key">
          <FinancialStatementSection
            v-if="block.type === 'section'"
            class="border-b border-surface-border"
            :title="block.section.label"
            :icon="sectionMeta[block.key]?.icon"
            :accent="sectionMeta[block.key]?.accent"
            :sign="block.section.is_revenue ? '+' : '-'"
            :accounts="block.section.accounts"
            :total="block.section.total"
            :total-label="`إجمالي ${block.section.label}`"
            :level="level"
            :level-version="version"
            :search="search"
            :link-to="statementRoute"
            link-title="عرض كشف حساب هذا الحساب لنفس الفترة"
            :percent-base="percentBase"
          />

          <!-- سطر مرحلي (مجمل الربح / الربح التشغيلي / صافي الربح) -->
          <div
            v-else
            class="grid items-center border-b border-surface-border"
            :class="[
              percentBase ? 'grid-cols-[1fr_10rem_6rem]' : 'grid-cols-[1fr_10rem]',
              block.final ? 'border-t-2 border-t-primary/50 bg-primary/10' : 'bg-surface-ground/70',
            ]"
          >
            <div class="px-4 py-3.5 flex items-center gap-2.5">
              <component
                :is="block.final ? SparklesIcon : ChevronDoubleLeftIcon"
                class="w-5 h-5 shrink-0"
                :class="block.value < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-primary'"
              />
              <div>
                <p class="font-black text-text-primary" :class="block.final ? 'text-base' : 'text-sm'">
                  {{ block.value < 0 ? block.lossLabel : block.label }}
                </p>
                <p class="text-[10px] font-semibold text-text-muted">{{ block.formula }}</p>
              </div>
            </div>
            <span
              class="px-4 py-3.5 font-mono tabular-nums font-black text-left"
              :class="[
                block.final ? 'text-lg' : 'text-sm',
                block.value < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-text-primary',
              ]"
              dir="ltr"
            >
              {{ formatAmount(block.value) }}
            </span>
            <span
              v-if="percentBase"
              class="px-3 py-3.5 text-xs font-mono tabular-nums font-black text-left text-text-secondary"
              dir="ltr"
            >
              {{ formatPercentOf(block.value, percentBase) }}
            </span>
          </div>
        </template>
        </template>
      </div>
    </template>

    <!-- حالة التحميل الأولى -->
    <div
      v-else-if="loading"
      class="py-24 flex flex-col items-center justify-center gap-3 rounded-2xl border border-surface-border bg-surface-section"
    >
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
      <span class="text-xs text-text-muted font-bold">جاري استخراج قائمة الدخل...</span>
    </div>

    <!-- الحالة الفارغة -->
    <div
      v-else
      class="py-24 px-6 flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed border-surface-border bg-surface-section/60"
    >
      <div class="dashboard-icon-gem flex h-16 w-16 items-center justify-center rounded-2xl mb-4">
        <PresentationChartLineIcon class="h-8 w-8 drop-shadow-sm" stroke-width="1.8" />
      </div>
      <p class="text-text-primary font-black">لم تُستخرج قائمة الدخل بعد</p>
      <p class="text-text-muted text-sm font-medium mt-1">
        حدد الفترة واضغط على "تحديث التقرير" لاستخراج قائمة الدخل
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import {
  PrinterIcon,
  ArrowPathIcon,
  DocumentChartBarIcon,
  CalendarIcon,
  PresentationChartLineIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ChartBarIcon,
  SparklesIcon,
  ExclamationTriangleIcon,
  ChevronDoubleLeftIcon,
  ShoppingBagIcon,
  CubeIcon,
  BriefcaseIcon,
  PlusCircleIcon,
  MinusCircleIcon,
  BuildingOffice2Icon,
  DocumentTextIcon,
  TableCellsIcon,
} from '@heroicons/vue/24/outline'

import reportingService from '@/modules/accounting/services/reporting.service'
import { useCostCenterStore } from '@/modules/accounting/stores/costCenterStore'
import SummaryCard from './components/SummaryCard.vue'
import TreeToolbar from './components/TreeToolbar.vue'
import FinancialStatementSection from './components/FinancialStatementSection.vue'
import IncomeStatementMatrix from './components/IncomeStatementMatrix.vue'
import { formatAmount, formatPercentOf } from './components/financialFormat'
import { useTreeLevels } from './composables/useAccountTree'
import { useReportLinks } from './composables/useReportLinks'
import { incomePeriodPresets, isValidDateInput } from './composables/reportDates'

const route = useRoute()
const { statementRoute: accountStatementRoute } = useReportLinks()
const costCenterStore = useCostCenterStore()

const loading = ref(false)
const reportData = ref(null)

const periodPresets = incomePeriodPresets()
const thisMonth = periodPresets.find((p) => p.key === 'this_month')

const VIEW_STANDARD = 'standard'
const VIEW_COST_CENTERS = 'cost_centers'

const viewOptions = [
  { key: VIEW_STANDARD, label: 'القائمة الموحدة', icon: DocumentTextIcon },
  { key: VIEW_COST_CENTERS, label: 'حسب مراكز التكلفة', icon: TableCellsIcon },
]

const queryId = (value) => (Number.isInteger(Number(value)) && Number(value) > 0 ? Number(value) : null)

// الفلاتر: الشهر الحالي افتراضياً، أو الفترة القادمة في الرابط (مثل رابط ربح السنة من الميزانية)
const filters = reactive({
  from_date: isValidDateInput(route.query.from_date) ? route.query.from_date : thisMonth.from,
  to_date: isValidDateInput(route.query.to_date) ? route.query.to_date : thisMonth.to,
  include_drafts: route.query.include_drafts === 'true',
  view: route.query.view === VIEW_COST_CENTERS ? VIEW_COST_CENTERS : VIEW_STANDARD,
})

const isMatrix = computed(() => filters.view === VIEW_COST_CENTERS)

// اختيار المركز مستقل لكل عرض: حصر القائمة الموحدة في مركز، أو المركز المُفصَّل في المصفوفة
const costCenterFilter = reactive({
  [VIEW_STANDARD]: queryId(route.query.cost_center_id),
  [VIEW_COST_CENTERS]: queryId(route.query.parent_cost_center_id),
})

const selectedCostCenter = computed({
  get: () => costCenterFilter[filters.view],
  set: (value) => {
    costCenterFilter[filters.view] = value
  },
})

// شجرة المراكز مسطحة بالترتيب مع العمق (للقائمة المنسدلة)
const costCenterOptions = computed(() => {
  const out = []
  const walk = (nodes, depth) =>
    (nodes || []).forEach((node) => {
      const children = node.children || []
      out.push({ id: node.id, code: node.code, name: node.name, depth, has_children: children.length > 0 })
      walk(children, depth + 1)
    })
  walk(costCenterStore.costCenterTree, 1)
  return out
})

// ملخص القائمة الموحدة، أو عمود الإجمالي في المصفوفة
const summary = computed(() =>
  (isMatrix.value ? reportData.value?.summary?.total : reportData.value?.summary) || {},
)

const periodLabel = computed(() =>
  reportData.value ? `${reportData.value.period.from_date} ← ${reportData.value.period.to_date}` : '',
)

// أساس عمود النسبة: الإيرادات التشغيلية، وإلا إجمالي الإيرادات
const percentBase = computed(() => {
  if ((summary.value.operating_revenue || 0) > 0) return summary.value.operating_revenue
  return (summary.value.total_revenues || 0) > 0 ? summary.value.total_revenues : 0
})

// ===== شكل كل قسم =====
const sectionMeta = {
  operating_revenue: { icon: ShoppingBagIcon, accent: '16, 185, 129' },
  cost_of_sales: { icon: CubeIcon, accent: '245, 158, 11' },
  operating_expense: { icon: BriefcaseIcon, accent: '244, 63, 94' },
  other_revenue: { icon: PlusCircleIcon, accent: '20, 184, 166' },
  other_expense: { icon: MinusCircleIcon, accent: '225, 29, 72' },
}

const visibleSection = (key) =>
  (reportData.value?.sections || []).find((s) => s.key === key && s.accounts.length) || null

const hasCostOfSales = computed(() => Boolean(visibleSection('cost_of_sales')))

// ===== بناء القائمة متعددة المراحل =====
// الأقسام الفارغة تختفي، والسطر المرحلي يظهر فقط إذا أضاف معلومة (لا يكرر سطراً تالياً بنفس القيمة)
const blocks = computed(() => {
  if (!reportData.value) return []

  const out = []
  const pushSection = (key) => {
    const section = visibleSection(key)
    if (section) out.push({ type: 'section', key, section })
  }

  pushSection('operating_revenue')
  pushSection('cost_of_sales')
  if (visibleSection('cost_of_sales')) {
    out.push({
      type: 'step',
      key: 'gross_profit',
      label: 'مجمل الربح',
      lossLabel: 'مجمل الخسارة',
      formula: 'الإيرادات التشغيلية − تكلفة المبيعات',
      value: summary.value.gross_profit,
    })
  }

  pushSection('operating_expense')
  const hasOther = Boolean(visibleSection('other_revenue') || visibleSection('other_expense'))
  if (visibleSection('operating_expense') && hasOther) {
    out.push({
      type: 'step',
      key: 'operating_profit',
      label: 'الربح التشغيلي',
      lossLabel: 'الخسارة التشغيلية',
      formula: hasCostOfSales.value ? 'مجمل الربح − المصروفات التشغيلية' : 'الإيرادات التشغيلية − المصروفات التشغيلية',
      value: summary.value.operating_profit,
    })
  }

  pushSection('other_revenue')
  pushSection('other_expense')

  out.push({
    type: 'step',
    key: 'net_profit',
    final: true,
    label: 'صافي الربح',
    lossLabel: 'صافي الخسارة',
    formula: 'إجمالي الإيرادات − إجمالي المصروفات',
    value: summary.value.net_profit,
  })

  return out
})

// ===== المستويات والبحث المشتركان بين الأقسام =====
const search = ref('')
const { level, levels, maxDepth, version, setLevel } = useTreeLevels(
  computed(() => (reportData.value?.sections || []).map((s) => s.accounts)),
  'accounting.incomeStatement.level',
)

const applyPeriod = (preset) => {
  filters.from_date = preset.from
  filters.to_date = preset.to
  loadReport()
}

// رقم آخر طلب: يمنع استجابة متأخرة لعرض سابق من استبدال العرض الحالي
let requestSeq = 0

const loadReport = async () => {
  if (!isValidDateInput(filters.from_date) || !isValidDateInput(filters.to_date)) return
  if (filters.from_date > filters.to_date) return
  const requestId = ++requestSeq
  const matrix = isMatrix.value
  loading.value = true
  try {
    const params = {
      from_date: filters.from_date,
      to_date: filters.to_date,
      include_drafts: filters.include_drafts ? 1 : 0,
    }
    if (selectedCostCenter.value) {
      params[matrix ? 'parent_cost_center_id' : 'cost_center_id'] = selectedCostCenter.value
    }
    const response = matrix
      ? await reportingService.getIncomeStatementByCostCenter(params)
      : await reportingService.getIncomeStatement(params)
    if (requestId !== requestSeq) return
    reportData.value = response.data.data
  } catch (err) {
    if (requestId === requestSeq) alert(err.response?.data?.message || 'حدث خطأ أثناء استخراج التقرير')
  } finally {
    if (requestId === requestSeq) loading.value = false
  }
}

// تبديل العرض: شكل البيانات يختلف بين العرضين فتُفرَّغ قبل التحميل
const setView = (view) => {
  if (filters.view === view) return
  filters.view = view
  reportData.value = null
  loadReport()
}

// تفصيل مركز في المصفوفة إلى أبنائه (null = المراكز الرئيسية)
const drillTo = (costCenterId) => {
  costCenterFilter[VIEW_COST_CENTERS] = costCenterId || null
  loadReport()
}

// فتح قائمة الدخل الكاملة لمركز واحد (مع توابعه)
const openCenterStatement = (costCenterId) => {
  costCenterFilter[VIEW_STANDARD] = costCenterId
  setView(VIEW_STANDARD)
}

const printReport = () => window.print()

// كشف حساب الحساب لنفس فترة القائمة (ونفس مركز التكلفة): حركة الفترة فيه تطابق مبلغه هنا
const statementRoute = (acc) =>
  accountStatementRoute(acc.id, {
    from: reportData.value.period.from_date,
    to: reportData.value.period.to_date,
    includeDrafts: filters.include_drafts,
    costCenterId: reportData.value.cost_center?.id || null,
  })

// كشف حساب الحساب محصوراً في عمود المصفوفة: المركز وتوابعه، أو الحركات بلا مركز
// (عمود "مباشر" يخص المركز الأب وحده بدون توابعه، فلا كشف مطابق له)
const matrixStatementRoute = (acc, col) => {
  if (col.kind === 'direct') return null

  const period = {
    from: reportData.value.period.from_date,
    to: reportData.value.period.to_date,
    includeDrafts: filters.include_drafts,
  }

  if (col.kind === 'unassigned') return accountStatementRoute(acc.id, { ...period, withoutCostCenter: true })

  const costCenterId = col.kind === 'total' ? reportData.value.parent?.id || null : col.cost_center_id
  return accountStatementRoute(acc.id, { ...period, costCenterId })
}

// تحميل تلقائي عند فتح الصفحة
onMounted(() => {
  loadReport()
  if (!costCenterStore.costCenters.length) costCenterStore.fetchCostCenters()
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
