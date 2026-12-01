<!--src\components\ui\AppTextarea.vue-->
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

    <textarea
      :id="id"
      :value="modelValue"
      @input="$emit('update:modelValue', $event.target.value)"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      :dir="dir"
      :rows="rows"
      class="block w-full rounded-lg py-2.5 px-3 text-sm font-bold transition-all duration-200 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-text-primary placeholder:text-text-muted/65 placeholder:font-normal shadow-2xs hover:border-primary/70 focus:outline-none focus:bg-surface-section dark:focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60 disabled:cursor-not-allowed resize-none"
    ></textarea>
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
    type: String,
    default: '',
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
  rows: {
    type: [String, Number],
    default: 3,
  },
})

defineEmits(['update:modelValue'])
</script>
