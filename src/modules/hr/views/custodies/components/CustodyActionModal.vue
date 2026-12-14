<!-- src/modules/hr/views/custodies/components/CustodyActionModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="actionMeta.title"
    size="lg"
    :border-color="actionMeta.borderColor"
    :loading="isSubmitting"
  >
    <div v-if="custody" class="space-y-4 text-right font-sans" dir="rtl">
      <!-- بطاقة تعريف مختصرة للعهدة -->
      <div class="p-3 rounded-xl bg-surface-card border border-surface-border flex flex-wrap justify-between items-center gap-2">
        <div>
          <span class="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-primary/10 text-primary ml-1.5">
            {{ custody.code }}
          </span>
          <span class="text-sm font-black text-text-primary">{{ custody.item_name }}</span>
          <p v-if="custody.employee" class="text-[11px] text-text-muted mt-0.5">
            بعهدة الموظف الحالي: <strong class="text-text-secondary">{{ custody.employee.full_name }}</strong>
          </p>
        </div>
        <span v-if="custody.reference_number" class="text-xs font-mono text-text-muted">
          SN: {{ custody.reference_number }}
        </span>
      </div>

      <!-- اختيار الموظف (في حالة التسليم أو النقل أو التسليم بعد الصيانة) -->
      <div v-if="actionType === 'assign'">
        <AppDropdown
          id="action-employee-id"
          v-model="form.employee_id"
          label="الموظف المستلم *"
          :options="employees"
          option-label="full_name"
          option-value="id"
          placeholder="اختر الموظف"
          :filter="true"
          filter-placeholder="ابحث بالاسم..."
        />
      </div>

      <div v-else-if="actionType === 'transfer'">
        <AppDropdown
          id="action-to-employee-id"
          v-model="form.to_employee_id"
          label="نقل العهدة إلى الموظف *"
          :options="transferTargetEmployees"
          option-label="full_name"
          option-value="id"
          placeholder="اختر الموظف المستلم"
          :filter="true"
          filter-placeholder="ابحث بالاسم..."
        />
      </div>

      <!-- خيارات الإرجاع (للمخزن أو لعهد الإدارة) -->
      <div v-if="actionType === 'return'" class="space-y-3">
        <div
          v-if="custody.can_return_to_warehouse"
          class="p-3.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200 dark:border-sky-500/30 space-y-3"
        >
          <AppCheckbox
            id="return-to-warehouse-toggle"
            v-model="form.return_to_warehouse"
            label="إرجاع فعلي إلى المخزن (إضافة +1 قطعة لرصيد المخزن وإقفال العهدة)"
          />

          <div v-if="form.return_to_warehouse">
            <AppDropdown
              id="return-warehouse-id"
              v-model="form.warehouse_id"
              label="المخزن المستلم *"
              :options="warehouses"
              option-label="name"
              option-value="id"
              placeholder="اختر المخزن"
              :loading="warehousesLoading"
            />
          </div>
        </div>

        <div v-if="!form.return_to_warehouse">
          <AppDropdown
            id="return-target-status"
            v-model="form.target_status"
            label="الحالة بعد الاستلام من الموظف"
            :options="returnTargetOptions"
            option-label="name"
            option-value="id"
          />
        </div>
      </div>

      <!-- خيارات الاستلام من الصيانة -->
      <div v-if="actionType === 'maintenance_out'" class="space-y-3">
        <AppDropdown
          id="maint-out-target"
          v-model="form.target_status"
          label="نتيجة الصيانة"
          :options="[
            { id: 'available', name: 'تم الإصلاح — متاحة للتسليم' },
            { id: 'damaged', name: 'تعذر الإصلاح — تالفة' },
          ]"
          option-label="name"
          option-value="id"
        />

        <AppDropdown
          v-if="form.target_status === 'available'"
          id="maint-out-employee"
          v-model="form.employee_id"
          label="تسليم مباشر لموظف بعد الصيانة (اختياري)"
          :options="employees"
          option-label="full_name"
          option-value="id"
          placeholder="تركها متاحة بدون تسليم"
          :filter="true"
          :show-clear="true"
        />
      </div>

      <!-- التاريخ والحالة الفيزيائية -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <AppInput
          id="action-date"
          v-model="form.action_date"
          label="تاريخ الحركة"
          type="date"
        />

        <AppDropdown
          v-if="!['mark_lost', 'retire'].includes(actionType)"
          id="action-condition"
          v-model="form.condition"
          label="حالة المعدة عند الحركة"
          :options="CUSTODY_CONDITION_OPTIONS"
          option-label="name"
          option-value="id"
        />
      </div>

      <AppTextarea
        id="action-notes"
        v-model="form.notes"
        label="ملاحظات الحركة"
        :placeholder="actionMeta.notesPlaceholder"
        :rows="2"
      />
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSubmitting">
        إلغاء
      </AppButton>
      <AppButton :variant="actionMeta.buttonVariant" size="sm" @click="submit" :disabled="isSubmitting">
        <span v-if="isSubmitting">جاري التنفيذ...</span>
        <span v-else>{{ actionMeta.buttonText }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import { useWarehouseStore } from '@/modules/inventory/stores/warehouseStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import { CUSTODY_CONDITION_OPTIONS } from '../custodyConstants'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  custody: { type: Object, default: null },
  actionType: { type: String, default: '' },
  employees: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'completed'])

const toast = useToast()
const custodyStore = useCustodyStore()
const warehouseStore = useWarehouseStore()
const { warehouses, loading: warehousesLoading } = storeToRefs(warehouseStore)

const isSubmitting = ref(false)
const todayStr = () => new Date().toISOString().split('T')[0]

const form = ref({
  employee_id: null,
  to_employee_id: null,
  action_date: todayStr(),
  condition: 'good',
  return_to_warehouse: false,
  warehouse_id: null,
  target_status: 'available',
  notes: '',
})

const returnTargetOptions = [
  { id: 'available', name: 'جيدة — إعادتها متاحة في عهد الشركة' },
  { id: 'in_maintenance', name: 'تحتاج صيانة — إرسال للصيانة' },
  { id: 'damaged', name: 'تالفة — تسجيلها كعهدة تالفة' },
]

const transferTargetEmployees = computed(() =>
  (props.employees || []).filter((e) => e.id !== props.custody?.employee_id),
)

const actionMeta = computed(() => {
  const map = {
    assign: {
      title: 'تسليم العهدة لموظف',
      buttonText: 'تأكيد التسليم',
      buttonVariant: 'primary',
      borderColor: 'border-primary',
      notesPlaceholder: 'مثال: تم التسليم بحالة ممتازة مع الملحقات...',
    },
    return: {
      title: 'استلام / إرجاع العهدة من الموظف',
      buttonText: 'تأكيد الاستلام',
      buttonVariant: 'success',
      borderColor: 'border-success',
      notesPlaceholder: 'حالة المعدة عند الاستلام وأي ملاحظات...',
    },
    transfer: {
      title: 'نقل العهدة إلى موظف آخر',
      buttonText: 'تأكيد النقل',
      buttonVariant: 'primary',
      borderColor: 'border-info',
      notesPlaceholder: 'سبب نقل العهدة بين الموظفين...',
    },
    maintenance_in: {
      title: 'إرسال العهدة إلى الصيانة',
      buttonText: 'إرسال للصيانة',
      buttonVariant: 'warning',
      borderColor: 'border-warning',
      notesPlaceholder: 'وصف العطل أو جهة الصيانة...',
    },
    maintenance_out: {
      title: 'استلام العهدة من الصيانة',
      buttonText: 'تأكيد الاستلام من الصيانة',
      buttonVariant: 'success',
      borderColor: 'border-success',
      notesPlaceholder: 'تفاصيل الإصلاح الذي تم...',
    },
    mark_damaged: {
      title: 'تسجيل تلف العهدة',
      buttonText: 'تسجيل التلف',
      buttonVariant: 'danger',
      borderColor: 'border-danger',
      notesPlaceholder: 'سبب التلف وهل هو ناتج عن استخدام عادي أم إهمال...',
    },
    mark_lost: {
      title: 'تسجيل فقدان العهدة',
      buttonText: 'تأكيد الفقدان',
      buttonVariant: 'danger',
      borderColor: 'border-danger',
      notesPlaceholder: 'ظروف وتاريخ اكتشاف الفقدان...',
    },
    retire: {
      title: 'تكهين / استبعاد العهدة نهائياً',
      buttonText: 'تأكيد التكهين',
      buttonVariant: 'danger',
      borderColor: 'border-danger',
      notesPlaceholder: 'سبب الاستبعاد النهائي من الخدمة...',
    },
  }
  return map[props.actionType] || map.assign
})

watch(
  () => props.modelValue,
  async (isOpen) => {
    if (!isOpen || !props.custody) return
    form.value = {
      employee_id: null,
      to_employee_id: null,
      action_date: todayStr(),
      condition: props.custody.condition || 'good',
      return_to_warehouse: false,
      warehouse_id: props.custody.warehouse_id || null,
      target_status: 'available',
      notes: '',
    }

    if (props.actionType === 'return' && props.custody.can_return_to_warehouse && warehouses.value.length === 0) {
      await warehouseStore.fetchWarehouses({ per_page: 100 })
    }
  },
  { immediate: true },
)

const close = () => {
  if (isSubmitting.value) return
  emit('update:modelValue', false)
}

const submit = async () => {
  if (!props.custody) return

  if (props.actionType === 'assign' && !form.value.employee_id) {
    return toast.error('يرجى اختيار الموظف المستلم.')
  }
  if (props.actionType === 'transfer' && !form.value.to_employee_id) {
    return toast.error('يرجى اختيار الموظف الجديد.')
  }
  if (props.actionType === 'return' && form.value.return_to_warehouse && !form.value.warehouse_id) {
    return toast.error('يرجى تحديد المخزن المستلم.')
  }

  const payload = {
    action_date: form.value.action_date || todayStr(),
    condition: form.value.condition,
    notes: form.value.notes?.trim() || null,
  }

  if (props.actionType === 'assign') {
    payload.employee_id = form.value.employee_id
  } else if (props.actionType === 'transfer') {
    payload.to_employee_id = form.value.to_employee_id
  } else if (props.actionType === 'return') {
    payload.return_to_warehouse = !!form.value.return_to_warehouse
    if (form.value.return_to_warehouse) {
      payload.warehouse_id = form.value.warehouse_id
    } else {
      payload.target_status = form.value.target_status
    }
  } else if (props.actionType === 'maintenance_out') {
    payload.target_status = form.value.target_status
    if (form.value.target_status === 'available' && form.value.employee_id) {
      payload.employee_id = form.value.employee_id
    }
  }

  isSubmitting.value = true
  try {
    await custodyStore.runCustodyAction(props.actionType, props.custody.id, payload)
    toast.success('تم تنفيذ الحركة بنجاح.')
    emit('update:modelValue', false)
    emit('completed')
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر تنفيذ الحركة المطلوبة.')
  } finally {
    isSubmitting.value = false
  }
}
</script>
