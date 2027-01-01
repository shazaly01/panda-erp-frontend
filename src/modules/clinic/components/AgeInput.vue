<!-- src/modules/clinic/components/AgeInput.vue -->
<!-- العمر كما يقوله المريض، ويُحفظ تاريخ ميلاد تقريبياً. من يعرف تاريخ ميلاده يكتبه -->
<template>
  <div class="space-y-1.5">
    <div class="flex items-center justify-between gap-2">
      <label :for="id" class="text-sm font-extrabold text-text-primary">
        {{ isExact ? 'تاريخ الميلاد' : 'العمر' }}
      </label>
      <button
        type="button"
        class="text-xs font-bold text-primary cursor-pointer py-1"
        @click="isExact = !isExact"
      >
        {{ isExact ? 'أدخل العمر فقط' : 'أعرف تاريخ الميلاد' }}
      </button>
    </div>

    <input
      v-if="isExact"
      :id="id"
      type="date"
      :value="birthDate"
      :max="today()"
      dir="ltr"
      :class="inputClass"
      @change="changeBirthDate($event.target.value)"
    />
    <div v-else class="grid grid-cols-[1fr_auto] gap-1.5">
      <input
        :id="id"
        v-model="age"
        type="text"
        inputmode="numeric"
        maxlength="3"
        placeholder="مثال: 34"
        :class="inputClass"
        @input="changeAge"
        @keydown.enter.prevent="$emit('submit')"
      />
      <AppSegmented v-model="unit" :options="units" class="w-36" @update:model-value="changeAge" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import { parseDate, toDateString, today } from '@/modules/clinic/dates'

const props = defineProps({
  id: { type: String, required: true },
  birthDate: { type: String, default: '' },
  isApproximate: { type: Boolean, default: false },
})
// { birth_date, birth_date_is_approximate }
const emit = defineEmits(['change', 'submit'])

const inputClass =
  'block w-full h-[42px] rounded-lg px-3 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-sm font-bold text-text-primary text-center focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none'
const units = [
  { value: 'years', label: 'سنة' },
  { value: 'months', label: 'شهر' },
]

const isExact = ref(false)
const age = ref('')
const unit = ref('years')

const monthsSince = (value) => {
  const birth = parseDate(value)
  const now = new Date()
  const months = (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth()
  return now.getDate() < birth.getDate() ? months - 1 : months
}

const birthDateFromAge = () => {
  const date = new Date()
  const months = Number(age.value) * (unit.value === 'years' ? 12 : 1)
  const dayOfMonth = date.getDate()
  date.setDate(1)
  date.setMonth(date.getMonth() - months)
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  date.setDate(Math.min(dayOfMonth, lastDay))
  return toDateString(date)
}

watch(
  () => props.birthDate,
  (value) => {
    if (!value) {
      age.value = ''
      isExact.value = false
      return
    }
    isExact.value = !props.isApproximate
    if (age.value && birthDateFromAge() === value) return
    const months = Math.max(monthsSince(value), 0)
    unit.value = months < 24 ? 'months' : 'years'
    age.value = String(unit.value === 'months' ? months : Math.floor(months / 12))
  },
  { immediate: true },
)

const changeAge = () => {
  age.value = age.value.replace(/\D/g, '')
  const isValid = age.value !== '' && Number(age.value) <= (unit.value === 'years' ? 120 : 999)
  emit('change', {
    birth_date: isValid ? birthDateFromAge() : '',
    birth_date_is_approximate: isValid,
  })
}

const changeBirthDate = (value) => {
  if (value && (value > today() || value < '1900')) return
  emit('change', { birth_date: value, birth_date_is_approximate: false })
}
</script>
