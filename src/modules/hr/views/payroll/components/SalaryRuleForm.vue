<!--src\modules\hr\views\payroll\components\SalaryRuleForm.vue--->
<template>
  <div class="space-y-5">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div class="md:col-span-1">
        <AppInput
          id="rule-name"
          label="اسم القاعدة (بالعربية) *"
          :model-value="modelValue.name"
          @update:model-value="updateField('name', $event)"
          placeholder="مثلاً: الراتب الأساسي، بدل السكن..."
          required
        />
      </div>
      <div class="md:col-span-1">
        <AppInput
          id="rule-code"
          label="كود القاعدة (Unique Code) *"
          :model-value="modelValue.code"
          @update:model-value="updateField('code', $event)"
          placeholder="BASIC, HOUSING, GOSI_EMP..."
          class="font-mono text-left"
          dir="ltr"
          required
        />
      </div>

      <div class="md:col-span-1">
        <AppDropdown
          id="rule-category"
          label="فئة القاعدة *"
          :model-value="modelValue.category"
          @update:model-value="updateField('category', $event)"
          :options="categoryOptions"
          required
        />
      </div>
      <div class="md:col-span-1">
        <AppDropdown
          id="rule-type"
          label="طريقة الحساب *"
          :model-value="modelValue.type"
          @update:model-value="updateField('type', $event)"
          :options="typeOptions"
          required
        />
      </div>

      <!-- مرحلة الاستقطاع (تظهر فقط لفئة الاستقطاع للتفريق بين القانوني قبل الصافي والشخصي بعد الصافي) -->
      <div v-if="modelValue.category === 'deduction'" class="md:col-span-2">
        <AppDropdown
          id="rule-deduction-stage"
          label="مرحلة تطبيق الاستقطاع *"
          :model-value="modelValue.deduction_stage || 'pre_net'"
          @update:model-value="updateField('deduction_stage', $event)"
          :options="deductionStageOptions"
          help-text="قبل الصافي: الاستقطاعات القانونية كضريبة الدخل والتأمينات (تُحسب لإظهار الـ Net). بعد الصافي: السلف والاستقطاعات الشخصية أو لصالح جهات خارجية (تُخصم للوصول للمستحق النهائي)."
        />
      </div>

      <!-- ربط قاعدة المدخل الخارجي بمصدر آلي (السلف، الجزاءات، المكافآت...) لتستقبل مبالغه تلقائياً في المسير -->
      <div v-if="modelValue.type === 'input'" class="md:col-span-2 space-y-1.5">
        <AppDropdown
          id="rule-system-source"
          label="مصدر النظام (تستقبل القاعدة مبالغه تلقائياً)"
          :model-value="modelValue.system_source"
          @update:model-value="updateField('system_source', $event || null)"
          :options="systemSourceOptions"
          placeholder="بدون (قيمة تُخصص على العقد أو بحركة مربوطة بالقاعدة)"
        />
        <p class="text-[11px] text-text-muted">
          تُوجَّه مبالغ المصدر المختار إلى هذه القاعدة في مسير الرواتب. لكل مصدر قاعدة واحدة فقط، وتدخل
          القاعدة القسيمة تلقائياً عند وجود مبالغ حتى لو لم تكن في هيكل الموظف.
        </p>
        <p
          v-if="systemSourceCategoryMismatch"
          class="text-[11px] font-bold text-rose-600 dark:text-rose-400"
        >
          هذا المصدر يتطلب قاعدة من فئة ({{ systemSourceCategoryMismatch }}).
        </p>
      </div>

      <div v-if="modelValue.type === 'fixed'" class="md:col-span-1">
        <AppCurrencyInput
          id="rule-value"
          label="المبلغ الثابت"
          :model-value="modelValue.value"
          @update:model-value="updateField('value', $event ?? 0)"
          placeholder="0.00"
        />
      </div>

      <div v-if="modelValue.type === 'percentage'" class="md:col-span-1">
        <AppInput
          id="rule-value"
          type="number"
          label="النسبة المئوية (%)"
          :model-value="modelValue.value"
          @update:model-value="updateField('value', $event)"
          step="0.01"
          placeholder="0.00"
        />
      </div>

      <div v-if="modelValue.type === 'percentage'" class="md:col-span-1">
        <AppInput
          id="rule-percentage-of"
          label="يُحسب من كود القاعدة"
          :model-value="modelValue.percentage_of_code"
          @update:model-value="updateField('percentage_of_code', $event)"
          placeholder="مثلاً: BASIC"
          help-text="سيتم ضرب النسبة في قيمة الكود المكتوب هنا"
        />
      </div>

      <div v-if="modelValue.type === 'formula'" class="md:col-span-2 space-y-2">
        <AppTextarea
          id="rule-formula"
          label="المعادلة البرمجية (Formula)"
          :model-value="modelValue.formula_expression"
          @update:model-value="updateField('formula_expression', $event)"
          placeholder="مثلاً: IF(BASIC > 50000, (BASIC - 50000) * 0.15, 0)"
          rows="2"
          class="font-mono"
          dir="ltr"
        />
        <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span class="text-text-muted font-bold">إدراج سريع:</span>
          <button
            v-for="chip in formulaChips"
            :key="chip.label"
            type="button"
            @click="appendFormulaToken(chip.snippet)"
            class="px-2 py-0.5 rounded-md font-mono bg-surface-ground border border-surface-border text-text-secondary hover:text-primary hover:border-primary/50 transition-colors cursor-pointer"
          >
            {{ chip.label }}
          </button>
        </div>
      </div>

      <!-- محرر الشرائح المتدرجة (ضريبة الدخل وحد الإعفاء) مع حاسبة محاكاة فورية -->
      <div
        v-if="modelValue.type === 'bracket'"
        class="md:col-span-2 space-y-3 p-4 rounded-xl bg-surface-ground/80 border border-surface-border"
      >
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-surface-border">
          <div>
            <h4 class="text-xs font-black text-text-primary">إعداد الشرائح المتدرجة وحد الإعفاء</h4>
            <p class="text-[11px] text-text-muted mt-0.5">
              اجعل الشريحة الأولى بنسبة 0% لتعريف حد الإعفاء الضريبي، واترك الحد الأقصى للشريحة الأخيرة فارغاً لتكون مفتوحة.
            </p>
          </div>
          <button
            type="button"
            @click="addBracketRow"
            class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-white hover:bg-primary/90 transition-colors cursor-pointer"
          >
            + إضافة شريحة
          </button>
        </div>

        <div>
          <AppInput
            id="rule-bracket-base"
            label="وعاء الاحتساب (كود أو معادلة — الافتراضي BASIC)"
            :model-value="modelValue.formula_expression"
            @update:model-value="updateField('formula_expression', $event)"
            placeholder="BASIC أو GROSS أو BASIC - GOSI_EMP"
            class="font-mono text-left"
            dir="ltr"
          />
        </div>

        <div class="overflow-x-auto rounded-lg border border-surface-border bg-surface-section">
          <table class="w-full text-xs text-right">
            <thead class="bg-surface-ground text-text-muted border-b border-surface-border">
              <tr>
                <th class="py-2 px-2.5 font-bold w-8">#</th>
                <th class="py-2 px-2.5 font-bold">من (الحد الأدنى)</th>
                <th class="py-2 px-2.5 font-bold">إلى (فارغ = مفتوح)</th>
                <th class="py-2 px-2.5 font-bold">النسبة (%)</th>
                <th class="py-2 px-2.5 font-bold">مبلغ ثابت</th>
                <th class="py-2 px-2 text-center w-12">حذف</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-surface-border/70">
              <tr v-for="(bracket, idx) in bracketsList" :key="idx">
                <td class="py-2 px-2.5 font-mono font-bold text-text-muted">{{ idx + 1 }}</td>
                <td class="py-1.5 px-2">
                  <AppCurrencyInput
                    :id="`bracket-min-${idx}`"
                    :model-value="bracket.min_amount"
                    @update:model-value="updateBracketField(idx, 'min_amount', $event)"
                    symbol=""
                    placeholder="0"
                    input-class="!h-[34px] !py-1 !px-2 !text-xs !text-left"
                  />
                </td>
                <td class="py-1.5 px-2">
                  <AppCurrencyInput
                    :id="`bracket-max-${idx}`"
                    :model-value="bracket.max_amount ?? ''"
                    @update:model-value="updateBracketField(idx, 'max_amount', $event)"
                    symbol=""
                    placeholder="بلا سقف"
                    input-class="!h-[34px] !py-1 !px-2 !text-xs !text-left"
                  />
                </td>
                <td class="py-1.5 px-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    :value="bracket.rate"
                    @input="updateBracketField(idx, 'rate', $event.target.value)"
                    class="w-full h-[34px] px-2 py-1 rounded-lg bg-surface-ground border border-surface-border text-text-primary font-mono text-xs text-left focus:border-primary outline-none"
                    dir="ltr"
                  />
                </td>
                <td class="py-1.5 px-2">
                  <AppCurrencyInput
                    :id="`bracket-fixed-${idx}`"
                    :model-value="bracket.fixed_amount ?? 0"
                    @update:model-value="updateBracketField(idx, 'fixed_amount', $event)"
                    symbol=""
                    placeholder="0"
                    input-class="!h-[34px] !py-1 !px-2 !text-xs !text-left"
                  />
                </td>
                <td class="py-1.5 px-2 text-center">
                  <button
                    type="button"
                    @click="removeBracketRow(idx)"
                    :disabled="bracketsList.length <= 1"
                    class="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded disabled:opacity-30 cursor-pointer"
                    title="حذف الشريحة"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- آلة محاكاة فورية لاختبار الشرائح قبل الحفظ -->
        <div
          class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-2.5 rounded-lg bg-surface-section border border-primary/25 text-xs"
        >
          <div class="flex items-center gap-2">
            <span class="font-bold text-text-secondary whitespace-nowrap">اختبار سريع بمبلغ:</span>
            <div class="w-44">
              <AppCurrencyInput
                id="bracket-test-base"
                v-model="testBaseAmount"
                placeholder="مثال: 120,000"
                input-class="!h-[34px] !py-1 !text-xs"
              />
            </div>
          </div>
          <div class="flex items-center gap-2 justify-end">
            <span class="text-text-muted">الناتج المتوقع:</span>
            <span class="font-mono font-black text-sm text-primary">
              {{ simulatedBracketResult.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}
            </span>
          </div>
        </div>
      </div>

      <div :class="isCompanyContribution ? 'md:col-span-1' : 'md:col-span-2'">
        <AccountCandidateSelect
          id="rule-account-id"
          :label="
            isCompanyContribution
              ? 'حساب المصروف في شجرة الحسابات (المدين) *'
              : 'الحساب المحاسبي المباشر (من شجرة الحسابات)'
          "
          :model-value="modelValue.account_id"
          @update:model-value="updateField('account_id', $event)"
          :candidates="accountCandidates"
          :placeholder="
            isCompanyContribution ? '-- ابحث واختر حساب المصروف --' : '-- ابحث باسم الحساب أو الكود --'
          "
          :required="isCompanyContribution"
        />
      </div>

      <div v-if="isCompanyContribution" class="md:col-span-1">
        <AccountCandidateSelect
          id="rule-credit-account-id"
          label="حساب الالتزام / الهيئة في شجرة الحسابات (الدائن) *"
          :model-value="modelValue.credit_account_id"
          @update:model-value="updateField('credit_account_id', $event)"
          :candidates="creditAccountCandidates"
          placeholder="-- ابحث واختر حساب الالتزام --"
          required
        />
      </div>
    </div>

    <div>
      <AppTextarea
        id="rule-desc"
        label="وصف القاعدة"
        :model-value="modelValue.description"
        @update:model-value="updateField('description', $event)"
        placeholder="شرح إضافي..."
      />
    </div>

    <div class="flex items-center gap-3 pt-2">
      <label class="relative inline-flex items-center cursor-pointer">
        <input
          type="checkbox"
          :checked="modelValue.is_active"
          @change="updateField('is_active', $event.target.checked)"
          class="sr-only peer"
        />
        <div
          class="w-11 h-6 bg-surface-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"
        ></div>
        <span class="ms-3 text-sm font-medium text-text-primary"
          >القاعدة نشطة وتدخل في الحسابات</span
        >
      </label>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AccountCandidateSelect from '@/modules/accounting/components/selects/AccountCandidateSelect.vue'
import { useAccountMappingStore } from '@/modules/accounting/stores/accountMappingStore'

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

const isCompanyContribution = computed(() => props.modelValue.category === 'company_contribution')

const bracketsList = computed(() => {
  return Array.isArray(props.modelValue.brackets) ? props.modelValue.brackets : []
})

const testBaseAmount = ref(120000)

const simulatedBracketResult = computed(() => {
  const base = Number(testBaseAmount.value || 0)
  if (base <= 0 || bracketsList.value.length === 0) return 0

  let total = 0
  for (const b of bracketsList.value) {
    const min = Number(b.min_amount || 0)
    const max =
      b.max_amount !== null && b.max_amount !== '' && b.max_amount !== undefined
        ? Number(b.max_amount)
        : null
    const rate = Number(b.rate || 0)
    const fixed = Number(b.fixed_amount || 0)

    if (base <= min) continue
    const upper = max !== null ? Math.min(base, max) : base
    const slice = Math.max(0, upper - min)
    if (slice > 0) {
      total += slice * (rate / 100) + fixed
    }
  }
  return Math.round((total + Number.EPSILON) * 100) / 100
})

const updateField = (field, value) => {
  const updated = {
    ...props.modelValue,
    [field]: value,
  }

  if (field === 'category' && value !== 'company_contribution') {
    updated.credit_account_id = null
    updated.credit_account_mapping_key = null
  }

  if (field === 'account_id') {
    updated.account_id = value ? Number(value) : null
    updated.account_mapping_key = null
  }

  if (field === 'credit_account_id') {
    updated.credit_account_id = value ? Number(value) : null
    updated.credit_account_mapping_key = null
  }

  if (field === 'category' && value === 'deduction' && !updated.deduction_stage) {
    updated.deduction_stage = 'pre_net'
  }

  // عند اختيار نوع الشرائح لأول مرة، نجهز شريحتين افتراضيتين (حد إعفاء 0% + شريحة ضريبية)
  if (
    field === 'type' &&
    value === 'bracket' &&
    (!Array.isArray(updated.brackets) || updated.brackets.length === 0)
  ) {
    updated.brackets = [
      { min_amount: 0, max_amount: 50000, rate: 0, fixed_amount: 0, sequence: 1 },
      { min_amount: 50000, max_amount: null, rate: 10, fixed_amount: 0, sequence: 2 },
    ]
    if (!updated.formula_expression) {
      updated.formula_expression = 'BASIC'
    }
  }

  emit('update:modelValue', updated)
}

const addBracketRow = () => {
  const current = [...bracketsList.value]
  const last = current[current.length - 1]
  const nextMin =
    last && last.max_amount !== null && last.max_amount !== '' && last.max_amount !== undefined
      ? Number(last.max_amount)
      : last
        ? Number(last.min_amount || 0) + 50000
        : 0

  current.push({
    min_amount: nextMin,
    max_amount: null,
    rate: 0,
    fixed_amount: 0,
    sequence: current.length + 1,
  })
  updateField('brackets', current)
}

const updateBracketField = (index, field, rawValue) => {
  const current = bracketsList.value.map((row, idx) => {
    if (idx !== index) return { ...row }
    const val =
      field === 'max_amount' && (rawValue === '' || rawValue === null || rawValue === undefined)
        ? null
        : Number(rawValue || 0)
    return { ...row, [field]: val }
  })
  updateField('brackets', current)
}

const removeBracketRow = (index) => {
  if (bracketsList.value.length <= 1) return
  const next = bracketsList.value
    .filter((_, idx) => idx !== index)
    .map((row, idx) => ({ ...row, sequence: idx + 1 }))
  updateField('brackets', next)
}

const appendFormulaToken = (snippet) => {
  const existing = props.modelValue.formula_expression || ''
  const sep = existing && !existing.endsWith(' ') ? ' ' : ''
  updateField('formula_expression', `${existing}${sep}${snippet}`)
}

// ==========================================
// القوائم التفاعلية (الديناميكية) باستخدام Pinia Store
// ==========================================
const accountMappingStore = useAccountMappingStore()

const accountCandidates = computed(() => accountMappingStore.candidates || [])

const creditAccountCandidates = computed(() =>
  accountCandidates.value.filter((acc) => acc.id !== props.modelValue.account_id),
)

onMounted(async () => {
  if (accountMappingStore.candidates.length === 0) {
    await accountMappingStore.fetchCandidates()
  }
})

// ==========================================
// القوائم الثابتة (المنطقية)
// ==========================================
const categoryOptions = [
  { id: 'allowance', name: 'استحقاق (يُضاف للراتب)' },
  { id: 'deduction', name: 'استقطاع (يُخصم من الراتب)' },
  { id: 'company_contribution', name: 'مساهمة شركة (تكلفة إضافية)' },
]

const deductionStageOptions = [
  { id: 'pre_net', name: 'قبل الصافي (استقطاع قانوني/أساسي: ضريبة الدخل، التأمينات)' },
  { id: 'post_net', name: 'بعد الصافي (استقطاع شخصي: السلف، الاشتراكات، الجهات الخارجية)' },
]

const typeOptions = [
  { id: 'fixed', name: 'مبلغ ثابت' },
  { id: 'percentage', name: 'نسبة مئوية' },
  { id: 'formula', name: 'معادلة حسابية / شرطية' },
  { id: 'bracket', name: 'شرائح متدرجة (ضريبة الدخل وحد الإعفاء)' },
  { id: 'input', name: 'مدخل يدوي / متغير' },
]

// مصادر النظام الآلية والفئة المطلوبة لكل مصدر (مطابقة لـ SalaryRuleSystemSource في الخادم)
const systemSourceDefinitions = [
  { id: 'loan_installment', name: 'أقساط السلف', category: 'deduction' },
  { id: 'penalty', name: 'الجزاءات (التأديبية واليدوية)', category: 'deduction' },
  { id: 'bonus', name: 'المكافآت والحوافز', category: 'allowance' },
  { id: 'variable_allowance', name: 'البدلات المتغيرة', category: 'allowance' },
  { id: 'variable_deduction', name: 'الاستقطاعات المتغيرة', category: 'deduction' },
]

const systemSourceOptions = systemSourceDefinitions.map(({ id, name }) => ({ id, name }))

const systemSourceCategoryMismatch = computed(() => {
  const source = systemSourceDefinitions.find((s) => s.id === props.modelValue.system_source)
  if (!source || source.category === props.modelValue.category) return null
  return categoryOptions.find((c) => c.id === source.category)?.name || source.category
})

const formulaChips = [
  { label: 'BASIC', snippet: 'BASIC' },
  { label: 'GROSS', snippet: 'GROSS' },
  { label: 'DAILY_WAGE', snippet: 'DAILY_WAGE' },
  { label: 'ABSENT_DAYS', snippet: 'ABSENT_DAYS' },
  { label: 'UNPAID_LEAVE_DAYS', snippet: 'UNPAID_LEAVE_DAYS' },
  { label: 'NET_BEFORE_POST_DEDUCTIONS', snippet: 'NET_BEFORE_POST_DEDUCTIONS' },
  { label: 'IF(...)', snippet: 'IF(BASIC > 50000, (BASIC - 50000) * 0.10, 0)' },
  { label: 'MAX(...)', snippet: 'MAX(0, BASIC - 50000)' },
  { label: 'MIN(...)', snippet: 'MIN(BASIC * 0.10, 5000)' },
  { label: 'ROUND(...)', snippet: 'ROUND(BASIC * 0.08, 2)' },
]
</script>
