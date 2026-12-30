<!-- src/modules/hr/views/appraisals/components/UnsavedRatingsDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    title="تقييمات لم تُحفظ"
    size="md"
    @update:model-value="$emit('answer', false)"
  >
    <p class="text-sm text-text-secondary">اخترت تقديرات ولم تحفظها. إذا خرجت الآن ستُفقد.</p>
    <template #footer>
      <AppButton variant="danger" @click="$emit('answer', true)">خروج دون حفظ</AppButton>
      <AppButton @click="$emit('answer', false)">رجوع للتقييم</AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'

defineEmits(['answer'])
</script>
