<!-- src/modules/hr/views/leaves/components/LeaveRequestForm.vue -->
<template>
  <div class="space-y-4 text-right" dir="rtl">
    <div v-if="!isSelf">
      <AppDropdown
        id="leave-employee"
        label="الموظف"
        :model-value="modelValue.employee_id"
        :options="employeeStore.employees"
        option-label="full_name"
        option-value="id"
        placeholder="-- اختر الموظف --"
        :disabled="isEditMode"
        required
        @update:model-value="updateField('employee_id', $event)"
      />
      <AppFieldError :message="errors.employee_id" />
    </div>

    <div>
      <AppDropdown
        id="leave-type"
        label="نوع الإجازة"
        :model-value="modelValue.leave_type_id"
        :options="types"
        option-label="name"
        option-value="id"
        placeholder="-- اختر نوع الإجازة --"
        required
        @update:model-value="updateField('leave_type_id', $event)"
      />
      <AppFieldError :message="errors.leave_type_id" />
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <AppInput
          id="leave-start-date"
          type="date"
          label="من تاريخ"
          :model-value="modelValue.start_date"
          required
          @update:model-value="updateStart"
        />
        <AppFieldError :message="errors.start_date" />
      </div>
      <div>
        <AppInput
          id="leave-end-date"
          type="date"
          label="إلى تاريخ"
          :model-value="modelValue.end_date"
          required
          @update:model-value="updateField('end_date', $event)"
        />
        <AppFieldError :message="errors.end_date" />
      </div>
    </div>

    <!-- المدة وأثرها على الرصيد قبل الإرسال -->
    <div
      v-if="days > 0"
      class="rounded-xl border border-surface-border bg-surface-card p-3.5 text-sm"
      aria-live="polite"
    >
      <p class="font-bold text-text-primary">المدة: {{ daysLabel(days) }}</p>
      <p v-if="selectedType && !selectedType.is_paid" class="mt-1 text-text-secondary">
        إجازة بدون راتب: تُخصم أيامها من الراتب.
      </p>
      <template v-else-if="balance">
        <p v-if="left >= 0" class="mt-1 text-text-secondary">
          يتبقى من الرصيد بعدها: <strong class="text-text-primary">{{ daysLabel(left) }}</strong>
        </p>
        <p v-else class="mt-1 font-bold text-danger">
          الرصيد لا يكفي. المتاح: {{ daysLabel(available) }}
        </p>
        <p v-if="reserved > 0" class="mt-1 text-xs text-text-muted">
          بعد حجز {{ daysLabel(reserved) }} لطلبات أخرى معلقة.
        </p>
      </template>
    </div>

    <div>
      <AppTextarea
        id="leave-reason"
        label="السبب (اختياري)"
        :model-value="modelValue.reason"
        rows="2"
        maxlength="500"
        @update:model-value="updateField('reason', $event)"
      />
      <AppFieldError :message="errors.reason" />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useEmployeeStore } from '@/modules/hr/stores/employeeStore'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import { countDays, daysLabel } from '../leaveDisplay'

const props = defineProps({
  modelValue: { type: Object, required: true },
  types: { type: Array, required: true },
  // أرصدة الموظف: [{ leave_type_id, year, remaining, pending }]
  balances: { type: Array, default: () => [] },
  // أيام الطلب نفسه وهو يُعدَّل، فلا تُحسب محجوزة عليه
  ownPending: { type: Object, default: null },
  errors: { type: Object, default: () => ({}) },
  isEditMode: { type: Boolean, default: false },
  isSelf: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const employeeStore = useEmployeeStore()

onMounted(() => {
  if (!props.isSelf && employeeStore.employees.length === 0) {
    employeeStore.fetchEmployees({ per_page: 500, is_active: 1 })
  }
})

const updateField = (field, value) =>
  emit('update:modelValue', { ...props.modelValue, [field]: value })

// تغيير البداية إلى ما بعد النهاية ينقل النهاية معها
const updateStart = (start) => {
  const end = props.modelValue.end_date
  emit('update:modelValue', {
    ...props.modelValue,
    start_date: start,
    end_date: !end || end < start ? start : end,
  })
}

const days = computed(() => countDays(props.modelValue.start_date, props.modelValue.end_date))
const selectedType = computed(() =>
  props.types.find((type) => type.id === props.modelValue.leave_type_id),
)

// إجازة بين سنتين تُخصم من رصيدين، فيحسبها الخادم وحده
const balance = computed(() => {
  const year = props.modelValue.start_date?.slice(0, 4)
  if (year !== props.modelValue.end_date?.slice(0, 4)) return null
  return props.balances.find(
    (item) => item.leave_type_id === props.modelValue.leave_type_id && String(item.year) === year,
  )
})
const reserved = computed(() => {
  if (!balance.value) return 0
  const own = props.ownPending?.leave_type_id === balance.value.leave_type_id
  return balance.value.pending - (own ? props.ownPending.total_days : 0)
})
const available = computed(() => Math.max(0, (balance.value?.remaining ?? 0) - reserved.value))
const left = computed(() => available.value - days.value)
</script>
