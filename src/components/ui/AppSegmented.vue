<!-- src/components/ui/AppSegmented.vue -->
<!-- اختيار واحد من خيارات قليلة ظاهرة، أو تبويبات داخل الصفحة -->
<template>
  <div
    class="grid gap-2"
    :style="{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="min-h-[42px] rounded-lg border px-2 py-1.5 text-sm font-bold transition-colors"
      :class="
        modelValue === option.value
          ? 'border-primary bg-primary/10 text-primary'
          : 'border-surface-border bg-surface-section text-text-secondary hover:border-primary/70'
      "
      :aria-pressed="modelValue === option.value"
      @click="$emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<script setup>
defineProps({
  modelValue: { type: String, default: null },
  // [{ value, label }]
  options: { type: Array, required: true },
})

defineEmits(['update:modelValue'])
</script>
