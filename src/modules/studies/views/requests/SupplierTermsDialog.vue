<!-- src/modules/studies/views/requests/SupplierTermsDialog.vue -->
<template>
  <!-- فوق الصفحة كلها، لأن البطاقة التي تفتحه تحبس ما بداخلها -->
  <Teleport to="body">
    <div dir="rtl">
      <AppDialog
        :model-value="true"
        :title="terms ? `اتفاق ${terms.supplier_name}` : 'اتفاق جديد'"
        size="lg"
        :loading="saving"
        @update:model-value="$emit('close')"
      >
        <form id="terms-form" class="space-y-4" dir="rtl" @submit.prevent="save">
          <div v-if="!terms">
            <SupplierDropdown id="terms-supplier" v-model="form.supplier_id" label="المورد" />
            <p v-if="isTaken" class="mt-1 text-xs font-bold text-warning">
              لهذا المورد اتفاق مسجل، والحفظ يستبدله.
            </p>
            <AppFieldError :message="errors.supplier_id" />
          </div>
          <div>
            <span class="mb-1.5 block text-xs font-semibold text-text-muted"
              >كيف تُحسب العمولة؟</span
            >
            <AppSegmented v-model="form.commission_type" :options="TYPES" />
          </div>
          <div>
            <AppCurrencyInput
              id="terms-value"
              v-model="form.commission_value"
              :label="isPercent ? 'النسبة من قيمة الشراء' : 'المبلغ عن كل طلب'"
              :symbol="isPercent ? '%' : DEFAULT_CURRENCY"
            />
            <p
              v-if="isPercent && Number(form.commission_value)"
              class="mt-1 text-xs text-text-muted"
            >
              مثال: لو اشترى بـ {{ formatCurrency(SAMPLE) }} عمولتك
              {{ formatCurrency((SAMPLE * form.commission_value) / 100) }}.
            </p>
            <AppFieldError :message="errors.commission_value" />
          </div>
          <AppCheckbox
            id="terms-repeat"
            v-model="form.covers_repeat_orders"
            label="الاتفاق يشمل الشراء المتكرر من نفس العميل"
          />
          <AppTextarea id="terms-notes" v-model="form.notes" label="ملاحظات (اختياري)" rows="2" />
          <AppFieldError :message="generalError" />
        </form>
        <template #footer>
          <AppButton variant="secondary" :disabled="saving" @click="$emit('close')"
            >إلغاء</AppButton
          >
          <AppButton type="submit" form="terms-form" :disabled="saving || !canSave">
            {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
          </AppButton>
        </template>
      </AppDialog>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import SupplierDropdown from '@/modules/purchasing/forms/SupplierDropdown.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { DEFAULT_CURRENCY, formatCurrency } from '@/utils/formatters'
import service from '@/modules/studies/services/requests.service'

const TYPES = [
  { value: 'percent', label: 'نسبة' },
  { value: 'fixed', label: 'مبلغ ثابت' },
]
const SAMPLE = 1000000

const props = defineProps({
  terms: { type: Object, default: null },
  takenIds: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'supplier_id',
  'commission_value',
])

const form = reactive({
  supplier_id: props.terms?.supplier_id ?? null,
  commission_type: props.terms?.commission_type || 'percent',
  commission_value: props.terms?.commission_value ?? null,
  covers_repeat_orders: props.terms?.covers_repeat_orders || false,
  notes: props.terms?.notes || '',
})
const isPercent = computed(() => form.commission_type === 'percent')
const isTaken = computed(() => props.takenIds.includes(form.supplier_id))
const canSave = computed(() => Boolean(form.supplier_id && Number(form.commission_value)))

const save = async () => {
  if (saving.value || !canSave.value) return
  clearErrors()
  if (isPercent.value && Number(form.commission_value) > 100) {
    errors.value.commission_value = 'النسبة لا تزيد عن 100%.'
    return
  }
  saving.value = true
  try {
    const { data } = await service.saveTerms({ ...form })
    toast.success(data.message)
    emit('saved')
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
