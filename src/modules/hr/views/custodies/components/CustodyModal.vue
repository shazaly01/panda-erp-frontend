<!-- src/modules/hr/views/custodies/components/CustodyModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="isEditMode ? 'تعديل بيانات العهدة' : 'إضافة عهدة جديدة'"
    size="2xl"
    border-color="border-primary"
    :loading="isSaving"
  >
    <div class="space-y-4 text-right font-sans" dir="rtl">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <AppInput
          id="custody-item-name"
          v-model="form.item_name"
          label="اسم المعدة / العهدة *"
          placeholder="مثال: لابتوب Dell Latitude أو سيارة تويوتا"
          required
        />

        <AppDropdown
          id="custody-category"
          v-model="form.category_id"
          label="التصنيف"
          :options="categories"
          option-label="name"
          option-value="id"
          placeholder="اختر التصنيف (اختياري)"
          :show-clear="true"
        />

        <AppInput
          id="custody-brand"
          v-model="form.brand"
          label="الماركة / الشركة المصنعة"
          placeholder="مثال: Dell, Bosch, Toyota"
        />

        <AppInput
          id="custody-model"
          v-model="form.model"
          label="الموديل"
          placeholder="مثال: 5540 أو GSR-180"
        />

        <AppInput
          id="custody-reference"
          v-model="form.reference_number"
          label="الرقم التسلسلي / رقم اللوحة"
          placeholder="Serial Number / Plate"
          dir="ltr"
        />

        <AppCurrencyInput
          id="custody-estimated-value"
          v-model="form.estimated_value"
          label="القيمة التقديرية"
          placeholder="0"
        />

        <AppInput
          id="custody-purchase-date"
          v-model="form.purchase_date"
          label="تاريخ الشراء"
          type="date"
        />

        <AppDropdown
          id="custody-condition"
          v-model="form.condition"
          label="الحالة الفيزيائية"
          :options="CUSTODY_CONDITION_OPTIONS"
          option-label="name"
          option-value="id"
          placeholder="اختر الحالة"
        />
      </div>

      <!-- قسم التسليم الفوري (عند الإضافة فقط لسرعة تجربة المستخدم) -->
      <div
        v-if="!isEditMode"
        class="p-3.5 rounded-xl bg-surface-card border border-surface-border space-y-3"
      >
        <AppCheckbox
          id="custody-assign-now"
          v-model="assignNow"
          label="تسليم العهدة لموظف فوراً عند الحفظ (خطوة واحدة)"
        />

        <div v-if="assignNow" class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <AppDropdown
            id="custody-employee-id"
            v-model="form.employee_id"
            label="الموظف المستلم *"
            :options="employees"
            option-label="full_name"
            option-value="id"
            placeholder="اختر الموظف"
            :filter="true"
            filter-placeholder="ابحث بالاسم..."
          />

          <AppInput
            id="custody-received-date"
            v-model="form.received_date"
            label="تاريخ الاستلام"
            type="date"
          />

          <div class="md:col-span-2">
            <AppInput
              id="custody-assign-notes"
              v-model="form.assign_notes"
              label="ملاحظات التسليم (اختياري)"
              placeholder="مثال: تم التسليم مع الشاحن والحقيبة"
            />
          </div>
        </div>
      </div>

      <AppTextarea
        id="custody-notes"
        v-model="form.notes"
        label="ملاحظات عامة"
        placeholder="أي تفاصيل أو مواصفات إضافية للمعدة..."
        :rows="2"
      />
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{
          isEditMode ? 'حفظ التعديلات' : assignNow ? 'إضافة وتسليم للموظف' : 'إضافة العهدة'
        }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import { CUSTODY_CONDITION_OPTIONS } from '../custodyConstants'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  custodyToEdit: { type: Object, default: null },
  categories: { type: Array, default: () => [] },
  employees: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const custodyStore = useCustodyStore()

const isSaving = ref(false)
const assignNow = ref(true)
const isEditMode = computed(() => !!props.custodyToEdit)

const todayStr = () => new Date().toISOString().split('T')[0]

const defaultForm = () => ({
  item_name: '',
  category_id: null,
  brand: '',
  model: '',
  reference_number: '',
  purchase_date: '',
  estimated_value: '',
  condition: 'good',
  employee_id: null,
  received_date: todayStr(),
  assign_notes: '',
  notes: '',
})

const form = ref(defaultForm())

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen) return
    if (isEditMode.value) {
      const c = props.custodyToEdit
      form.value = {
        item_name: c.item_name || '',
        category_id: c.category_id || null,
        brand: c.brand || '',
        model: c.model || '',
        reference_number: c.reference_number || '',
        purchase_date: c.purchase_date || '',
        estimated_value: c.estimated_value ?? '',
        condition: c.condition || 'good',
        employee_id: c.employee_id || null,
        received_date: c.received_date || todayStr(),
        assign_notes: '',
        notes: c.notes || '',
      }
      assignNow.value = false
    } else {
      form.value = defaultForm()
      assignNow.value = true
    }
  },
  { immediate: true },
)

const close = () => {
  if (isSaving.value) return
  emit('update:modelValue', false)
}

const submit = async () => {
  if (!form.value.item_name?.trim()) {
    return toast.error('اسم المعدة أو العهدة مطلوب.')
  }

  if (!isEditMode.value && assignNow.value && !form.value.employee_id) {
    return toast.error('يرجى اختيار الموظف المستلم أو إلغاء خيار التسليم الفوري.')
  }

  isSaving.value = true
  try {
    const payload = {
      item_name: form.value.item_name.trim(),
      category_id: form.value.category_id || null,
      brand: form.value.brand?.trim() || null,
      model: form.value.model?.trim() || null,
      reference_number: form.value.reference_number?.trim() || null,
      purchase_date: form.value.purchase_date || null,
      estimated_value: form.value.estimated_value === '' ? 0 : Number(form.value.estimated_value),
      condition: form.value.condition || 'good',
      notes: form.value.notes?.trim() || null,
    }

    if (isEditMode.value) {
      await custodyStore.updateCustody(props.custodyToEdit.id, payload)
      toast.success('تم تحديث بيانات العهدة بنجاح.')
    } else {
      if (assignNow.value) {
        payload.employee_id = form.value.employee_id
        payload.received_date = form.value.received_date || todayStr()
        payload.assign_notes = form.value.assign_notes?.trim() || null
      }
      await custodyStore.createCustody(payload)
      toast.success(assignNow.value ? 'تم إضافة العهدة وتسليمها بنجاح.' : 'تم إضافة العهدة بنجاح.')
    }

    emit('update:modelValue', false)
    emit('saved')
  } catch (err) {
    toast.error(err.response?.data?.message || 'حدث خطأ أثناء حفظ العهدة.')
  } finally {
    isSaving.value = false
  }
}
</script>
