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
          <CalculatorIcon class="h-6 w-6 drop-shadow-sm" stroke-width="2" />
        </div>
        <div>
          <h1 class="text-xl md:text-2xl font-black text-text-primary">كشف حساب تفصيلي</h1>
          <p class="text-xs md:text-sm text-text-muted mt-0.5 font-medium">
            عرض وتحليل حركات الأستاذ العام والأرصدة التراكمية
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
          طباعة التقرير
        </button>
      </div>
    </div>

    <!-- صندوق البحث والفلاتر -->
    <div
      class="no-print bg-surface-header/60 p-4 rounded-xl border border-surface-border border-t-4 border-t-primary shadow-xs transition-all duration-200"
    >
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
        <div class="lg:col-span-3">
          <label class="block text-xs font-bold text-text-secondary mb-1.5 flex items-center gap-1.5">
            <MagnifyingGlassIcon class="w-4 h-4 text-primary" />
            البحث عن حساب أو عميل أو مورد أو موظف
          </label>
          <AccountPartySearchGrid
            context="statement"
            :allowed-types="['account', 'partner', 'employee', 'member']"
            placeholder="ابحث بالاسم أو الكود أو الهاتف..."
            @select="onTargetSelected"
          />
        </div>

        <div class="lg:col-span-2">
          <label class="block text-xs font-bold text-text-secondary mb-1.5">من تاريخ</label>
          <input
            type="date"
            v-model="filters.from_date"
            @change="loadIfAccountSelected"
            class="block w-full h-[42px] px-3 rounded-lg bg-surface-card border border-surface-border text-text-primary text-sm font-bold shadow-2xs hover:border-primary/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <div class="lg:col-span-2">
          <label class="block text-xs font-bold text-text-secondary mb-1.5">إلى تاريخ</label>
          <input
            type="date"
            v-model="filters.to_date"
            @change="loadIfAccountSelected"
            class="block w-full h-[42px] px-3 rounded-lg bg-surface-card border border-surface-border text-text-primary text-sm font-bold shadow-2xs hover:border-primary/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <!-- مركز التكلفة: المركز المختار يشمل كل المراكز التابعة له (مطابقاً لقائمة الدخل) -->
        <div class="lg:col-span-2">
          <label for="statement-cost-center" class="block text-xs font-bold text-text-secondary mb-1.5">
            مركز التكلفة
          </label>
          <select
            id="statement-cost-center"
            v-model="costCenterScope"
            @change="loadIfAccountSelected"
            class="block w-full h-[42px] px-3 rounded-lg bg-surface-card border border-surface-border text-text-primary text-sm font-bold shadow-2xs hover:border-primary/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          >
            <option :value="null">كل المراكز</option>
            <option :value="COST_CENTER_NONE">بدون مركز تكلفة</option>
            <option v-for="cc in costCenterOptions" :key="cc.id" :value="cc.id">
              {{ '\u00A0\u00A0'.repeat(cc.depth - 1) }}{{ cc.code }} - {{ cc.name }}
            </option>
          </select>
        </div>

        <div class="lg:col-span-2">
          <label
            class="h-[42px] flex items-center gap-2.5 px-3 rounded-lg bg-surface-card border border-surface-border cursor-pointer group hover:border-primary/70 transition-all"
          >
            <input
              type="checkbox"
              v-model="filters.include_drafts"
              @change="loadIfAccountSelected"
              class="w-4 h-4 accent-primary cursor-pointer"
            />
            <span class="text-xs font-bold text-text-secondary group-hover:text-text-primary leading-tight">
              تضمين المسودات
              <span class="block text-[10px] text-text-muted font-medium">لأغراض المراجعة</span>
            </span>
          </label>
        </div>

        <div class="lg:col-span-1">
          <button
            @click="loadReport"
            :disabled="loading || !selectedAccount"
            title="تحديث الكشف"
            class="w-full h-[42px] bg-primary text-white rounded-lg text-sm font-black transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowPathIcon v-if="loading" class="w-5 h-5 animate-spin" />
            <ChartBarIcon v-else class="w-5 h-5" />
            <span class="lg:hidden xl:inline">تحديث</span>
          </button>
        </div>
      </div>

      <!-- الهدف المختار -->
      <div
        v-if="selectedAccount"
        class="mt-3 pt-3 border-t border-primary/15 flex flex-wrap items-center gap-2 text-xs font-bold"
      >
        <span class="px-2 py-0.5 rounded-md bg-primary/15 text-primary border border-primary/30">
          {{ targetTypeLabel }}
        </span>
        <span v-if="selectedAccount.code" class="font-mono text-text-muted" dir="ltr">
          {{ selectedAccount.code }}
        </span>
        <span class="text-sm text-text-primary font-black">{{ selectedAccount.name }}</span>
        <span
          v-if="reportData?.account_info?.nature"
          class="px-2 py-0.5 rounded-md bg-surface-ground border border-surface-border text-text-secondary"
        >
          طبيعته: {{ reportData.account_info.nature }}
        </span>
        <span
          v-if="costCenterScopeLabel"
          class="px-2 py-0.5 rounded-md bg-info/10 text-info border border-info/30"
        >
          مركز التكلفة: {{ costCenterScopeLabel }}
        </span>

        <!-- عميل ومورد في نفس الوقت: كشف مجمّع بالرصيد الصافي (مقاصة) -->
        <button
          v-if="['customer', 'supplier', 'partner'].includes(selectedAccount.statement_type)"
          type="button"
          @click="togglePartnerCombined"
          class="mr-auto px-3 py-1 rounded-lg border border-surface-border bg-surface-card text-text-secondary hover:text-primary hover:border-primary/50 transition-colors cursor-pointer"
        >
          {{
            selectedAccount.statement_type === 'partner'
              ? 'عرض الكشف المنفصل'
              : 'كشف مجمّع (عميل + مورد)'
          }}
        </button>
      </div>
    </div>

    <template v-if="reportData">
      <!-- بطاقات الملخص -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="الرصيد الافتتاحي"
          :value="reportData.summary.opening_balance"
          :hint="`قبل ${filters.from_date}`"
          :icon="BookOpenIcon"
          accent="14, 165, 233"
        />
        <SummaryCard
          title="حركات المدين"
          :value="reportData.summary.total_debit"
          :hint="`${debitCount} حركة مدينة`"
          :icon="ArrowTrendingUpIcon"
          accent="16, 185, 129"
          value-class="text-emerald-700 dark:text-emerald-300"
        />
        <SummaryCard
          title="حركات الدائن"
          :value="reportData.summary.total_credit"
          :hint="`${creditCount} حركة دائنة`"
          :icon="ArrowTrendingDownIcon"
          accent="244, 63, 94"
          value-class="text-rose-700 dark:text-rose-300"
        />
        <SummaryCard
          title="الرصيد الختامي"
          :value="reportData.summary.closing_balance"
          :hint="`حتى ${filters.to_date}`"
          :icon="ScaleIcon"
          accent="var(--primary-rgb)"
          value-class="text-primary"
          highlight
        />
      </div>

      <!-- حساب رئيسي بدفتر مساعد: المجموع = الموزّع على الأطراف + غير الموزّع -->
      <div
        v-if="reportData.subledger"
        class="no-print rounded-xl border border-surface-border bg-surface-section overflow-hidden"
      >
        <div class="relative z-10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30"
            >
              <UsersIcon class="h-5 w-5" />
            </span>
            <div class="text-sm font-bold text-text-secondary leading-relaxed">
              حساب رئيسي ({{ reportData.subledger.type_label }}) — رصيده موزّع على الأطراف:
              <span class="font-mono font-black text-emerald-700 dark:text-emerald-300 mx-1" dir="ltr">
                {{ formatNumber(reportData.subledger.assigned_balance) }}
              </span>
              <template v-if="Math.abs(reportData.subledger.unassigned_balance) >= 0.01">
                وغير موزّع:
                <span class="font-mono font-black text-amber-700 dark:text-amber-300 mx-1" dir="ltr">
                  {{ formatNumber(reportData.subledger.unassigned_balance) }}
                </span>
              </template>
            </div>
          </div>
          <button
            type="button"
            @click="toggleSubledgerBalances"
            class="px-4 py-2 rounded-lg border border-surface-border bg-surface-card text-text-primary hover:text-primary hover:border-primary/60 transition-all text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0"
          >
            <ArrowPathIcon v-if="subledgerLoading" class="w-4 h-4 animate-spin" />
            {{ subledgerBalances ? 'إخفاء أرصدة الأطراف' : 'عرض أرصدة الأطراف' }}
          </button>
        </div>

        <div v-if="subledgerBalances" class="relative z-10 max-h-96 overflow-y-auto">
          <table class="w-full text-right">
            <thead class="invoice-thead-3d sticky top-0 z-10">
              <tr>
                <th class="px-4 py-3 text-xs font-extrabold">الكود</th>
                <th class="px-4 py-3 text-xs font-extrabold">الطرف</th>
                <th class="px-4 py-3 text-xs font-extrabold text-left">مدين</th>
                <th class="px-4 py-3 text-xs font-extrabold text-left">دائن</th>
                <th class="px-4 py-3 text-xs font-extrabold text-left">الرصيد</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-surface-border/70 bg-surface-section">
              <tr v-if="!subledgerBalances.parties.length">
                <td colspan="5" class="p-5 text-center text-sm text-text-muted font-bold">
                  لا توجد أرصدة مفتوحة للأطراف حتى تاريخ نهاية الكشف.
                </td>
              </tr>
              <tr
                v-for="party in subledgerBalances.parties"
                :key="`${party.party_type}-${party.party_id}`"
                @click="openPartyStatement(party)"
                class="hover:bg-primary/5 transition-colors cursor-pointer"
                title="انقر لعرض كشف حساب الطرف"
              >
                <td class="px-4 py-3 text-sm font-mono text-text-muted">{{ party.code }}</td>
                <td class="px-4 py-3 text-sm font-bold text-primary">{{ party.name }}</td>
                <td
                  class="px-4 py-3 text-sm font-mono tabular-nums text-emerald-700 dark:text-emerald-300 text-left"
                >
                  {{ formatNumber(party.total_debit) }}
                </td>
                <td
                  class="px-4 py-3 text-sm font-mono tabular-nums text-rose-700 dark:text-rose-300 text-left"
                >
                  {{ formatNumber(party.total_credit) }}
                </td>
                <td
                  class="px-4 py-3 text-sm font-mono tabular-nums font-black text-text-primary text-left"
                  dir="ltr"
                >
                  {{ formatNumber(party.balance) }}
                </td>
              </tr>
              <tr
                v-if="Math.abs(subledgerBalances.unassigned_balance) >= 0.01"
                class="bg-amber-500/10"
              >
                <td></td>
                <td colspan="3" class="px-4 py-3 text-sm font-bold text-amber-700 dark:text-amber-300">
                  أرصدة غير موزّعة على أطراف (قيود قديمة بدون طرف)
                </td>
                <td
                  class="px-4 py-3 text-sm font-mono tabular-nums font-black text-amber-700 dark:text-amber-300 text-left"
                  dir="ltr"
                >
                  {{ formatNumber(subledgerBalances.unassigned_balance) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- جدول الحركات -->
      <div
        class="invoice-stage-3d rounded-2xl overflow-hidden transition-opacity"
        :class="{ 'opacity-60 pointer-events-none': loading }"
      >
        <div
          class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-surface-border"
        >
          <h2 class="text-sm font-black text-text-primary flex items-center gap-2">
            <span class="w-2 h-5 rounded-full bg-primary inline-block"></span>
            حركات الفترة
            <span class="text-xs font-bold text-text-muted">({{ statementRows.length }} حركة)</span>
          </h2>
          <div
            class="no-print hidden md:flex items-center gap-3 text-[11px] font-semibold text-text-muted"
          >
            <span class="flex items-center gap-1">
              <kbd :class="kbdClass">↑</kbd><kbd :class="kbdClass">↓</kbd> تنقل
            </span>
            <span class="flex items-center gap-1"><kbd :class="kbdClass">Enter</kbd> معاينة</span>
            <span class="flex items-center gap-1">
              <kbd :class="kbdClass">Ctrl</kbd> + ضغطة: تبويب جديد
            </span>
          </div>
        </div>

        <!-- التنقل بالأسهم ↑↓ بين الحركات و Enter لمعاينة المستند -->
        <div
          ref="tableRef"
          tabindex="0"
          @keydown="onTableKeydown"
          class="overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
        >
          <table class="w-full text-right">
            <thead class="invoice-thead-3d">
              <tr>
                <th class="px-4 py-3 text-xs font-extrabold whitespace-nowrap">التاريخ</th>
                <th class="px-4 py-3 text-xs font-extrabold">المستند</th>
                <th class="px-4 py-3 text-xs font-extrabold">البيان والشرح</th>
                <th v-if="isPartyStatement" class="px-4 py-3 text-xs font-extrabold">الحساب</th>
                <th class="px-4 py-3 text-xs font-extrabold">الحساب المقابل</th>
                <th class="px-4 py-3 text-xs font-extrabold text-left">مدين</th>
                <th class="px-4 py-3 text-xs font-extrabold text-left">دائن</th>
                <th class="px-4 py-3 text-xs font-extrabold text-left whitespace-nowrap">
                  الرصيد التراكمي
                </th>
              </tr>
            </thead>
            <tbody>
              <tr class="bg-surface-ground/60 border-b border-surface-border">
                <td
                  :colspan="isPartyStatement ? 5 : 4"
                  class="px-4 py-3 text-sm text-text-muted font-bold italic"
                >
                  رصيد أول المدة...
                </td>
                <td colspan="2"></td>
                <td
                  class="px-4 py-3 text-sm font-mono tabular-nums font-black text-text-secondary text-left bg-primary/5"
                  dir="ltr"
                >
                  {{ formatNumber(reportData.summary.opening_balance) }}
                </td>
              </tr>

              <tr v-if="!statementRows.length">
                <td
                  :colspan="isPartyStatement ? 8 : 7"
                  class="p-8 text-center text-sm text-text-muted font-bold bg-surface-section"
                >
                  لا توجد حركات خلال هذه الفترة.
                </td>
              </tr>

              <tr
                v-for="({ tx, doc }, i) in statementRows"
                :key="i"
                :data-row-index="i"
                @click="activeIndex = i"
                class="invoice-row-3d invoice-row-filled"
                :class="{
                  'opacity-75': tx.status === 'draft',
                  '!bg-primary/10 shadow-[inset_-4px_0_0_0_rgb(var(--color-primary))]':
                    activeIndex === i,
                }"
              >
                <td class="px-4 py-3 text-sm text-text-muted font-mono whitespace-nowrap" dir="ltr">
                  {{ tx.date }}
                </td>
                <td class="px-4 py-3">
                  <div class="flex items-center gap-1.5">
                    <div class="flex flex-col items-start gap-0.5">
                      <!-- ضغطة: معاينة المستند | Ctrl + ضغطة أو الزر الأوسط: فتح شاشته في تبويب جديد -->
                      <a
                        :href="doc.href"
                        @click="onDocumentClick($event, i)"
                        class="group inline-flex items-center gap-2 rounded-lg px-1.5 py-1 -mx-1.5 hover:bg-primary/10 transition-colors whitespace-nowrap cursor-pointer"
                        title="انقر لمعاينة المستند"
                      >
                        <span
                          class="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                          :class="DOCUMENT_BADGE_CLASSES[doc.type] || DOCUMENT_BADGE_CLASSES.journal_entry"
                        >
                          {{ doc.label }}
                        </span>
                        <span
                          class="font-mono font-bold text-sm text-primary group-hover:underline underline-offset-4"
                        >
                          {{ doc.number }}
                        </span>
                      </a>
                      <span
                        v-if="doc.number !== tx.entry_number"
                        class="text-[10px] text-text-muted font-mono"
                      >
                        قيد #{{ tx.entry_number }}
                      </span>
                    </div>

                    <RouterLink
                      v-if="doc.to"
                      :to="doc.to"
                      class="p-1.5 rounded-lg text-text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                      title="فتح شاشة المستند"
                    >
                      <ArrowTopRightOnSquareIcon class="w-4 h-4" />
                    </RouterLink>

                    <span
                      v-if="tx.status === 'draft'"
                      class="text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full whitespace-nowrap"
                    >
                      مسودة
                    </span>
                  </div>
                </td>
                <td class="px-4 py-3 text-sm font-medium text-text-primary min-w-[220px]">
                  {{ tx.description }}
                </td>
                <td v-if="isPartyStatement" class="px-4 py-3 text-xs text-text-secondary whitespace-nowrap">
                  <span class="font-mono text-text-muted">{{ tx.account_code }}</span>
                  {{ tx.account_name }}
                </td>
                <td class="px-4 py-3 text-sm text-text-secondary">{{ tx.opposite_account }}</td>
                <td
                  class="px-4 py-3 text-sm font-mono tabular-nums font-bold text-left"
                  :class="tx.debit > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-text-muted/60'"
                >
                  {{ tx.debit > 0 ? formatNumber(tx.debit) : '-' }}
                </td>
                <td
                  class="px-4 py-3 text-sm font-mono tabular-nums font-bold text-left"
                  :class="tx.credit > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-text-muted/60'"
                >
                  {{ tx.credit > 0 ? formatNumber(tx.credit) : '-' }}
                </td>
                <td
                  class="px-4 py-3 text-sm font-mono tabular-nums font-black text-left bg-primary/5"
                  :class="tx.balance < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-text-primary'"
                  dir="ltr"
                >
                  {{ formatNumber(tx.balance) }}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="bg-surface-ground/70 border-t-2 border-primary/40">
                <td
                  :colspan="isPartyStatement ? 5 : 4"
                  class="px-4 py-3.5 text-sm font-black text-text-primary"
                >
                  إجماليات الفترة والرصيد الختامي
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
                  class="px-4 py-3.5 text-base font-mono tabular-nums font-black text-primary text-left bg-primary/10"
                  dir="ltr"
                >
                  {{ formatNumber(reportData.summary.closing_balance) }}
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
      <span class="text-xs text-text-muted font-bold">جاري استخراج كشف الحساب...</span>
    </div>

    <!-- الحالة الفارغة -->
    <div
      v-else
      class="py-24 px-6 flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed border-surface-border bg-surface-section/60"
    >
      <div
        class="dashboard-icon-gem flex h-16 w-16 items-center justify-center rounded-2xl mb-4"
      >
        <DocumentMagnifyingGlassIcon class="h-8 w-8 drop-shadow-sm" stroke-width="1.8" />
      </div>
      <p class="text-text-primary font-black">ابدأ باختيار الحساب</p>
      <p class="text-text-muted text-sm font-medium mt-1">
        ابحث عن حساب مالي أو عميل أو مورد أو موظف لعرض كشف الحساب التلقائي
      </p>
    </div>

    <StatementDocumentPreview ref="documentPreview" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { useCostCenterStore } from '@/modules/accounting/stores/costCenterStore'
import reportingService from '@/modules/accounting/services/reporting.service'
import AccountPartySearchGrid from '@/components/ui/AccountPartySearchGrid.vue'
import SummaryCard from './components/SummaryCard.vue'
import StatementDocumentPreview from './components/StatementDocumentPreview.vue'
import { resolveStatementDocument } from './components/statementDocuments'
import {
  PrinterIcon,
  MagnifyingGlassIcon,
  ArrowPathIcon,
  DocumentMagnifyingGlassIcon,
  CalculatorIcon,
  ChartBarIcon,
  ArrowTopRightOnSquareIcon,
  BookOpenIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ScaleIcon,
  UsersIcon,
} from '@heroicons/vue/24/outline'

const route = useRoute()
const router = useRouter()

// أنواع الكشف المدعومة من الباك إند (target_type)
const TARGET_TYPE_LABELS = {
  account: 'حساب',
  box: 'خزينة',
  bank: 'حساب بنكي',
  customer: 'عميل',
  supplier: 'مورد',
  partner: 'عميل + مورد (صافي)',
  employee: 'موظف (سلف وعهد)',
  member: 'مساهم (أسهمه وأرباحه)',
}

// دور الحساب الرئيسي ← نوع كشف الطرف التابع له
const ROLE_STATEMENT_TYPES = {
  receivable: 'customer',
  payable: 'supplier',
  employee_advance: 'employee',
}

// ألوان شارات أنواع المستندات في عمود "المستند"
const DOCUMENT_BADGE_CLASSES = {
  journal_entry: 'bg-slate-500/10 text-slate-700 dark:text-slate-200 border-slate-500/30',
  receipt_voucher: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  payment_voucher: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30',
  sales_invoice: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30',
  sales_return: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
  purchase_bill: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/30',
  purchase_return: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
  payroll_batch: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/30',
}

const kbdClass =
  'px-1.5 py-0.5 rounded border border-surface-border bg-surface-card font-mono text-[10px] text-text-secondary shadow-2xs'

// 1. Data State
const loading = ref(false)
const reportData = ref(null)
// الهدف المختار: { statement_type, statement_id, code, name, base_type }
const selectedAccount = ref(null)
const subledgerBalances = ref(null)
const subledgerLoading = ref(false)

const targetTypeLabel = computed(
  () => TARGET_TYPE_LABELS[selectedAccount.value?.statement_type] || 'حساب',
)
const isPartyStatement = computed(() => Boolean(reportData.value?.party_info))

const debitCount = computed(
  () => (reportData.value?.transactions || []).filter((tx) => tx.debit > 0).length,
)
const creditCount = computed(
  () => (reportData.value?.transactions || []).filter((tx) => tx.credit > 0).length,
)

const filters = reactive({
  from_date: route.query.from_date || new Date().toISOString().substr(0, 7) + '-01',
  to_date: route.query.to_date || new Date().toISOString().substr(0, 10),
  include_drafts: route.query.include_drafts === 'true', // [جديد] قراءة الفلتر من الرابط
})

// نطاق مركز التكلفة: null = كل المراكز، COST_CENTER_NONE = السطور بلا مركز، رقم = المركز وتوابعه
// (يُقرأ من الرابط ليطابق خلية قائمة الدخل حسب مراكز التكلفة التي فُتح منها الكشف)
const COST_CENTER_NONE = 'none'
const costCenterStore = useCostCenterStore()
const costCenterScope = ref(
  route.query.without_cost_center === 'true'
    ? COST_CENTER_NONE
    : route.query.cost_center_id
      ? Number(route.query.cost_center_id)
      : null,
)

const costCenterOptions = computed(() => {
  const out = []
  const walk = (nodes, depth) =>
    (nodes || []).forEach((node) => {
      out.push({ id: node.id, code: node.code, name: node.name, depth })
      walk(node.children, depth + 1)
    })
  walk(costCenterStore.costCenterTree, 1)
  return out
})

const selectedCostCenterName = computed(() => {
  if (!costCenterScope.value || costCenterScope.value === COST_CENTER_NONE) return ''
  const cc = costCenterOptions.value.find((c) => c.id === costCenterScope.value)
  return cc ? `${cc.code} - ${cc.name}` : `#${costCenterScope.value}`
})

const costCenterScopeLabel = computed(() => {
  if (costCenterScope.value === COST_CENTER_NONE) return 'بدون مركز تكلفة'
  return selectedCostCenterName.value ? `${selectedCostCenterName.value} (شامل التابعة)` : ''
})

// معاملات مركز التكلفة: للرابط بصيغة نصية، وللباك إند بصيغة 1 / رقم
const costCenterQuery = () =>
  costCenterScope.value === COST_CENTER_NONE
    ? { without_cost_center: 'true' }
    : costCenterScope.value
      ? { cost_center_id: String(costCenterScope.value) }
      : {}

const costCenterParams = () =>
  costCenterScope.value === COST_CENTER_NONE
    ? { without_cost_center: 1 }
    : costCenterScope.value
      ? { cost_center_id: costCenterScope.value }
      : {}

// 2. Search Logic: محرك البحث الموحد يعيد لكل نتيجة نوع الكشف ومعرّفه مباشرة
const onTargetSelected = (item) => {
  if (!item?.statement_type || !item?.statement_id) {
    alert(item?.disabled_reason || 'لا يمكن استخراج كشف حساب لهذا العنصر.')
    return
  }

  selectTarget({
    statement_type: item.statement_type,
    statement_id: item.statement_id,
    code: item.code,
    name: item.name,
  })
}

const selectTarget = (target) => {
  selectedAccount.value = { ...target, base_type: target.base_type || target.statement_type }
  subledgerBalances.value = null
  loadReport()
}

// التبديل بين كشف العميل/المورد المنفصل والكشف المجمّع بالرصيد الصافي لنفس الشريك
const togglePartnerCombined = () => {
  const target = selectedAccount.value
  if (!target) return

  const isCombined = target.statement_type === 'partner'
  selectedAccount.value = {
    ...target,
    statement_type: isCombined ? (target.base_type === 'partner' ? 'customer' : target.base_type) : 'partner',
  }
  loadReport()
}

// عرض أرصدة أطراف الحساب الرئيسي (ميزان مراجعة الدفتر المساعد) حتى تاريخ نهاية الكشف
const toggleSubledgerBalances = async () => {
  if (subledgerBalances.value) {
    subledgerBalances.value = null
    return
  }

  const role = reportData.value?.subledger?.type
  if (!role) return

  subledgerLoading.value = true
  try {
    const response = await reportingService.getSubledgerBalances({
      role,
      as_of: filters.to_date,
      hide_zero: 1,
    })
    subledgerBalances.value = response.data.data
  } catch (err) {
    alert(err.response?.data?.message || 'تعذر جلب أرصدة الأطراف')
  } finally {
    subledgerLoading.value = false
  }
}

const openPartyStatement = (party) => {
  const statementType = ROLE_STATEMENT_TYPES[subledgerBalances.value?.role]
  if (!statementType) return

  selectTarget({
    statement_type: statementType,
    statement_id: party.party_id,
    code: party.code,
    name: party.name,
  })
}

// 3. Load Data Functions

const loadIfAccountSelected = () => {
  // في حال تغيير التواريخ أو مربع المسودات، يتم التحديث إن كان هناك حساب محدد مسبقاً
  if (selectedAccount.value) {
    loadReport()
  }
}

const loadReport = async () => {
  if (!selectedAccount.value) return

  loading.value = true
  subledgerBalances.value = null
  router.push({
    query: {
      ...filters,
      target_id: selectedAccount.value.statement_id,
      target_type: selectedAccount.value.statement_type,
      include_drafts: filters.include_drafts,
      ...costCenterQuery(),
    },
  })

  try {
    const params = {
      ...filters,
      target_type: selectedAccount.value.statement_type,
      target_id: selectedAccount.value.statement_id,
      // التحويل الصريح لرقم 1 أو 0 ليتوافق مع لارافل
      include_drafts: filters.include_drafts ? 1 : 0,
      ...costCenterParams(),
    }

    const response = await reportingService.getAccountStatement(params)
    reportData.value = response.data.data

    // عند الفتح من رابط مباشر لا نعرف الاسم والكود مسبقاً، فنأخذهما من الكشف نفسه
    const info = reportData.value?.account_info
    if (info && (!selectedAccount.value.name || !selectedAccount.value.code)) {
      selectedAccount.value = {
        ...selectedAccount.value,
        name: selectedAccount.value.name || info.name,
        code: selectedAccount.value.code || info.code,
      }
    }
  } catch (err) {
    alert(err.response?.data?.message || 'حدث خطأ أثناء استخراج البيانات')
  } finally {
    loading.value = false
  }
}

// دالة فتح صفحة الطباعة المستقلة ثنائية اللغة
const printReport = () => {
  if (!selectedAccount.value || !reportData.value) return

  const payload = {
    account: {
      id: selectedAccount.value.statement_id,
      name: reportData.value.party_info?.role_label
        ? `${selectedAccount.value.name} (${reportData.value.party_info.role_label})`
        : selectedAccount.value.name,
      code: selectedAccount.value.code,
    },
    filters: {
      from_date: filters.from_date,
      to_date: filters.to_date,
      include_drafts: Boolean(filters.include_drafts),
      without_cost_center: costCenterScope.value === COST_CENTER_NONE,
      cost_center_name: selectedCostCenterName.value,
    },
    reportData: reportData.value,
  }

  sessionStorage.setItem('printAccountStatementPayload', JSON.stringify(payload))

  const routeData = router.resolve({ name: 'account-statement.print' })
  window.open(routeData.href, '_blank')
}

// فتح الكشف تلقائياً من رابط مباشر لأي نوع (حساب، خزينة، بنك، عميل، مورد، موظف)
onMounted(() => {
  if (costCenterStore.costCenters.length === 0) {
    costCenterStore.fetchCostCenters({ per_page: 500 }).catch(() => {})
  }

  const { target_id: targetId, target_type: targetType } = route.query

  if (targetId && TARGET_TYPE_LABELS[targetType]) {
    selectedAccount.value = {
      statement_type: targetType,
      statement_id: Number(targetId),
      base_type: targetType,
      code: '',
      name: '',
    }
    loadReport()
  }
})

// 4. فتح المستندات المصدرية من الكشف (معاينة بضغطة، وشاشة المستند عبر الأيقونة أو تبويب جديد)
const authStore = useAuthStore()
const documentPreview = ref(null)
const tableRef = ref(null)
const activeIndex = ref(-1)

const statementRows = computed(() =>
  (reportData.value?.transactions || []).map((tx) => {
    const doc = resolveStatementDocument(tx, { router, authStore })
    return { tx, doc: { ...doc, href: doc.to ? router.resolve(doc.to).href : undefined } }
  }),
)

// كشف جديد: إلغاء تحديد السطر السابق
watch(reportData, () => {
  activeIndex.value = -1
})

const openDocumentPreview = (index) => {
  const row = statementRows.value[index]
  if (row) documentPreview.value?.open(row.doc)
}

const onDocumentClick = (event, index) => {
  // ترك Ctrl/Shift + ضغطة للمتصفح ليفتح شاشة المستند في تبويب أو نافذة جديدة
  if (statementRows.value[index]?.doc.href && (event.ctrlKey || event.metaKey || event.shiftKey)) {
    return
  }

  event.preventDefault()
  activeIndex.value = index
  openDocumentPreview(index)
}

const onTableKeydown = (event) => {
  if (documentPreview.value?.isOpen) return

  const count = statementRows.value.length
  if (!count) return

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const step = event.key === 'ArrowDown' ? 1 : -1
    activeIndex.value =
      activeIndex.value < 0
        ? step > 0
          ? 0
          : count - 1
        : Math.min(count - 1, Math.max(0, activeIndex.value + step))

    nextTick(() => {
      tableRef.value
        ?.querySelector(`[data-row-index="${activeIndex.value}"]`)
        ?.scrollIntoView({ block: 'nearest' })
    })
  } else if (event.key === 'Enter' && event.target === event.currentTarget && activeIndex.value >= 0) {
    // Enter على رابط داخل الجدول يتولاه الرابط نفسه
    event.preventDefault()
    openDocumentPreview(activeIndex.value)
  }
}

// بعد إغلاق المعاينة يعود التركيز للجدول لمتابعة المراجعة بالأسهم
watch(
  () => documentPreview.value?.isOpen,
  (isOpen, wasOpen) => {
    if (wasOpen && !isOpen) tableRef.value?.focus({ preventScroll: true })
  },
)

const formatNumber = (num) =>
  Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
</script>
