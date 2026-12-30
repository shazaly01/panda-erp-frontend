<!-- src/modules/hr/views/leaves/components/PayrollConfirm.vue -->
<!-- الراتب مُرحّل ولن يتغير من نفسه: يقر المستخدم أنه عرف قبل أن يكمل -->
<template>
  <label
    class="flex cursor-pointer items-start gap-3 rounded-xl border border-warning/50 bg-warning/10 p-3.5 text-sm text-text-primary"
  >
    <input
      type="checkbox"
      class="mt-0.5 h-5 w-5 shrink-0 accent-primary"
      :checked="modelValue"
      @change="$emit('update:modelValue', $event.target.checked)"
    />
    <span>
      {{ notice }}
      <strong class="mt-1 block">علمت، أكمل.</strong>
    </span>
  </label>
</template>

<script setup>
defineProps({
  modelValue: { type: Boolean, default: false },
  notice: { type: String, required: true },
})

defineEmits(['update:modelValue'])
</script>
