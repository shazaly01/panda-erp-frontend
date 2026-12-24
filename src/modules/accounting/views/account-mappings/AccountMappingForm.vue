<template>
  <form @submit.prevent="handleSubmit">
    <div class="space-y-5">
      <div class="p-4 rounded-xl border border-surface-border bg-surface-section/30 space-y-4">
        <div>
          <h4 class="text-sm font-bold text-primary">معلومات مفتاح الربط</h4>
          <p class="text-xs text-text-muted mt-1">
            <template v-if="isEditMode && isSystemMapping">
              هذه البيانات النظامية محمية ولا يمكن تغيير مفتاحها، يتم توجيه الحساب المرتبط بها فقط.
            </template>
            <template v-else-if="isEditMode">
              مفتاح مخصص: يمكنك تعديل الاسم التوضيحي والحساب المحاسبي المرتبط به.
            </template>
            <template v-else>
              أضف مفتاح ربط محاسبي مخصص لربط إعدادات النظام بحساب فرعي محدد في شجرة الحسابات.
            </template>
          </p>
        </div>

        <template v-if="!isEditMode">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label for="mapping-prefix" class="block text-sm font-medium text-text-primary mb-1.5">
                تصنيف / موديول المفتاح
              </label>
              <select
                id="mapping-prefix"
                v-model="selectedPrefix"
                class="w-full rounded-lg border border-surface-border bg-surface-base px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              >
                <option v-for="opt in prefixOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>
            </div>

            <AppInput
              id="mapping-suffix"
              label="الرمز الإنجليزي (Suffix)"
              v-model="keySuffix"
              placeholder="مثال: custom_payable"
              dir="ltr"
              required
            />
          </div>

          <div
            class="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface-base border border-surface-border text-xs"
          >
            <span class="text-text-muted">المفتاح النهائي (Key):</span>
            <span class="font-mono font-bold text-primary" dir="ltr">{{ composedKey }}</span>
          </div>

          <AppInput
            id="mapping-name-create"
            label="الاسم التوضيحي للتوجيه"
            v-model="form.name"
            placeholder="مثال: حساب ذمم استقطاعات خارجية"
            required
          />
        </template>

        <template v-else>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <AppInput
              id="mapping-name"
              label="اسم التوجيه"
              v-model="form.name"
              :disabled="isSystemMapping"
              required
            />

            <AppInput
              id="mapping-key"
              label="المفتاح النظامي (Key)"
              v-model="form.key"
              disabled
              dir="ltr"
            />
          </div>
        </template>
      </div>

      <div class="grid grid-cols-1 gap-5">
        <AccountCandidateSelect
          id="account-id"
          label="الحساب المحاسبي المرتبط"
          v-model="form.account_id"
          :candidates="expectsGroupAccount ? groupCandidates : candidates"
          required
        />

        <p v-if="expectsGroupAccount" class="text-[11px] text-orange-500 mt-1">
          * هذا المفتاح يُربط بحساب رئيسي: تُنشأ داخله حسابات الخزائن أو البنوك الجديدة تلقائياً، ولا تُسجَّل
          عليه قيود مباشرة.
        </p>
        <p v-else class="text-[11px] text-orange-500 mt-1">
          * سيتم توجيه القيود الآلية الخاصة بهذا المفتاح إلى الحساب الفرعي المختار فوراً.
        </p>
      </div>
    </div>

    <div class="mt-8 flex justify-end space-x-3 space-x-reverse">
      <AppButton type="button" variant="secondary" @click="handleCancel"> إلغاء </AppButton>
      <AppButton type="submit" :disabled="isSaving || !isFormValid">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التوجيه المحاسبي' : 'إنشاء مفتاح الربط' }}</span>
      </AppButton>
    </div>
  </form>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AccountCandidateSelect from '@/modules/accounting/components/selects/AccountCandidateSelect.vue'

const props = defineProps({
  initialData: { type: Object, default: null },
  defaultPrefix: { type: String, default: 'hr' },
  isSaving: { type: Boolean, default: false },
  candidates: { type: Array, default: () => [] },
  // الحسابات الرئيسية لمفاتيح المجلّدات
  groupCandidates: { type: Array, default: () => [] },
})

const emit = defineEmits(['submit', 'cancel'])

const prefixOptions = [
  { value: 'hr', label: 'الموارد البشرية والرواتب (hr_)' },
  { value: 'tax', label: 'الضرائب (tax_)' },
  { value: 'treasury', label: 'الخزينة والبنوك (treasury_)' },
  { value: 'sales', label: 'المبيعات والعملاء (sales_)' },
  { value: 'purchases', label: 'المشتريات والموردين (purchases_)' },
  { value: 'inventory', label: 'المخزون (inventory_)' },
  { value: 'custom', label: 'مفاتيح مخصصة عامة (custom_)' },
]

const form = ref({
  id: null,
  name: '',
  key: '',
  account_id: '',
  is_system: true,
})

const selectedPrefix = ref('hr')
const keySuffix = ref('')

const isEditMode = computed(() => Boolean(form.value.id))
const isSystemMapping = computed(() => form.value.is_system !== false)
const expectsGroupAccount = computed(() => Boolean(isEditMode.value && props.initialData?.expects_group_account))

const sanitizedSuffix = computed(() =>
  (keySuffix.value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, ''),
)

const composedKey = computed(() => {
  if (!sanitizedSuffix.value) return `${selectedPrefix.value}_...`
  const prefix = `${selectedPrefix.value}_`
  return sanitizedSuffix.value.startsWith(prefix)
    ? sanitizedSuffix.value
    : `${prefix}${sanitizedSuffix.value}`
})

const isFormValid = computed(() => {
  if (!form.value.account_id) return false
  if (isEditMode.value) {
    return Boolean(form.value.name?.trim())
  }
  return Boolean(form.value.name?.trim()) && sanitizedSuffix.value.length >= 2
})

watch(
  () => props.initialData,
  (newData) => {
    if (newData?.id) {
      form.value = {
        id: newData.id,
        name: newData.name || '',
        key: newData.key || '',
        account_id: newData.account_id || '',
        is_system: newData.is_system !== false,
      }
    } else {
      const allowedPrefixes = prefixOptions.map((o) => o.value)
      selectedPrefix.value = allowedPrefixes.includes(props.defaultPrefix)
        ? props.defaultPrefix
        : 'hr'
      keySuffix.value = ''
      form.value = {
        id: null,
        name: '',
        key: '',
        account_id: '',
        is_system: false,
      }
    }
  },
  { immediate: true, deep: true },
)

const handleSubmit = () => {
  if (!isFormValid.value) return
  emit('submit', {
    id: form.value.id,
    name: form.value.name.trim(),
    key: isEditMode.value ? form.value.key : composedKey.value,
    account_id: form.value.account_id,
  })
}

const handleCancel = () => {
  emit('cancel')
}
</script>
