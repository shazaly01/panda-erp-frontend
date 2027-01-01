<!-- src/modules/clinic/components/CardFields.vue -->
<!-- أسئلة الكرت حسب نوع كل سؤال -->
<template>
  <template v-for="field in fields" :key="field.id">
    <TermPicker
      v-if="field.type === 'choice'"
      :id="`card-field-${scope}-${field.id}`"
      :label="field.label"
      :english-label="field.english_label || ''"
      :model-value="answers[field.id] || ''"
      :terms="field.terms || []"
      :list="{ category: 'field', fieldId: field.id }"
      :specialty-id="field.specialty_id"
      :disabled="disabled"
      :quick-count="quickCount"
      @update:model-value="$emit('change', field.id, $event)"
    />
    <PartialDateInput
      v-else-if="field.type === 'date'"
      :label="field.label"
      :english-label="field.english_label || ''"
      :model-value="answers[field.id] || ''"
      :disabled="disabled"
      @update:model-value="$emit('change', field.id, $event)"
    />
    <PregnancyInput
      v-else-if="field.type === 'pregnancy'"
      :label="field.label"
      :english-label="field.english_label || ''"
      :model-value="answers[field.id] || null"
      :disabled="disabled"
      @update:model-value="$emit('change', field.id, $event)"
    />
    <AppInput
      v-else
      :id="`card-field-${scope}-${field.id}`"
      :label="field.label"
      :model-value="answers[field.id] || ''"
      :disabled="disabled"
      maxlength="1000"
      @update:model-value="$emit('change', field.id, $event)"
      @keydown.enter.prevent
    />
  </template>
</template>

<script setup>
import AppInput from '@/components/ui/AppInput.vue'
import PartialDateInput from './PartialDateInput.vue'
import PregnancyInput from './PregnancyInput.vue'
import TermPicker from './TermPicker.vue'

defineOptions({ inheritAttrs: false })

defineProps({
  // تميّز معرّفات الحقول عند ظهور الأسئلة في مكانين
  scope: { type: String, required: true },
  fields: { type: Array, required: true },
  answers: { type: Object, required: true },
  quickCount: { type: Number, default: 6 },
  disabled: { type: Boolean, default: false },
})

defineEmits(['change'])
</script>
