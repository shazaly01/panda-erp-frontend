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
          <ScaleIcon class="h-6 w-6 drop-shadow-sm" stroke-width="2" />
        </div>
        <div>
          <h1 class="text-xl md:text-2xl font-black text-text-primary">ميزان المراجعة</h1>
          <p class="text-xs md:text-sm text-text-muted mt-0.5 font-medium">
            عرض أرصدة ومجاميع الحسابات بالمستويات للتأكد من توازن العمليات المالية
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
            ميزان المراجعة حتى تاريخ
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
            تحديث الميزان
          </button>
        </div>
      </div>
    </div>

    <template v-if="reportData">
      <!-- بطاقات الملخص -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SummaryCard
          title="إجمالي المجاميع (مدين)"
          :value="reportData.summary.total_debit"
          :hint="`حتى ${reportData.as_of_date}`"
          :icon="ArrowTrendingUpIcon"
          accent="16, 185, 129"
          value-class="text-emerald-700 dark:text-emerald-300"
        />
        <SummaryCard
          title="إجمالي المجاميع (دائن)"
          :value="reportData.summary.total_credit"
          :hint="`حتى ${reportData.as_of_date}`"
          :icon="ArrowTrendingDownIcon"
          accent="244, 63, 94"
          value-class="text-rose-700 dark:text-rose-300"
        />

        <div
          class="dashboard-luminous-card rounded-xl p-4"
          :class="reportData.summary.is_balanced ? 'ring-1 ring-emerald-500/40' : 'ring-1 ring-rose-500/50'"
          :style="{
            '--accent-rgb': reportData.summary.is_balanced ? '16, 185, 129' : '244, 63, 94',
          }"
        >
          <div class="relative z-10 flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs font-extrabold text-text-muted">حالة الميزان</p>
              <p
                class="mt-1.5 text-xl font-black"
                :class="
                  reportData.summary.is_balanced
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                "
              >
                {{ reportData.summary.is_balanced ? 'متوازن ومطابق' : 'غير متوازن!' }}
              </p>
              <p class="mt-1 text-[11px] font-semibold text-text-muted">
                <template v-if="reportData.summary.is_balanced">
                  مجموع المدين يساوي مجموع الدائن
                </template>
                <template v-else>
                  الفرق:
                  <span class="font-mono font-black" dir="ltr">{{ formatNumber(difference) }}</span>
                </template>
              </p>
            </div>
            <div
              class="dashboard-icon-gem flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            >
              <CheckCircleIcon
                v-if="reportData.summary.is_balanced"
                class="h-5 w-5 drop-shadow-sm"
                stroke-width="2"
              />
              <ExclamationTriangleIcon v-else class="h-5 w-5 drop-shadow-sm" stroke-width="2" />
            </div>
          </div>
        </div>
      </div>

      <!-- جدول الميزان -->
      <div
        class="invoice-stage-3d rounded-2xl overflow-hidden transition-opacity"
        :class="{ 'opacity-60 pointer-events-none': loading }"
      >
        <!-- شريط المستويات والبحث -->
        <TreeToolbar
          v-model="search"
          class="border-b border-surface-border"
          :levels="levels"
          :level="level"
          :max-depth="maxDepth"
          @set-level="setLevel"
        >
          <template #info>
            <span class="text-[11px] font-semibold text-text-muted">
              {{ visibleRows.length }} من {{ reportData.accounts.length }} حساب
            </span>
          </template>
          <template #hints>
            <div class="hidden xl:flex items-center gap-3 text-[11px] font-semibold text-text-muted">
              <span class="flex items-center gap-1">
                <kbd :class="kbdClass">↑</kbd><kbd :class="kbdClass">↓</kbd> تنقل
              </span>
              <span class="flex items-center gap-1">
                <kbd :class="kbdClass">Enter</kbd> فتح الفرع / الكشف
              </span>
            </div>
          </template>
        </TreeToolbar>

        <!-- التنقل بالأسهم ↑↓ و Enter لفتح الفرع أو كشف الحساب -->
        <div
          ref="tableRef"
          tabindex="0"
          @keydown="onTableKeydown"
          class="overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
        >
          <table class="w-full text-right">
            <thead class="invoice-thead-3d">
              <tr>
                <th class="px-4 py-3 text-xs font-extrabold">الحساب</th>
                <th class="px-4 py-3 text-xs font-extrabold">التصنيف</th>
                <th class="px-4 py-3 text-xs font-extrabold text-left">مجموع المدين</th>
                <th class="px-4 py-3 text-xs font-extrabold text-left">مجموع الدائن</th>
                <th class="px-4 py-3 text-xs font-extrabold text-left whitespace-nowrap">
                  الرصيد الصافي
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!visibleRows.length">
                <td colspan="5" class="p-8 text-center text-sm text-text-muted font-bold bg-surface-section">
                  {{
                    isSearching
                      ? 'لا توجد حسابات مطابقة للبحث.'
                      : 'لا توجد أرصدة على الحسابات حتى هذا التاريخ.'
                  }}
                </td>
              </tr>

              <tr
                v-for="acc in visibleRows"
                :key="acc.id"
                :data-account-id="acc.id"
                @click="onRowClick(acc)"
                class="invoice-row-3d invoice-row-filled"
                :class="[
                  rowDepthClass(acc),
                  rowBackgroundClass(acc),
                  { 'cursor-pointer': hasChildren(acc) },
                ]"
              >
                <td class="py-3 pl-4" :style="{ paddingRight: `${(acc.depth - 1) * 1.5 + 1}rem` }">
                  <div class="flex items-center gap-2">
                    <!-- سهم الفتح والإغلاق للحسابات الرئيسية -->
                    <span class="w-5 shrink-0 flex justify-center">
                      <ChevronLeftIcon
                        v-if="hasChildren(acc)"
                        class="w-4 h-4 text-text-muted transition-transform duration-200"
                        :class="{ '-rotate-90 text-primary': isExpanded(acc) || isSearching }"
                        stroke-width="2.5"
                      />
                      <span v-else class="w-1.5 h-1.5 rounded-full bg-surface-border"></span>
                    </span>

                    <span
                      class="font-mono text-xs px-1.5 py-0.5 rounded border shrink-0"
                      :class="
                        acc.depth === 1
                          ? 'bg-primary/15 text-primary border-primary/30 font-black'
                          : 'bg-surface-ground text-text-muted border-surface-border font-bold'
                      "
                    >
                      {{ acc.code }}
                    </span>

                    <!-- الحساب التفصيلي (بلا أبناء) يفتح كشف حسابه حتى نفس تاريخ الميزان، فيطابق رصيده الختامي رصيد الميزان -->
                    <RouterLink
                      v-if="acc.is_transactional && !hasChildren(acc) && statementRoute(acc)"
                      :to="statementRoute(acc)"
                      @click.stop
                      class="group inline-flex items-center gap-1.5 hover:text-primary transition-colors"
                      title="عرض كشف حساب هذا الحساب"
                    >
                      <span class="group-hover:underline underline-offset-4">{{ acc.name }}</span>
                      <ArrowTopRightOnSquareIcon
                        class="no-print w-3.5 h-3.5 text-text-muted group-hover:text-primary"
                      />
                    </RouterLink>
                    <span v-else>{{ acc.name }}</span>
                  </div>
                </td>

                <td class="px-4 py-3">
                  <span
                    v-if="acc.depth === 1"
                    class="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-surface-ground border-surface-border text-text-secondary whitespace-nowrap"
                  >
                    {{ acc.type }}
                  </span>
                </td>

                <td
                  class="px-4 py-3 text-sm font-mono tabular-nums text-left"
                  :class="acc.debit > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-text-muted/60'"
                >
                  {{ acc.debit > 0 ? formatNumber(acc.debit) : '-' }}
                </td>
                <td
                  class="px-4 py-3 text-sm font-mono tabular-nums text-left"
                  :class="acc.credit > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-text-muted/60'"
                >
                  {{ acc.credit > 0 ? formatNumber(acc.credit) : '-' }}
                </td>
                <td class="px-4 py-3 text-sm font-mono tabular-nums text-left bg-primary/5" dir="ltr">
                  <span :class="acc.balance < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-text-primary'">
                    {{ formatNumber(Math.abs(acc.balance)) }}
                  </span>
                  <span class="text-[10px] font-bold text-text-muted ml-1.5">
                    {{ balanceSideLabel(acc) }}
                  </span>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="bg-surface-ground/70 border-t-2 border-primary/40">
                <td colspan="2" class="px-4 py-3.5 text-sm font-black text-text-primary">
                  إجماليات الميزان (مجموع الحسابات التفصيلية)
                </td>
                <td
                  class="px-4 py-3.5 text-sm font-mono tabular-nums font-black text-emerald-700 dark:text-emerald-300 text-left"
                >
                  {{ formatNumber(reportData.summary.total_debit) }}
                </td>
                <td
                  class="px-4 py-3.5 text-sm font-mono tabular-nums font-black text-rose-700 dark:text-rose-300 text-left"
                >
                  {{ formatNumber(reportData.summary.total_credit) }}
                </td>
                <td
                  class="px-4 py-3.5 text-sm font-black text-left"
                  :class="
                    reportData.summary.is_balanced
                      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10'
                      : 'text-rose-700 dark:text-rose-300 bg-rose-500/10'
                  "
                >
                  {{ reportData.summary.is_balanced ? '✓ متوازن' : `فرق ${formatNumber(difference)}` }}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </template>

    <!-- حالة التحميل الأولى -->
    <div
      v-else-if="loading"
      class="py-24 flex flex-col items-center justify-center gap-3 rounded-2xl border border-surface-border bg-surface-section"
    >
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
      <span class="text-xs text-text-muted font-bold">جاري استخراج ميزان المراجعة...</span>
    </div>

    <!-- الحالة الفارغة -->
    <div
      v-else
      class="py-24 px-6 flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed border-surface-border bg-surface-section/60"
    >
      <div class="dashboard-icon-gem flex h-16 w-16 items-center justify-center rounded-2xl mb-4">
        <ScaleIcon class="h-8 w-8 drop-shadow-sm" stroke-width="1.8" />
      </div>
      <p class="text-text-primary font-black">لم يُستخرج الميزان بعد</p>
      <p class="text-text-muted text-sm font-medium mt-1">
        حدد التاريخ واضغط على "تحديث الميزان" لاستخراج التقرير
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  PrinterIcon,
  ArrowPathIcon,
  DocumentChartBarIcon,
  CalendarIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ScaleIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ChevronLeftIcon,
  ArrowTopRightOnSquareIcon,
} from '@heroicons/vue/24/outline'

import reportingService from '@/modules/accounting/services/reporting.service'
import SummaryCard from './components/SummaryCard.vue'
import TreeToolbar from './components/TreeToolbar.vue'
import { useTreeLevels, useAccountTree } from './composables/useAccountTree'
import { useReportLinks } from './composables/useReportLinks'
import { todayInput, startOfYear } from './composables/reportDates'

const router = useRouter()
const { statementRoute: accountStatementRoute } = useReportLinks()

const loading = ref(false)
const reportData = ref(null)

// الفلاتر الافتراضية (تاريخ اليوم)
const filters = reactive({
  as_of_date: todayInput(),
  include_drafts: false,
})

const kbdClass =
  'px-1.5 py-0.5 rounded border border-surface-border bg-surface-card font-mono text-[10px] text-text-secondary shadow-2xs'

// شجرة الميزان بالمستويات
const accountsRef = computed(() => reportData.value?.accounts || [])
const search = ref('')
const { level, levels, maxDepth, version, setLevel } = useTreeLevels(
  computed(() => [accountsRef.value]),
  'accounting.trialBalance.level',
)
const { isSearching, visibleRows, hasChildren, isExpanded, isMatch, toggle } = useAccountTree(
  accountsRef,
  { level, version, search },
)

const difference = computed(() =>
  Math.abs((reportData.value?.summary.total_debit || 0) - (reportData.value?.summary.total_credit || 0)),
)

const loadReport = async () => {
  loading.value = true
  try {
    const params = {
      as_of_date: filters.as_of_date,
      include_drafts: filters.include_drafts ? 1 : 0,
    }
    const response = await reportingService.getTrialBalance(params)
    reportData.value = response.data.data
  } catch (err) {
    alert(err.response?.data?.message || 'حدث خطأ أثناء استخراج الميزان')
  } finally {
    loading.value = false
  }
}

const printReport = () => window.print()

// تمييز بصري لكل مستوى: الجذور أبرز، ثم الحسابات الرئيسية، ثم التفصيلية
const rowDepthClass = (acc) => {
  if (acc.depth === 1) return 'text-sm font-black text-text-primary'
  if (hasChildren(acc)) return 'text-sm font-extrabold text-text-primary'
  return 'text-sm font-medium text-text-secondary'
}

// خلفية السطر بالأولوية: السطر المحدد، ثم نتيجة البحث، ثم حسابات الجذر
const rowBackgroundClass = (acc) => {
  if (activeId.value === acc.id) {
    return '!bg-primary/10 shadow-[inset_-4px_0_0_0_rgb(var(--color-primary))]'
  }
  if (isSearching.value && isMatch(acc)) return '!bg-amber-500/10'
  if (acc.depth === 1) return '!bg-primary/5'
  return ''
}

// جانب الرصيد (مدين/دائن) حسب طبيعة الحساب وإشارة الرصيد
const balanceSideLabel = (acc) => {
  if (!acc.balance) return '-'
  const isDebitSide = acc.balance > 0 ? acc.nature === 'debit' : acc.nature !== 'debit'
  return isDebitSide ? 'مدين' : 'دائن'
}

// كشف حساب الحساب التفصيلي من بداية سنة تاريخ الميزان حتى تاريخه (الرصيد الختامي يطابق الميزان)
const statementRoute = (acc) =>
  accountStatementRoute(acc.id, {
    from: startOfYear(reportData.value.as_of_date),
    to: reportData.value.as_of_date,
    includeDrafts: filters.include_drafts,
  })

// ===== التحديد والتنقل بلوحة المفاتيح =====
const tableRef = ref(null)
const activeId = ref(null)

const onRowClick = (acc) => {
  activeId.value = acc.id
  toggle(acc)
}

const activateRow = (acc) => {
  if (hasChildren(acc)) {
    toggle(acc)
    return
  }
  const to = acc.is_transactional ? statementRoute(acc) : null
  if (to) router.push(to)
}

const onTableKeydown = (event) => {
  const rows = visibleRows.value
  if (!rows.length) return

  const index = rows.findIndex((acc) => acc.id === activeId.value)

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const step = event.key === 'ArrowDown' ? 1 : -1
    const next = index < 0 ? (step > 0 ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, index + step))
    activeId.value = rows[next].id

    nextTick(() => {
      tableRef.value
        ?.querySelector(`[data-account-id="${activeId.value}"]`)
        ?.scrollIntoView({ block: 'nearest' })
    })
  } else if (event.key === 'Enter' && event.target === event.currentTarget && index >= 0) {
    // Enter على رابط داخل الجدول يتولاه الرابط نفسه
    event.preventDefault()
    activateRow(rows[index])
  }
}

// ميزان جديد أو بحث جديد: إلغاء تحديد السطر السابق
watch([reportData, search], () => {
  activeId.value = null
})

const formatNumber = (num) =>
  Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// تحميل تلقائي عند فتح الصفحة
onMounted(() => {
  loadReport()
})
</script>

<style scoped>
@media print {
  .no-print {
    display: none !important;
  }
  body {
    background: white;
  }
  * {
    color: black !important;
  }
  table {
    border-collapse: collapse;
  }
  th,
  td {
    border: 1px solid #ddd;
  }
}
</style>
