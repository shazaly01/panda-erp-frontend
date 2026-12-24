<!-- src/modules/accounting/views/reports/components/IncomeStatementMatrixSection.vue -->
<!-- قسم من قائمة الدخل حسب مراكز التكلفة: شجرة حسابات القسم بالمستويات، ورصيد كل حساب في كل عمود (مركز / غير موزع / إجمالي).
     المستوى والبحث يأتيان من الصفحة لتتحكم في كل الأقسام معاً، وعرض الأعمدة ثابت ليتطابق مع ترويسة المصفوفة. -->
<template>
  <section :style="{ '--accent-rgb': accent }">
    <table class="w-full text-right table-fixed">
      <colgroup>
        <col class="w-72" />
        <col v-for="col in columns" :key="col.key" class="w-36" />
      </colgroup>

      <!-- ترويسة القسم -->
      <thead>
        <tr class="border-b border-surface-border bg-surface-ground/40">
          <th :colspan="columns.length + 1" class="px-4 py-3 font-normal">
            <div class="sticky right-4 inline-flex items-center gap-2.5">
              <div class="dashboard-icon-gem flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                <component :is="icon" v-if="icon" class="h-4 w-4 drop-shadow-sm" stroke-width="2" />
              </div>
              <h2 class="text-sm md:text-base font-black text-text-primary whitespace-nowrap">{{ title }}</h2>
              <span
                v-if="sign"
                class="text-[11px] font-black px-2 py-0.5 rounded-full border whitespace-nowrap"
                :class="
                  sign === '+'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                "
              >
                {{ sign === '+' ? 'يُضاف' : 'يُطرح' }}
              </span>
            </div>
          </th>
        </tr>
      </thead>

      <tbody>
        <tr v-if="!visibleRows.length">
          <td :colspan="columns.length + 1" class="p-6 text-center text-xs text-text-muted font-bold">
            {{ isSearching ? 'لا توجد حسابات مطابقة للبحث في هذا القسم.' : 'لا توجد أرصدة في هذا القسم.' }}
          </td>
        </tr>

        <tr
          v-for="acc in visibleRows"
          :key="acc.id"
          @click="toggle(acc)"
          class="invoice-row-3d invoice-row-filled"
          :class="[rowDepthClass(acc), rowBackgroundClass(acc), { 'cursor-pointer': hasChildren(acc) }]"
        >
          <td
            class="sticky right-0 z-[1] bg-surface-card py-2.5 pl-3 border-l border-surface-border"
            :style="{ paddingRight: `${((acc.depth || 1) - 1) * 1.25 + 1}rem` }"
          >
            <div class="flex items-center gap-2 min-w-0">
              <!-- سهم الفتح والإغلاق: زر حقيقي ليعمل بلوحة المفاتيح (Tab ثم Enter) -->
              <span class="w-5 shrink-0 flex justify-center">
                <button
                  v-if="hasChildren(acc)"
                  type="button"
                  @click.stop="toggle(acc)"
                  class="no-print rounded p-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  :title="isExpanded(acc) ? 'إغلاق الفرع' : 'فتح الفرع'"
                >
                  <ChevronLeftIcon
                    class="w-4 h-4 text-text-muted transition-transform duration-200"
                    :class="{ '-rotate-90 text-primary': isExpanded(acc) || isSearching }"
                    stroke-width="2.5"
                  />
                </button>
                <span v-else class="w-1.5 h-1.5 rounded-full bg-surface-border"></span>
              </span>

              <span
                class="font-mono text-xs px-1.5 py-0.5 rounded border shrink-0"
                :class="
                  isRoot(acc)
                    ? 'bg-primary/15 text-primary border-primary/30 font-black'
                    : 'bg-surface-ground text-text-muted border-surface-border font-bold'
                "
              >
                {{ acc.code }}
              </span>
              <span class="truncate" :title="acc.name">{{ acc.name }}</span>
            </div>
          </td>

          <td
            v-for="col in columns"
            :key="col.key"
            class="px-3 py-2.5 text-sm font-mono tabular-nums text-left"
            :class="columnCellClass(col)"
            dir="ltr"
          >
            <!-- الحساب التفصيلي يفتح كشف حسابه محصوراً في مركز العمود -->
            <RouterLink
              v-if="isAmount(acc.balances[col.key]) && acc.is_transactional && !hasChildren(acc) && linkTo && linkTo(acc, col)"
              :to="linkTo(acc, col)"
              @click.stop
              class="hover:text-primary hover:underline underline-offset-4 transition-colors"
              :class="acc.balances[col.key] < 0 ? 'text-rose-700 dark:text-rose-300' : ''"
              :title="linkTitle"
            >
              {{ formatAmount(acc.balances[col.key]) }}
            </RouterLink>
            <span
              v-else-if="isAmount(acc.balances[col.key])"
              :class="acc.balances[col.key] < 0 ? 'text-rose-700 dark:text-rose-300' : ''"
            >
              {{ formatAmount(acc.balances[col.key]) }}
            </span>
            <span v-else class="text-text-muted/50">-</span>
          </td>
        </tr>
      </tbody>

      <tfoot>
        <tr class="border-t-2" :style="{ borderTopColor: `rgba(${accent}, 0.45)` }">
          <td class="sticky right-0 z-[1] bg-surface-card px-4 py-3 text-sm font-black text-text-primary border-l border-surface-border">
            {{ totalLabel }}
          </td>
          <td
            v-for="col in columns"
            :key="col.key"
            class="px-3 py-3 text-sm font-mono tabular-nums font-black text-left"
            :class="(totals[col.key] || 0) < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-text-primary'"
            :style="{ backgroundColor: `rgba(${accent}, ${col.kind === 'total' ? 0.16 : 0.08})` }"
            dir="ltr"
          >
            {{ formatAmount(totals[col.key]) }}
          </td>
        </tr>
      </tfoot>
    </table>
  </section>
</template>

<script setup>
import { toRef } from 'vue'
import { ChevronLeftIcon } from '@heroicons/vue/24/outline'
import { useAccountTree } from '../composables/useAccountTree'
import { formatAmount } from './financialFormat'

const props = defineProps({
  title: { type: String, required: true },
  icon: { type: [Object, Function], default: null },
  // لون القسم بصيغة "R, G, B"
  accent: { type: String, default: 'var(--primary-rgb)' },
  // '+' أو '-' لإظهار أثر القسم في القائمة متعددة المراحل
  sign: { type: String, default: '' },
  // أعمدة المصفوفة كما يعيدها الخادم: key, kind, cost_center_id, name...
  columns: { type: Array, required: true },
  // حسابات القسم بالترتيب الشجري: id, parent_id, depth, code, name, is_transactional, balances{key: amount}
  accounts: { type: Array, default: () => [] },
  // إجمالي القسم لكل عمود {key: amount}
  totals: { type: Object, default: () => ({}) },
  totalLabel: { type: String, required: true },
  level: { type: Number, required: true },
  levelVersion: { type: Number, default: 0 },
  search: { type: String, default: '' },
  // (acc, column) => وجهة كشف الحساب أو null
  linkTo: { type: Function, default: null },
  linkTitle: { type: String, default: 'عرض كشف حساب هذا الحساب لهذا المركز ولنفس الفترة' },
})

const { isSearching, visibleRows, hasChildren, isExpanded, isMatch, isRoot, toggle } = useAccountTree(
  toRef(props, 'accounts'),
  { level: toRef(props, 'level'), version: toRef(props, 'levelVersion'), search: toRef(props, 'search') },
)

const isAmount = (value) => Math.abs(Number(value || 0)) >= 0.005

// تمييز عمود غير الموزع (تنبيه) وعمود الإجمالي
const columnCellClass = (col) => {
  if (col.kind === 'total') return 'bg-primary/5 font-bold'
  if (col.kind === 'unassigned') return 'bg-amber-500/5'
  return ''
}

// تمييز بصري لكل مستوى: الجذور أبرز، ثم الحسابات الرئيسية، ثم التفصيلية
const rowDepthClass = (acc) => {
  if (isRoot(acc)) return 'text-sm font-black text-text-primary'
  if (hasChildren(acc)) return 'text-sm font-extrabold text-text-primary'
  return 'text-sm font-medium text-text-secondary'
}

const rowBackgroundClass = (acc) => {
  if (isSearching.value && isMatch(acc)) return '!bg-amber-500/10'
  if (isRoot(acc)) return '!bg-primary/5'
  return ''
}
</script>

<style scoped>
@media print {
  .no-print {
    display: none !important;
  }
  * {
    color: black !important;
  }
  td {
    border-bottom: 1px solid #ddd;
  }
}
</style>
