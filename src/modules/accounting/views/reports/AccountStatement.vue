<template>
  <div class="p-6 space-y-6 rtl text-right" dir="rtl">
    <div
      class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-xl"
    >
      <div>
        <h1 class="text-2xl font-black text-white flex items-center gap-2">
          <CalculatorIcon class="w-8 h-8 text-primary" />
          كشف حساب تفصيلي
        </h1>
        <p class="text-sm text-slate-400 mt-1 font-medium">
          عرض وتحليل حركات الأستاذ العام والأرصدة التراكمية
        </p>
      </div>
      <div v-if="reportData" class="no-print">
        <button
          type="button"
          @click="printReport"
          class="px-6 py-2.5 bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-all font-bold border border-slate-700 flex items-center gap-2 cursor-pointer"
        >
          <PrinterIcon class="w-5 h-5" />
          طباعة التقرير
        </button>
      </div>
    </div>

    <div
      class="bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden no-print"
    >
      <div class="bg-primary/5 border-b border-primary/20 p-6">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div class="lg:col-span-4">
            <label class="block text-sm font-bold text-primary mb-2 flex items-center gap-2">
              <MagnifyingGlassIcon class="w-5 h-5" />
              البحث عن حساب أو عميل أو مورد أو موظف
            </label>
            <AccountPartySearchGrid
              context="statement"
              :allowed-types="['account', 'partner', 'employee']"
              placeholder="ابحث بالاسم أو الكود أو الهاتف..."
              @select="onTargetSelected"
            />

            <div
              v-if="selectedAccount"
              class="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold"
            >
              <span class="px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                {{ targetTypeLabel }}
              </span>
              <span v-if="selectedAccount.code" class="font-mono text-slate-400">
                {{ selectedAccount.code }}
              </span>
              <span class="text-white">{{ selectedAccount.name }}</span>

              <!-- عميل ومورد في نفس الوقت: كشف مجمّع بالرصيد الصافي (مقاصة) -->
              <button
                v-if="['customer', 'supplier', 'partner'].includes(selectedAccount.statement_type)"
                type="button"
                @click="togglePartnerCombined"
                class="px-2 py-0.5 rounded border border-slate-700 text-slate-300 hover:text-white hover:border-primary transition-colors cursor-pointer"
              >
                {{
                  selectedAccount.statement_type === 'partner'
                    ? 'عرض الكشف المنفصل'
                    : 'كشف مجمّع (عميل + مورد)'
                }}
              </button>
            </div>
          </div>

          <div class="lg:col-span-2">
            <label class="block text-sm font-bold text-slate-400 mb-2">من تاريخ</label>
            <input
              type="date"
              v-model="filters.from_date"
              @change="loadIfAccountSelected"
              class="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold focus:ring-2 focus:ring-primary outline-none"
            />
          </div>

          <div class="lg:col-span-2">
            <label class="block text-sm font-bold text-slate-400 mb-2">إلى تاريخ</label>
            <input
              type="date"
              v-model="filters.to_date"
              @change="loadIfAccountSelected"
              class="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold focus:ring-2 focus:ring-primary outline-none"
            />
          </div>

          <div class="lg:col-span-2">
            <button
              @click="loadReport"
              :disabled="loading || !selectedAccount"
              class="w-full bg-primary text-slate-900 py-2.5 rounded-lg font-black hover:bg-primary/90 transition-all disabled:opacity-30 flex items-center justify-center gap-2"
            >
              <ArrowPathIcon v-if="loading" class="w-5 h-5 animate-spin" />
              <ChartBarIcon v-else class="w-5 h-5" />
              تحديث الكشف
            </button>
          </div>

          <div class="lg:col-span-2 flex flex-col justify-end pb-1">
            <label class="flex items-center gap-2 cursor-pointer group">
              <input
                type="checkbox"
                v-model="filters.include_drafts"
                @change="loadIfAccountSelected"
                class="w-5 h-5 text-primary bg-slate-800 border-slate-600 rounded focus:ring-primary focus:ring-2 cursor-pointer"
              />
              <span
                class="text-xs font-bold text-slate-300 group-hover:text-white transition-colors leading-tight"
              >
                تضمين المسودات<br />
                <span class="text-[10px] text-slate-500 font-normal">لأغراض المراجعة</span>
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>

    <template v-if="reportData">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SummaryCard
          title="الرصيد الافتتاحي"
          :value="reportData.summary.opening_balance"
          color="text-blue-400"
          bg="bg-blue-500/5"
          border="border-blue-500/20"
        />
        <SummaryCard
          title="حركات المدين"
          :value="reportData.summary.total_debit"
          color="text-emerald-400"
          bg="bg-emerald-500/5"
          border="border-emerald-500/20"
        />
        <SummaryCard
          title="حركات الدائن"
          :value="reportData.summary.total_credit"
          color="text-rose-400"
          bg="bg-rose-500/5"
          border="border-rose-500/20"
        />
        <SummaryCard
          title="الرصيد الختامي"
          :value="reportData.summary.closing_balance"
          color="text-white"
          bg="bg-primary"
          border="border-primary"
          is-dark
        />
      </div>

      <!-- حساب رئيسي بدفتر مساعد: المجموع = الموزّع على الأطراف + غير الموزّع -->
      <div
        v-if="reportData.subledger"
        class="bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden no-print"
      >
        <div class="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="text-sm font-bold text-slate-300">
            حساب رئيسي ({{ reportData.subledger.type_label }}) — رصيده موزّع على الأطراف:
            <span class="font-mono text-emerald-400 mx-1" dir="ltr">
              {{ formatNumber(reportData.subledger.assigned_balance) }}
            </span>
            <template v-if="Math.abs(reportData.subledger.unassigned_balance) >= 0.01">
              وغير موزّع:
              <span class="font-mono text-amber-400 mx-1" dir="ltr">
                {{ formatNumber(reportData.subledger.unassigned_balance) }}
              </span>
            </template>
          </div>
          <button
            type="button"
            @click="toggleSubledgerBalances"
            class="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-all text-xs font-bold border border-slate-700 flex items-center gap-2 cursor-pointer"
          >
            <ArrowPathIcon v-if="subledgerLoading" class="w-4 h-4 animate-spin" />
            {{ subledgerBalances ? 'إخفاء أرصدة الأطراف' : 'عرض أرصدة الأطراف' }}
          </button>
        </div>

        <div v-if="subledgerBalances" class="border-t border-slate-800 max-h-96 overflow-y-auto">
          <table class="w-full text-right">
            <thead class="bg-slate-800/50 border-b border-slate-700 sticky top-0">
              <tr>
                <th class="p-3 text-xs font-bold text-slate-400">الكود</th>
                <th class="p-3 text-xs font-bold text-slate-400">الطرف</th>
                <th class="p-3 text-xs font-bold text-slate-400 text-left">مدين</th>
                <th class="p-3 text-xs font-bold text-slate-400 text-left">دائن</th>
                <th class="p-3 text-xs font-bold text-slate-400 text-left">الرصيد</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800">
              <tr v-if="!subledgerBalances.parties.length">
                <td colspan="5" class="p-4 text-center text-sm text-slate-500 font-bold">
                  لا توجد أرصدة مفتوحة للأطراف حتى تاريخ نهاية الكشف.
                </td>
              </tr>
              <tr
                v-for="party in subledgerBalances.parties"
                :key="`${party.party_type}-${party.party_id}`"
                @click="openPartyStatement(party)"
                class="hover:bg-slate-800/40 transition-colors cursor-pointer"
                title="انقر لعرض كشف حساب الطرف"
              >
                <td class="p-3 text-sm font-mono text-slate-400">{{ party.code }}</td>
                <td class="p-3 text-sm font-bold text-primary">{{ party.name }}</td>
                <td class="p-3 text-sm text-emerald-400 text-left">{{ formatNumber(party.total_debit) }}</td>
                <td class="p-3 text-sm text-rose-400 text-left">{{ formatNumber(party.total_credit) }}</td>
                <td class="p-3 text-sm font-black text-white text-left" dir="ltr">
                  {{ formatNumber(party.balance) }}
                </td>
              </tr>
              <tr
                v-if="Math.abs(subledgerBalances.unassigned_balance) >= 0.01"
                class="bg-amber-500/5"
              >
                <td></td>
                <td colspan="3" class="p-3 text-sm font-bold text-amber-400">
                  أرصدة غير موزّعة على أطراف (قيود قديمة بدون طرف)
                </td>
                <td class="p-3 text-sm font-black text-amber-400 text-left" dir="ltr">
                  {{ formatNumber(subledgerBalances.unassigned_balance) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-right">
            <thead class="bg-slate-800/50 border-b border-slate-700">
              <tr>
                <th class="p-4 text-xs font-bold text-slate-400">التاريخ</th>
                <th class="p-4 text-xs font-bold text-slate-400">رقم القيد</th>
                <th class="p-4 text-xs font-bold text-slate-400">البيان والشرح</th>
                <th v-if="isPartyStatement" class="p-4 text-xs font-bold text-slate-400">الحساب</th>
                <th class="p-4 text-xs font-bold text-slate-400">الحساب المقابل</th>
                <th class="p-4 text-xs font-bold text-slate-400 text-left">مدين</th>
                <th class="p-4 text-xs font-bold text-slate-400 text-left">دائن</th>
                <th class="p-4 text-xs font-bold text-slate-400 text-left">الرصيد التراكمي</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800">
              <tr class="bg-slate-800/20 italic">
                <td :colspan="isPartyStatement ? 5 : 4" class="p-4 text-sm text-slate-500 font-bold">
                  رصيد أول المدة...
                </td>
                <td colspan="2"></td>
                <td class="p-4 text-sm font-black text-slate-300 text-left" dir="ltr">
                  {{ formatNumber(reportData.summary.opening_balance) }}
                </td>
              </tr>
              <tr
                v-for="(tx, i) in reportData.transactions"
                :key="i"
                class="hover:bg-slate-800/40 transition-colors"
                :class="{ 'opacity-75': tx.status === 'draft' }"
              >
                <td class="p-4 text-sm text-slate-400 font-mono">{{ tx.date }}</td>
                <td class="p-4 text-sm font-bold">
                  <div class="flex items-center gap-2">
                    <button
                      @click="navigateToEntry(tx)"
                      class="text-primary hover:text-white hover:bg-primary/20 px-2 py-1 rounded transition-all flex items-center gap-1 group"
                      title="انقر للانتقال لشاشة التعديل"
                    >
                      <span class="font-mono">#{{ tx.entry_number }}</span>
                      <ArrowTopRightOnSquareIcon
                        class="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity"
                      />
                    </button>

                    <span
                      v-if="tx.status === 'draft'"
                      class="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded whitespace-nowrap"
                    >
                      مسودة
                    </span>
                  </div>
                </td>
                <td class="p-4 text-sm text-slate-200">{{ tx.description }}</td>
                <td v-if="isPartyStatement" class="p-4 text-xs text-slate-400 whitespace-nowrap">
                  <span class="font-mono">{{ tx.account_code }}</span> {{ tx.account_name }}
                </td>
                <td class="p-4 text-sm text-slate-500">{{ tx.opposite_account }}</td>
                <td class="p-4 text-sm font-bold text-emerald-400 text-left">
                  {{ tx.debit > 0 ? formatNumber(tx.debit) : '-' }}
                </td>
                <td class="p-4 text-sm font-bold text-rose-400 text-left">
                  {{ tx.credit > 0 ? formatNumber(tx.credit) : '-' }}
                </td>
                <td class="p-4 text-sm font-black text-white text-left bg-primary/5" dir="ltr">
                  {{ formatNumber(tx.balance) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <div
      v-else-if="!loading"
      class="py-32 flex flex-col items-center justify-center bg-slate-900 rounded-3xl border-2 border-dashed border-slate-800"
    >
      <div class="p-6 bg-slate-800 rounded-full mb-4">
        <DocumentMagnifyingGlassIcon class="w-12 h-12 text-slate-600" />
      </div>
      <p class="text-slate-500 font-bold">
        ابحث عن حساب مالي أو عميل أو مورد أو موظف لعرض كشف الحساب التلقائي
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import reportingService from '@/modules/accounting/services/reporting.service'
import AccountPartySearchGrid from '@/components/ui/AccountPartySearchGrid.vue'
import SummaryCard from './components/SummaryCard.vue'
import {
  PrinterIcon,
  MagnifyingGlassIcon,
  ArrowPathIcon,
  DocumentMagnifyingGlassIcon,
  CalculatorIcon,
  ChartBarIcon,
  ArrowTopRightOnSquareIcon,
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
}

// دور الحساب الرئيسي ← نوع كشف الطرف التابع له
const ROLE_STATEMENT_TYPES = {
  receivable: 'customer',
  payable: 'supplier',
  employee_advance: 'employee',
}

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

const filters = reactive({
  from_date: route.query.from_date || new Date().toISOString().substr(0, 7) + '-01',
  to_date: route.query.to_date || new Date().toISOString().substr(0, 10),
  include_drafts: route.query.include_drafts === 'true', // [جديد] قراءة الفلتر من الرابط
})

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
    },
  })

  try {
    const params = {
      ...filters,
      target_type: selectedAccount.value.statement_type,
      target_id: selectedAccount.value.statement_id,
      // التحويل الصريح لرقم 1 أو 0 ليتوافق مع لارافل
      include_drafts: filters.include_drafts ? 1 : 0,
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
    },
    reportData: reportData.value,
  }

  sessionStorage.setItem('printAccountStatementPayload', JSON.stringify(payload))

  const routeData = router.resolve({ name: 'account-statement.print' })
  window.open(routeData.href, '_blank')
}

// فتح الكشف تلقائياً من رابط مباشر لأي نوع (حساب، خزينة، بنك، عميل، مورد، موظف)
onMounted(() => {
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

// دالة الانتقال الذكي لشاشة التعديل حسب المصدر
const navigateToEntry = (tx) => {
  // 1. إذا كان قيد يدوي
  if (tx.source === 'manual') {
    router.push({ name: 'journal-entries.edit', params: { id: tx.id } })
  }
  // 2. إذا كان سند صرف (Payment)
  else if (tx.source === 'payment') {
    router.push({ name: 'payments.edit', params: { id: tx.source_id } })
  }
  // 3. إذا كان سند قبض (Receipt)
  else if (tx.source === 'receipt') {
    router.push({ name: 'receipts.edit', params: { id: tx.source_id } })
  }
}

const formatNumber = (num) =>
  Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
</script>
