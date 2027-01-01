<!-- src/modules/clinic/components/PartialDateInput.vue -->
<!-- تاريخ بقدر ما يذكر المريض: سنة، أو شهر وسنة، أو يوم كامل -->
<template>
  <div class="space-y-2">
    <p class="flex items-baseline gap-2">
      <span class="text-sm font-extrabold text-text-primary">{{ label }}</span>
      <span v-if="englishLabel" class="text-xs font-semibold text-text-muted" dir="ltr">
        {{ englishLabel }}
      </span>
      <span v-if="modelValue" class="text-sm font-bold text-primary ms-auto">
        {{ formatPartialDate(modelValue) }}
      </span>
    </p>

    <div class="grid grid-cols-3 gap-1.5">
      <button
        v-for="choice in shortcuts"
        :key="choice.label"
        type="button"
        :disabled="disabled"
        class="h-11 rounded-xl text-sm font-bold border cursor-pointer"
        :class="
          modelValue === choice.date
            ? 'bg-primary/10 text-primary border-primary'
            : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary'
        "
        @click="$emit('update:modelValue', modelValue === choice.date ? '' : choice.date)"
      >
        {{ choice.label }}
      </button>
    </div>

    <div class="grid grid-cols-[1fr_1.4fr_1.2fr] gap-1.5">
      <select
        v-model="day"
        :disabled="disabled || !month"
        aria-label="اليوم"
        :class="inputClass"
        @change="save"
      >
        <option value="">اليوم</option>
        <option v-for="value in dayCount" :key="value" :value="pad(value)">{{ value }}</option>
      </select>
      <select
        v-model="month"
        :disabled="disabled"
        aria-label="الشهر"
        :class="inputClass"
        @change="save"
      >
        <option value="">الشهر</option>
        <option v-for="value in 12" :key="value" :value="pad(value)">
          {{ value }} - {{ monthNames[value - 1] }}
        </option>
      </select>
      <input
        v-model="year"
        type="text"
        inputmode="numeric"
        maxlength="4"
        :disabled="disabled"
        placeholder="السنة"
        aria-label="السنة"
        :class="inputClass"
        @input="save"
      />
    </div>

    <p v-if="errorText" class="text-xs font-bold text-danger">{{ errorText }}</p>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { addDays, today } from '@/modules/clinic/dates'
import { formatPartialDate } from '@/modules/clinic/card'

const props = defineProps({
  label: { type: String, required: true },
  englishLabel: { type: String, default: '' },
  modelValue: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const inputClass =
  'block w-full h-11 rounded-xl px-2 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-sm font-bold text-text-primary text-center focus:border-primary focus:outline-none disabled:opacity-50'

const pad = (value) => String(value).padStart(2, '0')
const monthFormat = new Intl.DateTimeFormat('ar-EG', { month: 'long' })
const monthNames = Array.from({ length: 12 }, (_, index) =>
  monthFormat.format(new Date(2024, index, 1)),
)

const shortcuts = computed(() => [
  { label: 'اليوم', date: today() },
  { label: 'أمس', date: addDays(today(), -1) },
  { label: 'قبل أسبوع', date: addDays(today(), -7) },
])

const year = ref('')
const month = ref('')
const day = ref('')
const errorText = ref('')

const dayCount = computed(() =>
  new Date(Number(year.value) || 2024, Number(month.value) || 1, 0).getDate(),
)

const compose = () => [year.value, month.value, day.value].filter(Boolean).join('-')

watch(
  () => props.modelValue,
  (value) => {
    if ((value || '') === compose()) return
    const [nextYear = '', nextMonth = '', nextDay = ''] = String(value || '').split('-')
    year.value = nextYear
    month.value = nextMonth
    day.value = nextDay
    errorText.value = ''
  },
  { immediate: true },
)

const save = () => {
  errorText.value = ''
  year.value = year.value.replace(/\D/g, '')
  if (!month.value) day.value = ''
  // اختار الشهر وحده: أقرب شهر مضى بهذا الاسم
  if (month.value && !year.value) {
    const [thisYear, thisMonth] = today().split('-')
    year.value = String(month.value > thisMonth ? Number(thisYear) - 1 : thisYear)
  }
  if (Number(day.value) > dayCount.value) day.value = ''

  if (!year.value) return emit('update:modelValue', '')
  if (year.value.length < 4) return

  const value = compose()
  if (Number(year.value) < 1900 || value > today().slice(0, value.length)) {
    errorText.value = 'التاريخ يجب أن يكون في الماضي.'
    return
  }
  emit('update:modelValue', value)
}
</script>
