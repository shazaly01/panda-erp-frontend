<!-- src/modules/hr/views/appraisals/components/RatingNote.vue -->
<!-- سبب التقدير: مطلوب مع «ضعيف»، واختياري مع غيره فيبقى رابطاً صغيراً حتى يُطلب -->
<template>
  <div>
    <template v-if="required || modelValue || isOpen">
      <AppInput
        :id="id"
        :model-value="modelValue"
        :placeholder="required ? 'سبب التقدير الضعيف' : 'ملاحظة'"
        @update:model-value="$emit('update:modelValue', $event)"
      />
      <AppFieldError :message="showError && required && !modelValue.trim() ? 'اكتب السبب.' : ''" />
    </template>
    <button
      v-else
      type="button"
      class="py-1 text-xs font-bold text-text-muted hover:text-primary"
      @click="isOpen = true"
    >
      + ملاحظة
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'

defineProps({
  id: { type: String, required: true },
  modelValue: { type: String, required: true },
  required: { type: Boolean, default: false },
  showError: { type: Boolean, default: false },
})

defineEmits(['update:modelValue'])

const isOpen = ref(false)
</script>
