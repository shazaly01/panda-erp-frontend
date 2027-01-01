<!-- src/modules/clinic/views/consultation/components/FinishedVisitDialog.vue -->
<!-- تعديل كشف من خرج اليوم دون المساس بالدور -->
<template>
  <AppDialog
    :model-value="visit !== null"
    :title="visit?.patient?.full_name || ''"
    size="5xl"
    @update:model-value="$emit('close')"
  >
    <div v-if="visit" class="-m-6 space-y-4" dir="rtl">
      <div v-if="visit.answers?.length" class="px-5 pt-5">
        <CardAnswers :answers="visit.answers" is-compact />
      </div>
      <VisitClinicalForm :visit="visit" scope="finished-visit" />
    </div>
    <template #footer>
      <AppButton size="lg" @click="$emit('close')">تم</AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import CardAnswers from '@/modules/clinic/components/CardAnswers.vue'
import VisitClinicalForm from './VisitClinicalForm.vue'

defineProps({
  visit: { type: Object, default: null },
})

defineEmits(['close'])
</script>
