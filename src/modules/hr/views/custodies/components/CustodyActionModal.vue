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
          <p v-if="source?.employee" class="text-[11px] text-text-muted mt-0.5">
            عند الموظف: <strong class="text-text-secondary">{{ source.employee.full_name }}</strong>
          </p>
        </div>
        <span v-if="custody.reference_number" class="text-xs font-mono text-text-muted">
          SN: {{ custody.reference_number }}
        </span>
      </div>

      <!-- من أي جزء تخرج الكمية، وكم -->
      <div v-if="sources.length > 1 || asksQuantity" class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <AppDropdown
          v-if="sources.length > 1"
          id="action-holding-id"
          v-model="form.holding_id"
          class="md:col-span-2"
          :label="sources[0].status === 'assigned' ? 'من أي موظف؟ *' : 'من أين؟ *'"
          :options="sourceOptions"
          option-label="name"
          option-value="id"
          placeholder="اختر"
          :show-clear="false"
          :filter="false"
        />
        <AppInput
          v-if="asksQuantity"
          id="action-quantity"
          v-model="form.quantity"
          :label="`الكمية * (المتاح ${source.quantity})`"
          type="number"
        />
      </div>

      <!-- التسليم: موظف أو أكثر، ولكل واحد كميته -->
      <div v-if="actionType === 'assign'" class="space-y-2">
        <div v-for="(line, index) in form.lines" :key="index" class="flex items-end gap-2">
          <div class="flex-1 min-w-0">
            <AppDropdown
              :id="`action-employee-id-${index}`"
              v-model="line.employee_id"
              :label="index === 0 ? 'الموظف المستلم *' : ''"
              :options="employeesFor(line)"
              option-label="full_name"
              option-value="id"
              placeholder="اختر الموظف"
              :filter="true"
              filter-placeholder="ابحث بالاسم..."
            />
          </div>
          <div v-if="source?.quantity > 1" class="w-24 shrink-0">
            <AppInput
              :id="`action-line-quantity-${index}`"
              v-model="line.quantity"
              :label="index === 0 ? 'الكمية *' : ''"
              type="number"
              input-class="text-center"
            />
          </div>
          <button
            v-if="form.lines.length > 1"
            type="button"
            class="w-7 h-[42px] shrink-0 rounded-lg text-danger hover:bg-danger/10 transition-colors cursor-pointer"
            aria-label="حذف هذا الموظف"
            @click="form.lines.splice(index, 1)"
          >
            ✕
          </button>
        </div>

        <div
          v-if="source?.quantity > 1"
          class="flex flex-wrap justify-between items-center gap-2 text-xs font-bold"
        >
          <button
            v-if="leftInStore > 0"
            type="button"
            class="text-primary hover:underline cursor-pointer"
            @click="form.lines.push({ employee_id: null, quantity: 1 })"
          >
            + موظف آخر
          </button>
          <span :class="leftInStore < 0 ? 'text-danger' : 'text-text-muted'">
            {{
              leftInStore < 0
                ? `المجموع أكبر من الموجود (${source.quantity})`
                : `الموجود ${source.quantity}، ويبقى ${leftInStore}`
            }}
          </span>
        </div>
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

      <!-- الإرجاع من مخزن العهد إلى مخزن البضاعة -->
      <AppDropdown
        v-if="isReturnToStock"
        id="return-warehouse-id"
        v-model="form.warehouse_id"
        label="المخزن المستلم *"
        :options="warehouses"
        option-label="name"
        option-value="id"
        placeholder="اختر المخزن"
        :loading="warehousesLoading"
      />

      <!-- خيارات الاستلام من الصيانة -->
      <div v-if="actionType === 'maintenance_out'" class="space-y-3">
        <AppDropdown
          id="maint-out-target"
          v-model="form.target_status"
          label="نتيجة الصيانة"
          :options="[
            { id: 'available', name: 'تم الإصلاح — ترجع للمخزن' },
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
          placeholder="تركها في المخزن بدون تسليم"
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
          v-if="!['assign', 'mark_lost', 'mark_damaged', 'retire'].includes(actionType)"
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
import {
  CUSTODY_CONDITION_OPTIONS,
  conditionAfterUse,
  describeHolding,
  getActionHoldings,
} from '../custodyConstants'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  custody: { type: Object, default: null },
  holdingId: { type: Number, default: null },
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
  holding_id: null,
  quantity: 1,
  lines: [],
  employee_id: null,
  to_employee_id: null,
  action_date: todayStr(),
  condition: 'good',
  warehouse_id: null,
  target_status: 'available',
  notes: '',
})

const isReturnToStock = computed(() => props.actionType === 'return_to_stock')

// الجزء المحدد من شاشة التفاصيل، أو كل الأجزاء الصالحة لهذه الحركة
const sources = computed(() => {
  const eligible = getActionHoldings(props.custody, props.actionType)
  return props.holdingId ? eligible.filter((h) => h.id === props.holdingId) : eligible
})
const sourceOptions = computed(() =>
  sources.value.map((h) => ({ id: h.id, name: describeHolding(h) })),
)
const source = computed(() => sources.value.find((h) => h.id === form.value.holding_id) || null)

// في التسليم تُكتب الكمية أمام كل موظف
const asksQuantity = computed(() => source.value?.quantity > 1 && props.actionType !== 'assign')
const leftInStore = computed(
  () =>
    (source.value?.quantity || 0) -
    form.value.lines.reduce((sum, line) => sum + (Number(line.quantity) || 0), 0),
)
const employeesFor = (line) =>
  props.employees.filter(
    (employee) =>
      employee.id === line.employee_id ||
      !form.value.lines.some((other) => other.employee_id === employee.id),
  )

const transferTargetEmployees = computed(() =>
  (props.employees || []).filter((e) => e.id !== source.value?.employee_id),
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
    return_to_stock: {
      title: 'إرجاع إلى مخزن البضاعة',
      buttonText: 'تأكيد الإرجاع',
      buttonVariant: 'success',
      borderColor: 'border-info',
      notesPlaceholder: 'سبب الإرجاع...',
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
      title: 'استبعاد العهدة نهائياً من الخدمة',
      buttonText: 'تأكيد الاستبعاد',
      buttonVariant: 'danger',
      borderColor: 'border-danger',
      notesPlaceholder: 'سبب الاستبعاد النهائي من الخدمة...',
    },
  }
  return map[props.actionType] || map.assign
})

// عند أكثر من مكان يختار المستخدم بنفسه، فلا تُسجَّل الحركة على موظف آخر بالخطأ.
// والتسليم كله من المخزن، فيبدأ من الجزء الأكبر (جديدة أو جيدة) ويُغيَّر عند الحاجة
const defaultSourceId = () => {
  if (sources.value.length === 1) return sources.value[0].id
  if (props.actionType !== 'assign' || !sources.value.length) return null
  return sources.value.reduce((big, h) => (h.quantity > big.quantity ? h : big)).id
}

watch(
  () => props.modelValue,
  async (isOpen) => {
    if (!isOpen || !props.custody) return
    form.value = {
      holding_id: defaultSourceId(),
      quantity: 1,
      lines: [{ employee_id: null, quantity: 1 }],
      employee_id: null,
      to_employee_id: null,
      action_date: todayStr(),
      condition: 'good',
      warehouse_id: props.custody.warehouse_id || null,
      target_status: 'available',
      notes: '',
    }

    if (isReturnToStock.value && warehouses.value.length === 0) {
      await warehouseStore.fetchWarehouses({ per_page: 100 })
    }
  },
  { immediate: true },
)

// كل جزء له حالته وكميته: ما عند الموظف يُنقل كله عادة، وغيره يبدأ من قطعة واحدة
watch(
  source,
  (holding) => {
    if (!holding) return
    const comesFromEmployee = holding.status === 'assigned'
    form.value.quantity = comesFromEmployee ? holding.quantity : 1
    form.value.condition = comesFromEmployee
      ? conditionAfterUse(holding.condition)
      : props.actionType === 'maintenance_out'
        ? 'good'
        : holding.condition || 'good'
  },
  { immediate: true },
)

const close = () => {
  if (isSubmitting.value) return
  emit('update:modelValue', false)
}

const submit = async () => {
  if (!props.custody) return

  if (!source.value) {
    return toast.error(
      sources.value.length ? 'حدّد من أين تخرج الكمية.' : 'لا توجد كمية متاحة لهذه الحركة.',
    )
  }
  const quantities =
    props.actionType === 'assign'
      ? form.value.lines.map((line) => Number(line.quantity))
      : [Number(form.value.quantity)]
  if (quantities.some((quantity) => !Number.isInteger(quantity) || quantity < 1)) {
    return toast.error('الكمية يجب أن تكون رقماً صحيحاً، واحداً على الأقل.')
  }
  if (quantities.reduce((sum, quantity) => sum + quantity, 0) > source.value.quantity) {
    return toast.error(`الكمية أكبر من الموجود (${source.value.quantity}).`)
  }
  if (props.actionType === 'assign' && form.value.lines.some((line) => !line.employee_id)) {
    return toast.error('يرجى اختيار الموظف المستلم.')
  }
  if (props.actionType === 'transfer' && !form.value.to_employee_id) {
    return toast.error('يرجى اختيار الموظف الجديد.')
  }
  if (isReturnToStock.value && !form.value.warehouse_id) {
    return toast.error('يرجى تحديد المخزن المستلم.')
  }

  const payload = {
    holding_id: source.value.id,
    action_date: form.value.action_date || todayStr(),
    notes: form.value.notes?.trim() || null,
  }
  if (props.actionType === 'assign') {
    payload.lines = form.value.lines.map((line) => ({
      employee_id: line.employee_id,
      quantity: Number(line.quantity),
    }))
  } else {
    payload.quantity = quantities[0]
    payload.condition = form.value.condition
  }

  if (props.actionType === 'transfer') {
    payload.to_employee_id = form.value.to_employee_id
  } else if (isReturnToStock.value) {
    payload.return_to_warehouse = true
    payload.warehouse_id = form.value.warehouse_id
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
