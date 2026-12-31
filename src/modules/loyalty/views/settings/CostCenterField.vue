<!-- src/modules/loyalty/views/settings/CostCenterField.vue -->
<template>
  <div>
    <AppDropdown
      id="loyalty-cost-center"
      :model-value="modelValue"
      label="مركز تكلفة مصروف الولاء"
      :options="options"
      placeholder="اختر مركز التكلفة"
      :disabled="disabled"
      @update:model-value="$emit('update:modelValue', $event)"
    />
    <AppFieldError :message="error" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import costCenterService from '@/modules/accounting/services/costCenter.service'

const props = defineProps({
  modelValue: { type: Number, default: null },
  currentName: { type: String, default: '' },
  error: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})
defineEmits(['update:modelValue'])

const centers = ref([])

// المركز المحفوظ يظهر باسمه حتى لمن لا يرى قائمة المراكز
const options = computed(() =>
  props.modelValue && !centers.value.some((item) => item.id === props.modelValue)
    ? [...centers.value, { id: props.modelValue, name: props.currentName }]
    : centers.value,
)

const flatten = (rows) => rows.flatMap((row) => [row, ...flatten(row.children || [])])

onMounted(async () => {
  try {
    const { data } = await costCenterService.get()
    centers.value = flatten(data.data)
      .filter((item) => item.is_active)
      .map((item) => ({ id: item.id, name: `${item.code} — ${item.name}` }))
  } catch (error) {
    // يبقى المركز المحفوظ كما هو
    console.error('تعذر تحميل مراكز التكلفة:', error)
  }
})
</script>
