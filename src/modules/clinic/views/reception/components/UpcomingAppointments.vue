<!-- src/modules/clinic/views/reception/components/UpcomingAppointments.vue -->
<!-- مواعيد المريض القادمة: تجيب «متى موعدي؟» فور اختياره، ومنها تغيير الموعد وإلغاؤه -->
<template>
  <div v-if="visits.length > 0" class="space-y-2" dir="rtl">
    <div
      v-for="visit in visits"
      :key="visit.id"
      class="p-3 rounded-xl bg-info/10 border border-info/40 space-y-2.5"
    >
      <div class="flex items-center gap-3">
        <DoctorAvatar :doctor="visit.doctor" class="w-10 h-10" />
        <div class="min-w-0">
          <p class="text-xs font-bold text-text-muted">
            موعد قادم مع {{ visit.doctor?.full_name }}
          </p>
          <p class="text-base font-extrabold text-text-primary">
            {{ formatDay(visit.visit_date) }}
            <span v-if="visit.shift?.shift_label" class="text-xs font-bold text-text-secondary">
              ({{ visit.shift.shift_label }})
            </span>
          </p>
        </div>
      </div>

      <div v-if="!readonly && (canMove || canCancel)" class="flex gap-2">
        <button
          v-if="canMove"
          type="button"
          class="flex-1 h-11 rounded-xl text-sm font-bold text-text-primary bg-surface-section border border-surface-border cursor-pointer"
          @click="$emit('change', visit)"
        >
          غيّر الموعد
        </button>
        <button
          v-if="canCancel"
          type="button"
          class="h-11 px-4 rounded-xl text-sm font-bold text-danger bg-danger/10 border border-danger/30 cursor-pointer"
          @click="$emit('cancel', visit)"
        >
          ألغِ
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import visitService from '@/modules/clinic/services/visit.service'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import DoctorAvatar from '@/modules/clinic/components/DoctorAvatar.vue'
import { formatDay, today } from '@/modules/clinic/dates'

const props = defineProps({
  patientId: { type: [Number, String], required: true },
  readonly: { type: Boolean, default: false },
})

defineEmits(['change', 'cancel'])

const clinicAuthStore = useClinicAuthStore()
const canMove = computed(() => clinicAuthStore.can('clinic.visits.update'))
const canCancel = computed(() => clinicAuthStore.can('clinic.visits.cancel'))

const visits = ref([])

const load = async () => {
  const patientId = props.patientId
  visits.value = []
  try {
    const response = await visitService.get({ patient_id: patientId, from_date: today(), all: 1 })
    if (patientId !== props.patientId) return

    visits.value = (response.data?.data ?? [])
      .filter((visit) => visit.status === 'booked' || visit.status === 'confirmed')
      .sort((a, b) => a.visit_date.localeCompare(b.visit_date))
  } catch {
    // معلومة مساعدة: الخادم يمنع تكرار الحجز في الفترة نفسها حتى لو لم تظهر
  }
}

watch(() => props.patientId, load, { immediate: true })

defineExpose({ reload: load })
</script>
