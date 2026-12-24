<!-- src/modules/accounting/views/reports/components/IncomeStatementMatrix.vue -->
<!-- قائمة الدخل حسب مراكز التكلفة: ترويسة أعمدة المراكز (مع التفصيل إلى المراكز التابعة وفتح قائمة المركز منفرداً)،
     ثم أقسام القائمة، ثم سطور مجمل الربح والربح التشغيلي وصافي الربح لكل مركز. عمود الإجمالي يطابق قائمة الدخل العامة. -->
<template>
  <div>
    <!-- مسار التفصيل -->
    <div
      v-if="data.parent"
      class="no-print flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-surface-border bg-surface-ground/40"
    >
      <button
        type="button"
        @click="emit('drill', null)"
        class="text-xs font-bold text-text-secondary hover:text-primary transition-colors cursor-pointer"
      >
        المراكز الرئيسية
      </button>
      <ChevronLeftIcon class="w-3.5 h-3.5 text-text-muted" />
      <span class="text-xs font-black text-text-primary">{{ data.parent.name }}</span>
      <button
        v-if="data.parent.parent_id"
        type="button"
        @click="emit('drill', data.parent.parent_id)"
        class="mr-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-surface-border bg-surface-card text-[11px] font-extrabold text-text-secondary hover:text-primary hover:border-primary/60 transition-all cursor-pointer"
      >
        <ArrowUturnRightIcon class="w-3.5 h-3.5" />
        المستوى الأعلى
      </button>
    </div>

    <!-- تنبيه الحركات غير الموزعة على مراكز تكلفة -->
    <div
      v-if="data.has_unassigned"
      class="flex items-start gap-2.5 px-4 py-3 border-b border-amber-500/30 bg-amber-500/10"
    >
      <ExclamationTriangleIcon class="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400" />
      <div class="text-xs font-bold text-amber-800 dark:text-amber-200 leading-relaxed">
        يوجد إيرادات أو مصروفات مسجلة بدون مركز تكلفة، فصافيها
        <span class="font-mono tabular-nums font-black" dir="ltr">{{ formatAmount(data.summary.unassigned?.net_profit) }}</span>
        يظهر في عمود "بدون مركز تكلفة" ولا يدخل في ربح أي مركز.
        <span class="block font-semibold text-amber-700/90 dark:text-amber-300/90">
          اضغط على مبلغ أي حساب في هذا العمود لعرض حركاته، ثم اربط مصدرها (القسم، نقطة البيع، المستودع...) بمركز تكلفة.
        </span>
      </div>
    </div>

    <div class="overflow-x-auto">
      <div :style="{ minWidth: `${18 + columns.length * 9}rem` }">
        <!-- ترويسة الأعمدة -->
        <table class="w-full text-right table-fixed invoice-thead-3d">
          <colgroup>
            <col class="w-72" />
            <col v-for="col in columns" :key="col.key" class="w-36" />
          </colgroup>
          <thead>
            <tr>
              <th class="sticky right-0 z-[2] px-4 py-2.5 text-xs font-extrabold align-bottom invoice-thead-3d">البيان</th>
              <th
                v-for="col in columns"
                :key="col.key"
                class="px-3 py-2.5 text-xs font-extrabold text-left align-bottom"
                :class="{ 'bg-amber-500/15': col.kind === 'unassigned', 'bg-primary/15': col.kind === 'total' }"
              >
                <div class="flex flex-col items-end gap-1">
                  <span v-if="col.code" class="font-mono text-[10px] opacity-75">{{ col.code }}</span>
                  <span class="leading-tight text-right" :title="col.name">
                    {{ col.name }}
                    <span v-if="col.is_deleted" class="block text-[10px] font-bold opacity-75">(محذوف)</span>
                  </span>
                  <div v-if="col.kind === 'cost_center'" class="no-print flex items-center gap-1">
                    <button
                      v-if="col.has_children"
                      type="button"
                      @click="emit('drill', col.cost_center_id)"
                      class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border border-current text-[10px] font-black opacity-80 hover:opacity-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      title="تفصيل المركز إلى المراكز التابعة له"
                    >
                      <Squares2X2Icon class="w-3 h-3" />
                      تفصيل
                    </button>
                    <button
                      type="button"
                      @click="emit('open-center', col.cost_center_id)"
                      class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border border-current text-[10px] font-black opacity-80 hover:opacity-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      title="عرض قائمة الدخل الكاملة لهذا المركز"
                    >
                      <ArrowTopRightOnSquareIcon class="w-3 h-3" />
                      قائمته
                    </button>
                  </div>
                </div>
              </th>
            </tr>
          </thead>
        </table>

        <div v-if="!blocks.some((b) => b.type === 'section')" class="p-10 text-center text-sm text-text-muted font-bold">
          لا توجد إيرادات أو مصروفات خلال هذه الفترة.
        </div>

        <template v-for="block in blocks" :key="block.key">
          <IncomeStatementMatrixSection
            v-if="block.type === 'section'"
            class="border-b border-surface-border"
            :title="block.section.label"
            :icon="sectionMeta[block.key]?.icon"
            :accent="sectionMeta[block.key]?.accent"
            :sign="block.section.is_revenue ? '+' : '-'"
            :columns="columns"
            :accounts="block.section.accounts"
            :totals="block.section.totals"
            :total-label="`إجمالي ${block.section.label}`"
            :level="level"
            :level-version="levelVersion"
            :search="search"
            :link-to="linkTo"
          />

          <!-- سطر مرحلي (مجمل الربح / الربح التشغيلي / صافي الربح) لكل مركز -->
          <table v-else class="w-full text-right table-fixed border-b border-surface-border">
            <colgroup>
              <col class="w-72" />
              <col v-for="col in columns" :key="col.key" class="w-36" />
            </colgroup>
            <tbody>
              <tr :class="block.final ? 'border-t-2 border-t-primary/50 bg-primary/10' : 'bg-surface-ground/70'">
                <td
                  class="sticky right-0 z-[1] px-4 py-3.5 border-l border-surface-border"
                  :class="block.final ? 'bg-surface-card' : 'bg-surface-ground'"
                >
                  <div class="flex items-center gap-2.5">
                    <component
                      :is="block.final ? SparklesIcon : ChevronDoubleLeftIcon"
                      class="w-5 h-5 shrink-0 text-primary"
                    />
                    <div class="min-w-0">
                      <p class="font-black text-text-primary" :class="block.final ? 'text-base' : 'text-sm'">
                        {{ block.label }}
                      </p>
                      <p class="text-[10px] font-semibold text-text-muted truncate">{{ block.formula }}</p>
                    </div>
                  </div>
                </td>
                <td
                  v-for="col in columns"
                  :key="col.key"
                  class="px-3 py-3.5 font-mono tabular-nums font-black text-left"
                  :class="[
                    block.final ? 'text-base' : 'text-sm',
                    stepValue(block, col) < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-text-primary',
                    col.kind === 'total' ? 'bg-primary/10' : '',
                  ]"
                  dir="ltr"
                >
                  {{ formatAmount(stepValue(block, col)) }}
                  <span
                    v-if="block.final && col.kind !== 'unassigned'"
                    class="block text-[10px] font-extrabold"
                    :class="stepValue(block, col) < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'"
                    dir="rtl"
                  >
                    {{ stepValue(block, col) < 0 ? 'خسارة' : 'ربح' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  ChevronLeftIcon,
  ChevronDoubleLeftIcon,
  ArrowUturnRightIcon,
  ArrowTopRightOnSquareIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
  Squares2X2Icon,
} from '@heroicons/vue/24/outline'
import IncomeStatementMatrixSection from './IncomeStatementMatrixSection.vue'
import { formatAmount } from './financialFormat'

const props = defineProps({
  // استجابة /reports/income-statement/by-cost-center
  data: { type: Object, required: true },
  // شكل كل قسم: { [key]: { icon, accent } }
  sectionMeta: { type: Object, default: () => ({}) },
  level: { type: Number, required: true },
  levelVersion: { type: Number, default: 0 },
  search: { type: String, default: '' },
  // (acc, column) => وجهة كشف الحساب أو null
  linkTo: { type: Function, default: null },
})

const emit = defineEmits(['drill', 'open-center'])

const columns = computed(() => props.data.columns || [])

const visibleSection = (key) =>
  (props.data.sections || []).find((s) => s.key === key && s.accounts.length) || null

// نفس منطق القائمة متعددة المراحل: الأقسام الفارغة تختفي، والسطر المرحلي يظهر فقط إذا أضاف معلومة
const blocks = computed(() => {
  const out = []
  const pushSection = (key) => {
    const section = visibleSection(key)
    if (section) out.push({ type: 'section', key, section })
  }

  const hasCostOfSales = Boolean(visibleSection('cost_of_sales'))

  pushSection('operating_revenue')
  pushSection('cost_of_sales')
  if (hasCostOfSales) {
    out.push({
      type: 'step',
      key: 'gross_profit',
      label: 'مجمل الربح',
      formula: 'الإيرادات التشغيلية − تكلفة المبيعات',
      field: 'gross_profit',
    })
  }

  pushSection('operating_expense')
  const hasOther = Boolean(visibleSection('other_revenue') || visibleSection('other_expense'))
  if (visibleSection('operating_expense') && hasOther) {
    out.push({
      type: 'step',
      key: 'operating_profit',
      label: 'الربح التشغيلي',
      formula: hasCostOfSales ? 'مجمل الربح − المصروفات التشغيلية' : 'الإيرادات التشغيلية − المصروفات التشغيلية',
      field: 'operating_profit',
    })
  }

  pushSection('other_revenue')
  pushSection('other_expense')

  out.push({
    type: 'step',
    key: 'net_profit',
    final: true,
    label: 'صافي الربح / (الخسارة)',
    formula: 'إجمالي الإيرادات − إجمالي المصروفات',
    field: 'net_profit',
  })

  return out
})

const stepValue = (block, col) => Number(props.data.summary?.[col.key]?.[block.field] || 0)
</script>
