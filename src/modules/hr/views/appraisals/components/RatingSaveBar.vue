<!-- src/modules/hr/views/appraisals/components/RatingSaveBar.vue -->
<!-- شريط الحفظ الثابت أسفل ورقة التقييم -->
<template>
  <div
    class="sticky bottom-0 z-10 flex items-center justify-between gap-3 rounded-xl border border-surface-border bg-surface-section p-3 shadow-lg"
  >
    <p class="text-sm font-bold text-text-secondary">
      <template v-if="unratedCount">لم يُقيَّم بعد: {{ unratedCount }}</template>
      <template v-else>قُيّم الجميع</template>
    </p>
    <AppButton class="min-w-[9rem]" :disabled="!changedCount || saving" @click="$emit('save')">
      <template v-if="saving">جارٍ الحفظ...</template>
      <template v-else-if="changedCount">حفظ التقييم ({{ changedCount }})</template>
      <template v-else>حفظ التقييم</template>
    </AppButton>
  </div>
</template>

<script setup>
import AppButton from '@/components/ui/AppButton.vue'

defineProps({
  changedCount: { type: Number, required: true },
  unratedCount: { type: Number, required: true },
  saving: { type: Boolean, default: false },
})

defineEmits(['save'])
</script>
