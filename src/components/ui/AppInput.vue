<!--src\components\ui\AppInput.vue-->
<template>
  <div>
    <div v-if="label" class="flex justify-between items-center mb-1.5">
      <label
        :for="id"
        class="block text-xs font-semibold text-text-muted tracking-normal select-none"
      >
        {{ label }}
      </label>
      <slot name="label-append"></slot>
    </div>
    <input
      :id="id"
      :type="type"
      :value="modelValue"
      @input="$emit('update:modelValue', $event.target.value)"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      :dir="dir"
      :class="[
        'block w-full rounded-lg px-3 transition-all duration-200 text-sm focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed',
        variant === 'sales'
          ? 'bg-transparent border-0 text-text-primary placeholder:text-text-muted focus:ring-0 p-0'
          : 'h-[42px] bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-text-primary font-bold placeholder:text-text-muted/65 placeholder:font-normal shadow-2xs hover:border-primary/70 focus:bg-surface-section dark:focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20',
        inputClass,
      ]"
    />
  </div>
</template>

<script setup>
defineProps({
  id: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    default: '',
  },
  modelValue: {
    type: [String, Number],
    default: '',
  },
  type: {
    type: String,
    default: 'text',
  },
  placeholder: {
    type: String,
    default: '',
  },
  required: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  dir: {
    type: String,
    default: null,
  },
  inputClass: {
    type: String,
    default: '',
  },
  variant: {
    type: String,
    default: 'default',
  },
})

defineEmits(['update:modelValue'])
</script>
