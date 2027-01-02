<!-- src/modules/studies/components/ChangePercent.vue -->
<!-- نسبة تغير بكلمة: زاد أو نزل، بدل الإشارة السالبة -->
<template>
  <div>
    <label :for="id" class="mb-1.5 block text-xs font-semibold text-text-muted">{{ label }}</label>
    <div class="flex items-center gap-2">
      <div class="flex shrink-0 overflow-hidden rounded-lg border border-surface-border">
        <button
          v-for="option in DIRECTIONS"
          :key="option.sign"
          type="button"
          class="h-[40px] px-3 text-xs font-bold transition-colors"
          :class="
            sign === option.sign
              ? 'bg-primary/10 text-primary'
              : 'bg-surface-section text-text-muted hover:text-text-primary'
          "
          :aria-pressed="sign === option.sign"
          @click="turn(option.sign)"
        >
          {{ option.label }}
        </button>
      </div>
      <AppCurrencyInput
        :id="id"
        :model-value="amount"
        symbol="%"
        @update:model-value="write(sign, $event)"
      />
    </div>
    <AppFieldError :message="error" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'

const DIRECTIONS = [
  { sign: -1, label: 'نزل' },
  { sign: 1, label: 'زاد' },
]

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  error: { type: String, default: '' },
  startsDown: { type: Boolean, default: false }, // الاتجاه المعتاد قبل كتابة الرقم
})

const model = defineModel({ type: [Number, String], default: '' })

const sign = ref(Number(model.value) ? Math.sign(model.value) : props.startsDown ? -1 : 1)
watch(model, (value) => {
  if (Number(value)) sign.value = Math.sign(value)
})

const amount = computed(() =>
  model.value === '' || model.value === null ? '' : Math.abs(Number(model.value)),
)

const write = (direction, value) => {
  model.value = value === null || value === '' ? '' : direction * Number(value)
}
const turn = (direction) => {
  sign.value = direction
  write(direction, amount.value)
}
</script>
