<!-- src/modules/accounting/views/reports/components/FinancialStatementSection.vue -->
<!-- قسم من قائمة مالية (أصول، خصوم، إيرادات تشغيلية...) كشجرة حسابات بالمستويات مع إجمالي القسم.
     المستوى والبحث يأتيان من الصفحة لتتحكم في كل الأقسام معاً، وفتح/إغلاق الفروع خاص بكل قسم. -->
<template>
  <section :style="{ '--accent-rgb': accent }">
    <!-- ترويسة القسم -->
    <div
      class="flex items-center justify-between gap-3 px-4 py-3 border-b border-surface-border bg-surface-ground/40"
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <div class="dashboard-icon-gem flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
          <component :is="icon" v-if="icon" class="h-4 w-4 drop-shadow-sm" stroke-width="2" />
        </div>
        <h2 class="text-sm md:text-base font-black text-text-primary truncate">{{ title }}</h2>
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
      <span v-if="subtitle" class="text-[11px] font-semibold text-text-muted whitespace-nowrap">
        {{ subtitle }}
      </span>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-right table-fixed">
        <colgroup>
          <col />
          <col class="w-40" />
          <col v-if="showPercent" class="w-24" />
        </colgroup>
        <tbody>
          <tr v-if="!visibleRows.length && !$slots.extra">
            <td :colspan="columns" class="p-6 text-center text-xs text-text-muted font-bold">
              {{ isSearching ? 'لا توجد حسابات مطابقة للبحث في هذا القسم.' : emptyText }}
            </td>
          </tr>

          <tr
            v-for="acc in visibleRows"
            :key="acc.id"
            @click="toggle(acc)"
            class="invoice-row-3d invoice-row-filled"
            :class="[rowDepthClass(acc), rowBackgroundClass(acc), { 'cursor-pointer': hasChildren(acc) }]"
          >
            <td class="py-2.5 pl-3" :style="{ paddingRight: `${((acc.depth || 1) - 1) * 1.5 + 1}rem` }">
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

                <!-- الحساب التفصيلي (بلا أبناء) يفتح كشف حسابه -->
                <RouterLink
                  v-if="acc.is_transactional && !hasChildren(acc) && linkTo && linkTo(acc)"
                  :to="linkTo(acc)"
                  @click.stop
                  class="group inline-flex items-center gap-1.5 min-w-0 hover:text-primary transition-colors"
                  :title="linkTitle"
                >
                  <span class="truncate group-hover:underline underline-offset-4">{{ acc.name }}</span>
                  <ArrowTopRightOnSquareIcon
                    class="no-print w-3.5 h-3.5 shrink-0 text-text-muted group-hover:text-primary"
                  />
                </RouterLink>
                <span v-else class="truncate">{{ acc.name }}</span>
              </div>
            </td>

            <td class="px-4 py-2.5 text-sm font-mono tabular-nums text-left" dir="ltr">
              <span :class="acc.balance < 0 ? 'text-rose-700 dark:text-rose-300' : ''">
                {{ formatAmount(acc.balance) }}
              </span>
            </td>

            <td
              v-if="showPercent"
              class="px-3 py-2.5 text-xs font-mono tabular-nums text-left text-text-muted"
              dir="ltr"
            >
              {{ formatPercent(acc.balance) }}
            </td>
          </tr>

          <!-- أسطر إضافية من الصفحة (مثل أرباح الفترة في حقوق الملكية) -->
          <slot name="extra" :columns="columns" />
        </tbody>

        <tfoot>
          <tr class="border-t-2" :style="{ borderTopColor: `rgba(${accent}, 0.45)` }">
            <td class="px-4 py-3 text-sm font-black text-text-primary">{{ totalLabel }}</td>
            <td
              class="px-4 py-3 text-sm font-mono tabular-nums font-black text-left"
              :class="total < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-text-primary'"
              :style="{ backgroundColor: `rgba(${accent}, 0.1)` }"
              dir="ltr"
            >
              {{ formatAmount(total) }}
            </td>
            <td
              v-if="showPercent"
              class="px-3 py-3 text-xs font-mono tabular-nums font-black text-left text-text-secondary"
              :style="{ backgroundColor: `rgba(${accent}, 0.1)` }"
              dir="ltr"
            >
              {{ formatPercent(total) }}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  </section>
</template>

<script setup>
import { computed, toRef } from 'vue'
import { ChevronLeftIcon, ArrowTopRightOnSquareIcon } from '@heroicons/vue/24/outline'
import { useAccountTree } from '../composables/useAccountTree'
import { formatAmount, formatPercentOf } from './financialFormat'

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  icon: { type: [Object, Function], default: null },
  // لون القسم بصيغة "R, G, B"
  accent: { type: String, default: 'var(--primary-rgb)' },
  // '+' أو '-' لإظهار أثر القسم في القائمة متعددة المراحل
  sign: { type: String, default: '' },
  // حسابات القسم بالترتيب الشجري: id, parent_id, depth, code, name, is_transactional, balance
  accounts: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
  totalLabel: { type: String, required: true },
  // المستوى المختار في الصفحة ورقم إصداره (يزيد مع كل اختيار لإلغاء الفتح اليدوي)
  level: { type: Number, required: true },
  levelVersion: { type: Number, default: 0 },
  search: { type: String, default: '' },
  // (acc) => وجهة كشف الحساب أو null
  linkTo: { type: Function, default: null },
  linkTitle: { type: String, default: 'عرض كشف حساب هذا الحساب' },
  // أساس عمود النسبة (مثل الإيرادات التشغيلية)؛ صفر يخفي العمود
  percentBase: { type: Number, default: 0 },
  emptyText: { type: String, default: 'لا توجد أرصدة في هذا القسم.' },
})

const { isSearching, visibleRows, hasChildren, isExpanded, isMatch, isRoot, toggle } = useAccountTree(
  toRef(props, 'accounts'),
  { level: toRef(props, 'level'), version: toRef(props, 'levelVersion'), search: toRef(props, 'search') },
)

const showPercent = computed(() => props.percentBase > 0)
const columns = computed(() => (showPercent.value ? 3 : 2))

const formatPercent = (value) => formatPercentOf(value, props.percentBase)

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
