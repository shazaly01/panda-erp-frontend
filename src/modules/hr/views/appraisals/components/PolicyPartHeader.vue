<!-- src/modules/hr/views/appraisals/components/PolicyPartHeader.vue -->
<!-- فتح جزء من التقييم أو إغلاقه، ووزنه من 100 -->
<template>
  <div class="flex items-start justify-between gap-4">
    <div>
      <AppCheckbox
        :id="`${id}-enabled`"
        :model-value="Number(weight) > 0"
        :label="label"
        @update:model-value="$emit('toggle', $event)"
      />
      <p class="mt-1 text-xs text-text-muted">{{ hint }}</p>
    </div>
    <AppInput
      v-if="Number(weight) > 0"
      :id="`${id}-weight`"
      class="w-24 shrink-0"
      type="number"
      label="من 100"
      :model-value="weight"
      @change="$emit('update:weight', Number($event.target.value))"
    />
  </div>
</template>

<script setup>
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppInput from '@/components/ui/AppInput.vue'

defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  hint: { type: String, required: true },
  weight: { type: [Number, String], required: true },
})

defineEmits(['update:weight', 'toggle'])
</script>
