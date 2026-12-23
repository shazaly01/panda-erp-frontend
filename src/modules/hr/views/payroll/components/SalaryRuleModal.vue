<!--src\modules\hr\views\payroll\components\SalaryRuleModal.vue-->
<template>
  <Transition
    enter-active-class="transition ease-out duration-200"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition ease-in duration-150"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="modelValue"
      class="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-40 p-4"
      @click.self="close"
    >
      <Transition
        appear
        enter-active-class="transition ease-out duration-300"
        enter-from-class="opacity-0 scale-95"
        enter-to-class="opacity-100 scale-100"
        leave-active-class="transition ease-in duration-200"
        leave-from-class="opacity-100 scale-100"
        leave-to-class="opacity-0 scale-95"
      >
        <div
          class="bg-surface-section rounded-lg shadow-xl p-6 w-full max-w-2xl transform flex flex-col max-h-[90vh]"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="title"
        >
          <div
            class="flex justify-between items-center border-b border-surface-border pb-3 mb-5 shrink-0"
          >
            <h3 id="modal-title" class="text-lg font-semibold text-text-primary">
              {{ title }}
            </h3>
            <button
              @click="close"
              class="text-text-muted hover:text-text-primary p-1 rounded-full hover:bg-surface-border transition-colors"
              aria-label="Close"
              :disabled="isSaving"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L18 6M6 6l12 12"
                ></path>
              </svg>
            </button>
          </div>

          <div class="overflow-y-auto flex-1 pb-2 px-1">
            <SalaryRuleForm v-model="form" />
          </div>

          <div class="pt-4 mt-2 border-t border-surface-border flex justify-end gap-3 shrink-0">
            <AppButton variant="secondary" @click="close" :disabled="isSaving"> إلغاء </AppButton>
            <AppButton @click="submit" :disabled="isSaving">
              <span v-if="isSaving">جاري الحفظ...</span>
              <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'إضافة قاعدة الراتب' }}</span>
            </AppButton>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useSalaryRuleStore } from '@/modules/hr/stores/salaryRuleStore'
import AppButton from '@/components/ui/AppButton.vue'
import SalaryRuleForm from './SalaryRuleForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  ruleToEdit: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const salaryRuleStore = useSalaryRuleStore()

const isSaving = ref(false)
const isEditMode = computed(() => !!props.ruleToEdit)

const title = computed(() =>
  isEditMode.value ? 'تعديل بيانات قاعدة الراتب' : 'إضافة قاعدة راتب جديدة',
)

const defaultForm = () => ({
  name: '',
  code: '',
  category: 'allowance',
  deduction_stage: 'pre_net',
  type: 'fixed',
  system_source: null,
  value: 0,
  percentage_of_code: '',
  formula_expression: '',
  brackets: [],
  account_id: null,
  credit_account_id: null,
  account_mapping_key: null,
  credit_account_mapping_key: null,
  is_active: true,
  description: '',
})

const form = ref(defaultForm())

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      if (isEditMode.value) {
        form.value = {
          name: props.ruleToEdit.name,
          code: props.ruleToEdit.code,
          category: props.ruleToEdit.category,
          deduction_stage: props.ruleToEdit.deduction_stage || 'pre_net',
          type: props.ruleToEdit.type,
          system_source: props.ruleToEdit.system_source || null,
          value: props.ruleToEdit.value || 0,
          percentage_of_code: props.ruleToEdit.percentage_of_code || '',
          formula_expression: props.ruleToEdit.formula_expression || '',
          brackets: Array.isArray(props.ruleToEdit.brackets)
            ? props.ruleToEdit.brackets.map((b, idx) => ({
                min_amount: Number(b.min_amount ?? 0),
                max_amount: b.max_amount !== null && b.max_amount !== undefined ? Number(b.max_amount) : null,
                rate: Number(b.rate ?? 0),
                fixed_amount: Number(b.fixed_amount ?? 0),
                sequence: Number(b.sequence ?? idx + 1),
              }))
            : [],
          account_id:
            props.ruleToEdit.account_id
              ? Number(props.ruleToEdit.account_id)
              : props.ruleToEdit.account_details?.account_id
                ? Number(props.ruleToEdit.account_details.account_id)
                : null,
          credit_account_id:
            props.ruleToEdit.credit_account_id
              ? Number(props.ruleToEdit.credit_account_id)
              : props.ruleToEdit.credit_account_details?.account_id
                ? Number(props.ruleToEdit.credit_account_details.account_id)
                : null,
          account_mapping_key: props.ruleToEdit.account_mapping_key || null,
          credit_account_mapping_key: props.ruleToEdit.credit_account_mapping_key || null,
          is_active: props.ruleToEdit.is_active,
          description: props.ruleToEdit.description || '',
        }
      } else {
        form.value = defaultForm()
      }
    }
  },
  { immediate: true },
)

const close = () => {
  if (isSaving.value) return
  emit('update:modelValue', false)
}

const submit = async () => {
  if (!form.value.name.trim()) return toast.error('حقل اسم القاعدة مطلوب.')
  if (!form.value.code.trim()) return toast.error('حقل كود القاعدة مطلوب.')

  if (form.value.type === 'bracket') {
    const brackets = form.value.brackets || []
    if (brackets.length === 0) {
      return toast.error('يجب إضافة شريحة واحدة على الأقل عند اختيار نوع الشرائح المتدرجة.')
    }
    for (let i = 0; i < brackets.length; i++) {
      const b = brackets[i]
      if (b.max_amount !== null && b.max_amount !== '' && Number(b.max_amount) <= Number(b.min_amount)) {
        return toast.error(`في الشريحة رقم ${i + 1}: يجب أن يكون الحد الأقصى أكبر من الحد الأدنى.`)
      }
    }
  }

  if (form.value.category === 'company_contribution') {
    const hasDebit = Boolean(form.value.account_id || form.value.account_mapping_key)
    const hasCredit = Boolean(form.value.credit_account_id || form.value.credit_account_mapping_key)

    if (!hasDebit) {
      return toast.error('يجب تحديد حساب المصروف (المدين) عند اختيار فئة مساهمة شركة.')
    }
    if (!hasCredit) {
      return toast.error('يجب تحديد حساب الالتزام / الهيئة (الدائن) عند اختيار فئة مساهمة شركة.')
    }
    if (
      form.value.account_id &&
      form.value.credit_account_id &&
      Number(form.value.account_id) === Number(form.value.credit_account_id)
    ) {
      return toast.error('لا يمكن أن يكون حساب المصروف وحساب الالتزام متطابقين.')
    }
  }

  const { brackets: _rawBrackets, ...basePayload } = form.value
  const payload = { ...basePayload }

  // مصدر النظام يخص فقط القواعد من نوع (مدخل خارجي)
  if (payload.type !== 'input') {
    payload.system_source = null
  }

  if (form.value.type === 'bracket') {
    payload.brackets = (form.value.brackets || []).map((b, idx) => ({
      min_amount: Number(b.min_amount ?? 0),
      max_amount:
        b.max_amount === '' || b.max_amount === null || b.max_amount === undefined
          ? null
          : Number(b.max_amount),
      rate: Number(b.rate ?? 0),
      fixed_amount: Number(b.fixed_amount ?? 0),
      sequence: idx + 1,
    }))
  }

  isSaving.value = true
  try {
    if (isEditMode.value) {
      await salaryRuleStore.updateRule(props.ruleToEdit.id, payload)
      toast.success('تم تحديث قاعدة الراتب بنجاح.')
    } else {
      await salaryRuleStore.createRule(payload)
      toast.success('تمت إضافة قاعدة الراتب بنجاح.')
    }

    emit('update:modelValue', false)
    emit('saved')
  } catch (error) {
    const validationErrors = error.response?.data?.errors
    const firstValidationError = validationErrors ? Object.values(validationErrors).flat()[0] : null
    toast.error(firstValidationError || error.response?.data?.message || 'حدث خطأ أثناء الحفظ.')
  } finally {
    isSaving.value = false
  }
}
</script>
