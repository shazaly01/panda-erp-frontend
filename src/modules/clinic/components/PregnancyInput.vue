<!-- src/modules/clinic/components/PregnancyInput.vue -->
<!-- سبب الزيارة وآخر دورة. عمر الحمل وموعد الولادة يحسبهما الخادم -->
<template>
  <div class="space-y-2">
    <p class="flex items-baseline gap-2">
      <span class="text-sm font-extrabold text-text-primary">{{ label }}</span>
      <span v-if="englishLabel" class="text-xs font-semibold text-text-muted" dir="ltr">
        {{ englishLabel }}
      </span>
    </p>

    <AppSegmented
      :model-value="value.status"
      :options="PREGNANCY_STATUSES"
      :class="{ 'opacity-60 pointer-events-none': disabled }"
      @update:model-value="change({ status: value.status === $event ? null : $event })"
    />

    <div class="grid grid-cols-[1fr_auto] gap-1.5">
      <label class="space-y-1">
        <span class="text-xs font-bold text-text-muted">أول يوم في آخر دورة</span>
        <input
          :value="value.lmp || ''"
          type="date"
          :max="today()"
          :disabled="disabled"
          dir="ltr"
          class="block w-full h-11 rounded-xl px-3 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-sm font-mono font-bold text-text-primary text-center focus:border-primary focus:outline-none"
          @change="changeDate($event.target.value)"
        />
      </label>
      <button
        type="button"
        :disabled="disabled || !value.lmp"
        :aria-pressed="value.is_approximate"
        class="self-end h-11 px-3.5 rounded-xl text-sm font-bold border cursor-pointer disabled:opacity-50"
        :class="
          value.is_approximate
            ? 'bg-primary/10 text-primary border-primary'
            : 'bg-surface-card text-text-secondary border-surface-border'
        "
        @click="change({ is_approximate: !value.is_approximate })"
      >
        تقريباً
      </button>
    </div>

    <p v-if="errorText" class="text-xs font-bold text-danger">{{ errorText }}</p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import { today } from '@/modules/clinic/dates'
import { PREGNANCY_STATUSES } from '@/modules/clinic/card'

const props = defineProps({
  label: { type: String, required: true },
  englishLabel: { type: String, default: '' },
  modelValue: { type: Object, default: null },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const errorText = ref('')
const value = computed(() => ({
  status: null,
  lmp: null,
  is_approximate: false,
  ...props.modelValue,
}))

const change = (changes) => {
  const next = { ...value.value, ...changes }
  emit('update:modelValue', next.status || next.lmp ? next : null)
}

const changeDate = (date) => {
  errorText.value = ''
  if (date && (date > today() || date < '1950')) {
    errorText.value = 'تاريخ آخر دورة يجب أن يكون في الماضي.'
    return
  }
  change({ lmp: date || null, is_approximate: date ? value.value.is_approximate : false })
}
</script>
