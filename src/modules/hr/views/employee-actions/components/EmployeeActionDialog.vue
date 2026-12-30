<!-- src/modules/hr/views/employee-actions/components/EmployeeActionDialog.vue -->
<!-- تسجيل قرار: نقل أو ترقية أو إنهاء خدمة، أو إعادة من خرج -->
<template>
  <AppDialog
    :model-value="true"
    :title="context ? `إجراء وظيفي: ${context.employee.name}` : 'إجراء وظيفي'"
    size="xl"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <div class="space-y-4" dir="rtl">
      <AppDropdown
        v-if="!employeeId"
        id="action-employee"
        v-model="chosenId"
        label="الموظف"
        :options="employees"
        option-label="full_name"
        placeholder="اختر الموظف"
        :disabled="saving"
      />

      <p v-if="loading" class="py-10 text-center text-sm text-text-muted">جارٍ التحميل...</p>
      <div v-else-if="loadError" class="space-y-3 py-6 text-center">
        <p class="text-sm font-bold text-danger">{{ loadError }}</p>
        <AppButton variant="outline" size="sm" @click="load">إعادة المحاولة</AppButton>
      </div>

      <!-- قرار مفتوح: يُكمل أو يُلغى قبل تسجيل غيره -->
      <p v-else-if="context?.open_action" class="py-6 text-center text-sm text-text-secondary">
        للموظف قرار {{ context.open_action.type_label }} رقم
        <strong class="text-text-primary" dir="ltr">{{ context.open_action.number }}</strong>
        ({{ context.open_action.status_label }}). أكمله أو ألغه قبل تسجيل قرار جديد.
      </p>

      <form v-else-if="context" id="action-form" class="space-y-4" @submit.prevent="save">
        <AppSegmented v-if="!hasLeft" v-model="form.type" :options="TYPES" />

        <p class="text-xs text-text-muted">
          الوضع الحالي:
          <strong class="text-text-secondary">{{ currentSituation }}</strong>
        </p>

        <template v-if="form.type">
          <!-- الحقل الأساسي لكل نوع -->
          <div v-if="shows('department')">
            <AppDropdown
              id="action-department"
              v-model="form.to_department_id"
              :label="
                isTransfer ? 'القسم أو الفرع أو النشاط الجديد' : 'القسم (اتركه فارغاً إذا لم يتغير)'
              "
              :options="departmentStore.flatDepartments"
              option-label="dropdownName"
              placeholder="اختر القسم"
            />
            <AppFieldError :message="errors.to_department_id" />
          </div>

          <div v-if="shows('position')">
            <AppDropdown
              id="action-position"
              v-model="form.to_position_id"
              :label="isPromotion ? 'الوظيفة الجديدة' : 'الوظيفة (اتركها فارغة إذا لم تتغير)'"
              :options="positions"
              placeholder="اختر الوظيفة"
            />
            <AppFieldError :message="errors.to_position_id" />
            <p v-if="isLowerLevel" class="mt-1 text-xs font-bold text-warning">
              مستوى هذه الوظيفة أقل من وظيفته الحالية.
            </p>
          </div>

          <div v-if="isPromotion && context.can_set_salary">
            <AppCurrencyInput
              id="action-salary"
              v-model="form.to_salary"
              label="الراتب الأساسي الجديد (اتركه فارغاً إذا لم يتغير)"
              :placeholder="salaryPlaceholder"
            />
            <AppFieldError :message="errors.to_salary" />
          </div>

          <div v-if="isExit">
            <AppDropdown
              id="action-exit-reason"
              v-model="form.exit_reason"
              label="سبب إنهاء الخدمة"
              :options="context.exit_reasons"
              :filter="false"
              placeholder="اختر السبب"
            />
            <AppFieldError :message="errors.exit_reason" />
          </div>

          <div>
            <AppDropdown
              v-if="changesSalary"
              id="action-salary-date"
              v-model="form.effective_date"
              label="يبدأ من"
              :options="salaryStartOptions"
              :filter="false"
              :show-clear="false"
              placeholder="اختر بداية الفترة"
            />
            <AppInput
              v-else
              id="action-date"
              v-model="form.effective_date"
              type="date"
              :label="dateLabel(form.type)"
              required
            />
            <AppFieldError :message="errors.effective_date" />
            <p v-if="changesSalary" class="mt-1 text-xs text-text-muted">
              الراتب الجديد يبدأ من أول يوم في فترة راتب لم تُعتمد.
            </p>
            <p v-if="dateWarning" class="mt-1 text-xs font-bold text-warning">{{ dateWarning }}</p>
          </div>

          <!-- إنهاء الخدمة: ما له وما عليه -->
          <template v-if="isExit">
            <ExitDues v-if="context.dues" :dues="context.dues" />

            <div v-if="context.has_contract">
              <AppCurrencyInput
                id="action-gratuity"
                v-model="form.gratuity_amount"
                label="مكافأة نهاية الخدمة (اختياري، تُضاف إلى آخر راتب)"
              />
              <AppFieldError :message="errors.gratuity_amount" />
            </div>
            <div v-if="context.dues?.loans && context.has_contract">
              <AppCheckbox
                id="action-loans"
                v-model="form.deducts_loans"
                label="خصم باقي السلف كله من آخر راتب"
              />
              <AppFieldError :message="errors.deducts_loans" />
            </div>
            <AppCheckbox
              v-if="context.account?.status === 'active'"
              id="action-suspend-account"
              v-model="form.switches_account"
              :label="`إيقاف حساب دخوله (${context.account.username}) بعد آخر يوم عمل`"
            />
          </template>

          <AppCheckbox
            v-if="isReturn && context.account && context.account.status !== 'active'"
            id="action-activate-account"
            v-model="form.switches_account"
            :label="`تفعيل حساب دخوله (${context.account.username})`"
          />

          <!-- من كان مسؤولاً عن غيره -->
          <div v-if="!isReturn && context.subordinates_count && (isExit || showsMore)">
            <AppDropdown
              id="action-team-manager"
              v-model="form.team_manager_id"
              :label="`المدير الجديد لمن يتبعونه (عددهم ${context.subordinates_count})`"
              :options="managers"
              option-label="full_name"
              placeholder="بدون تغيير"
            />
            <AppFieldError :message="errors.team_manager_id" />
          </div>
          <AppCheckbox
            v-if="!isExit && !isReturn && context.supervised_departments.length"
            id="action-supervision"
            v-model="form.ends_supervision"
            :label="`يترك الإشراف على: ${context.supervised_departments.join('، ')}`"
          />

          <div v-if="!isExit && showsMore">
            <AppDropdown
              id="action-manager"
              v-model="form.to_manager_id"
              label="المدير المباشر (اتركه فارغاً إذا لم يتغير)"
              :options="managers"
              option-label="full_name"
              :placeholder="context.employee.manager?.name || 'لا يوجد مدير مباشر'"
            />
            <AppFieldError :message="errors.to_manager_id" />
          </div>

          <button
            v-if="!isExit && !showsMore"
            type="button"
            class="text-sm font-bold text-primary"
            @click="showsMore = true"
          >
            {{ moreLabel }}
          </button>

          <div>
            <AppTextarea
              id="action-reason"
              v-model="form.reason"
              label="ملاحظات القرار (اختياري)"
              rows="2"
            />
            <AppFieldError :message="errors.reason" />
          </div>

          <div v-if="changes.length" class="rounded-xl border border-primary/30 bg-primary/5 p-3.5">
            <ChangesList :changes="changes" />
          </div>
          <p v-if="isReturn" class="text-xs text-text-muted">
            بعد عودته أنشئ له عقداً جديداً من شاشة العقود حتى يدخل في الرواتب.
          </p>
        </template>

        <AppFieldError :message="generalError" />
      </form>
    </div>

    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">رجوع</AppButton>
      <AppButton
        v-if="context && !context.open_action && form.type"
        type="submit"
        form="action-form"
        :variant="isExit ? 'danger' : 'primary'"
        :disabled="saving"
      >
        {{ saving ? 'جارٍ الحفظ...' : context.can_approve ? 'اعتماد القرار' : 'إرسال للاعتماد' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import ChangesList from './ChangesList.vue'
import ExitDues from './ExitDues.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { useDepartmentStore } from '@/modules/hr/stores/departmentStore'
import employeeService from '@/modules/hr/services/employee.service'
import positionService from '@/modules/hr/services/position.service'
import service from '@/modules/hr/services/employeeAction.service'
import { formatCurrency } from '@/utils/formatters'
import { REINSTATEMENT, TYPES, dateLabel } from '../employeeActionConstants'

const props = defineProps({
  // بدونه يختار المستخدم الموظف أولاً
  employeeId: { type: [Number, String], default: null },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const departmentStore = useDepartmentStore()
// قوائم النافذة وحدها: مخزن الموظفين مشترك مع صفحة الملف خلفها فتومض عند تحميله
const employees = ref([])
const positions = ref([])

const LEFT_STATUSES = ['dismissed', 'end_of_service']
const today = () => new Date().toLocaleDateString('en-CA')

const emptyForm = () => ({
  type: null,
  effective_date: today(),
  reason: '',
  to_department_id: null,
  to_position_id: null,
  to_manager_id: null,
  to_salary: null,
  exit_reason: null,
  gratuity_amount: null,
  deducts_loans: false,
  ends_supervision: false,
  team_manager_id: null,
  switches_account: false,
})

const chosenId = ref(props.employeeId)
const context = ref(null)
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)
const showsMore = ref(false)
const form = reactive(emptyForm())
let lastRequest = 0

const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'effective_date',
  'reason',
  'to_department_id',
  'to_position_id',
  'to_manager_id',
  'to_salary',
  'exit_reason',
  'gratuity_amount',
  'deducts_loans',
  'team_manager_id',
])

const isTransfer = computed(() => form.type === 'transfer')
const isPromotion = computed(() => form.type === 'promotion')
const isExit = computed(() => form.type === 'termination')
const isReturn = computed(() => form.type === REINSTATEMENT.value)
const hasLeft = computed(() => context.value.employee.has_left)
const changesSalary = computed(() => isPromotion.value && Number(form.to_salary) > 0)

// الحقل الأساسي للنوع ظاهر دائماً، وغيره تحت «تغييرات أخرى»
const shows = (field) => {
  if (isExit.value) return false
  return showsMore.value || (field === 'department' ? isTransfer.value : isPromotion.value)
}
const moreLabel = computed(() => {
  if (isTransfer.value) return 'تغيير الوظيفة أو المدير أيضاً'
  if (isPromotion.value) return 'تغيير القسم أو المدير أيضاً'
  return 'يعود إلى قسم أو وظيفة أخرى'
})

const loadLists = async () => {
  if (employees.value.length && positions.value.length) return
  const [employeeList, positionList] = await Promise.all([
    employeeService.get({ per_page: 1000 }),
    positionService.get({ per_page: 1000 }),
    departmentStore.flatDepartments.length ? null : departmentStore.fetchDepartments(),
  ])
  employees.value = employeeList.data.data
  positions.value = positionList.data.data
}

const load = async () => {
  const request = ++lastRequest
  loading.value = true
  loadError.value = ''
  context.value = null
  try {
    await loadLists()
    if (!chosenId.value) return
    const { data } = await service.context(chosenId.value)
    if (request !== lastRequest) return
    Object.assign(form, emptyForm())
    showsMore.value = false
    clearErrors()
    context.value = data.data
    if (data.data.employee.has_left) form.type = REINSTATEMENT.value
  } catch (error) {
    if (request === lastRequest) loadError.value = errorMessage(error, 'تعذر تحميل بيانات الموظف.')
  } finally {
    if (request === lastRequest) loading.value = false
  }
}

watch(chosenId, load)
onMounted(load)

// لكل نوع حقوله: التبديل يبدأ من جديد حتى لا يُرسل ما لا يراه المستخدم
watch(
  () => form.type,
  (type) => {
    Object.assign(form, emptyForm(), { type, reason: form.reason })
    showsMore.value = false
    clearErrors()
    if (isExit.value) form.switches_account = context.value.account?.status === 'active'
    if (isReturn.value) {
      form.switches_account = Boolean(
        context.value.account && context.value.account.status !== 'active',
      )
    }
  },
)

// الراتب يبدأ من بداية فترة: الأقرب لتاريخ اليوم يُختار تلقائياً
watch(changesSalary, (changes) => {
  const starts = context.value.salary_starts
  form.effective_date = changes
    ? starts.find((start) => start >= today()) || starts[0] || null
    : today()
})

const nameOf = (list, id, key = 'name') => list.find((item) => item.id === id)?.[key]

const managers = computed(() =>
  employees.value.filter(
    (employee) =>
      employee.id !== Number(chosenId.value) && !LEFT_STATUSES.includes(employee.status),
  ),
)
const salaryStartOptions = computed(() =>
  context.value.salary_starts.map((start) => ({ id: start, name: start })),
)
const currentSituation = computed(() => {
  const { department, position, salary, status_label: status } = context.value.employee
  return [
    hasLeft.value && status,
    department?.name || 'بدون قسم',
    position?.name || 'بدون وظيفة',
    salary !== null && formatCurrency(salary),
  ]
    .filter(Boolean)
    .join(' · ')
})
const salaryPlaceholder = computed(() => {
  const { salary } = context.value.employee
  return salary === null ? '0' : `الحالي ${formatCurrency(salary)}`
})

const isLowerLevel = computed(() => {
  const current = context.value.employee.position?.level
  const next = nameOf(positions.value, form.to_position_id, 'level')
  return isPromotion.value && Boolean(current && next) && next < current
})

const dateWarning = computed(() => {
  if (!isExit.value || !form.effective_date) return ''
  const { paid_until: paidUntil, contract_end: contractEnd } = context.value
  if (contractEnd && contractEnd < form.effective_date) {
    return `عقده ينتهي في ${contractEnd}، ولا يُحسب له راتب بعده.`
  }
  if (paidUntil && form.effective_date <= paidUntil) {
    return `راتبه معتمد حتى ${paidUntil}. بعد اعتماد القرار افتح مسير تلك الفترة واحفظه مرة أخرى ليُحسب راتبه الأخير.`
  }
  return ''
})

const changes = computed(() => {
  const { employee } = context.value
  const list = []
  const add = (label, from, to, isMoney = false) =>
    to && list.push({ label, from: from ?? null, to, is_money: isMoney })

  add(
    'القسم',
    employee.department?.name,
    nameOf(departmentStore.flatDepartments, form.to_department_id),
  )
  add('الوظيفة', employee.position?.name, nameOf(positions.value, form.to_position_id))
  add(
    'المدير المباشر',
    employee.manager?.name,
    nameOf(employees.value, form.to_manager_id, 'full_name'),
  )
  if (changesSalary.value) add('الراتب الأساسي', employee.salary, Number(form.to_salary), true)
  return list
})

const save = async () => {
  if (saving.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.create(chosenId.value, {
      ...form,
      to_salary: changesSalary.value ? form.to_salary : null,
      approve: context.value.can_approve,
    })
    if (data.data.execution_error) toast.warning(data.message)
    else toast.success(data.message)
    emit('saved', data.data)
    emit('close')
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
