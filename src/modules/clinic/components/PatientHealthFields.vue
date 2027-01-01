<!-- src/modules/clinic/components/PatientHealthFields.vue -->
<!-- ما يبقى في ملف المريض لكل زياراته: العمر والحساسية والأمراض المزمنة -->
<template>
  <div class="space-y-4">
    <AgeInput
      :id="`${scope}-age`"
      :birth-date="patient.birth_date || ''"
      :is-approximate="Boolean(patient.birth_date_is_approximate)"
      @change="$emit('change', $event)"
    />
    <TermPicker
      :id="`${scope}-chronic`"
      label="أمراض مزمنة"
      :model-value="patient.chronic_diseases || ''"
      :terms="card.chronic"
      :list="{ category: 'chronic' }"
      :specialty-id="specialtyId"
      open-on-focus
      :quick-count="5"
      @update:model-value="$emit('change', { chronic_diseases: $event })"
    />
    <TermPicker
      :id="`${scope}-alerts`"
      label="حساسية وتنبيهات"
      is-danger
      :model-value="patient.medical_alerts || ''"
      :terms="card.alert"
      :list="{ category: 'alert' }"
      :specialty-id="specialtyId"
      open-on-focus
      :quick-count="4"
      @update:model-value="$emit('change', { medical_alerts: $event })"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useSpecialtyCardStore } from '@/modules/clinic/stores/specialtyCardStore'
import AgeInput from './AgeInput.vue'
import TermPicker from './TermPicker.vue'

const props = defineProps({
  scope: { type: String, required: true },
  patient: { type: Object, required: true },
  specialtyId: { type: Number, default: null },
})

defineEmits(['change'])

const cardStore = useSpecialtyCardStore()
const card = computed(() => cardStore.cardOf(props.specialtyId))
</script>
