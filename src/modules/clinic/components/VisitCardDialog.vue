<!-- src/modules/clinic/components/VisitCardDialog.vue -->
<!-- كرت الزيارة من الاستقبال: يُكمل لمن حجز مسبقاً، ويُكتب فيه ما سجله الطبيب على الورق. تُفتح عبر open(visit) -->
<template>
  <AppDialog
    :model-value="visit !== null"
    :title="`كرت ${visit?.patient?.full_name || ''}`"
    size="4xl"
    :loading="saving"
    @update:model-value="visit = null"
  >
    <div v-if="visit" class="space-y-6" dir="rtl">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div class="space-y-5">
          <TermPicker
            id="visit-card-complaint"
            label="الشكوى"
            :model-value="complaint"
            :terms="card.complaint"
            :list="{ category: 'complaint' }"
            :specialty-id="specialtyId"
            :quick-count="6"
            @update:model-value="complaint = $event"
          />
          <CardFields
            scope="visit-card"
            :fields="receptionFields"
            :answers="answers"
            @change="setAnswer"
          />
        </div>
        <PatientHealthFields
          v-if="canUpdatePatient"
          scope="visit-card-patient"
          :patient="patientForm"
          :specialty-id="specialtyId"
          @change="changePatient"
        />
      </div>

      <section v-if="isDoctorPartShown" class="pt-5 border-t border-surface-border space-y-5">
        <h4 class="text-sm font-extrabold text-text-muted">ما كتبه الطبيب</h4>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <TermPicker
            id="visit-card-diagnosis"
            label="التشخيص"
            english-label="Diagnosis"
            :model-value="diagnosis"
            :terms="card.diagnosis"
            :list="{ category: 'diagnosis' }"
            :specialty-id="specialtyId"
            @update:model-value="diagnosis = $event"
          />
          <CardFields
            scope="visit-card"
            :fields="doctorFields"
            :answers="answers"
            @change="setAnswer"
          />
        </div>
      </section>

      <p v-if="errorText" class="p-3 rounded-xl text-sm font-bold bg-danger/10 text-danger">
        {{ errorText }}
      </p>
    </div>

    <template #footer>
      <AppButton size="lg" class="w-full" :disabled="saving" @click="save">
        {{ saving ? 'جاري الحفظ...' : 'حفظ الكرت' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import { answersToMap, answersToPayload } from '@/modules/clinic/card'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { usePatientStore } from '@/modules/clinic/stores/patientStore'
import { useSpecialtyCardStore } from '@/modules/clinic/stores/specialtyCardStore'
import { useVisitStore } from '@/modules/clinic/stores/visitStore'
import CardFields from './CardFields.vue'
import PatientHealthFields from './PatientHealthFields.vue'
import TermPicker from './TermPicker.vue'

const emit = defineEmits(['saved'])

const toast = useToast()
const clinicAuthStore = useClinicAuthStore()
const patientStore = usePatientStore()
const cardStore = useSpecialtyCardStore()
const visitStore = useVisitStore()

const visit = ref(null)
const complaint = ref('')
const diagnosis = ref('')
const answers = ref({})
const patientForm = ref({})
const saving = ref(false)
const errorText = ref('')

// ما غيّره الموظف فقط، فلا يُمسح ما يختاره الطبيب في اللحظة نفسها
let changedAnswers = {}
let changedPatient = {}

const canUpdatePatient = computed(() => clinicAuthStore.can('clinic.patients.update'))
const specialtyId = computed(() => visit.value?.doctor?.specialty_id ?? null)
const card = computed(() => cardStore.cardOf(specialtyId.value))
const receptionFields = computed(() => card.value.fields.filter((f) => f.filled_by === 'reception'))
const doctorFields = computed(() => card.value.fields.filter((f) => f.filled_by === 'doctor'))
const isDoctorPartShown = computed(() =>
  ['in_consultation', 'pending_lab', 'ready_for_review', 'completed'].includes(visit.value?.status),
)

const setAnswer = (fieldId, value) => {
  answers.value = { ...answers.value, [fieldId]: value }
  changedAnswers[fieldId] = value
}

const changePatient = (changes) => {
  patientForm.value = { ...patientForm.value, ...changes }
  Object.assign(changedPatient, changes)
}

const save = async () => {
  if (saving.value) return

  const payload = {}
  if (complaint.value !== (visit.value.chief_complaint || '')) {
    payload.chief_complaint = complaint.value || null
  }
  if (diagnosis.value !== (visit.value.diagnosis || '')) payload.diagnosis = diagnosis.value || null
  if (Object.keys(changedAnswers).length > 0) payload.answers = answersToPayload(changedAnswers)

  saving.value = true
  errorText.value = ''
  try {
    if (Object.keys(changedPatient).length > 0) {
      const patientPayload = Object.fromEntries(
        Object.entries(changedPatient).map(([key, value]) => [key, value === '' ? null : value]),
      )
      await patientStore.updatePatient(visit.value.patient_id, patientPayload)
      changedPatient = {}
    }
    if (Object.keys(payload).length > 0) await visitStore.updateVisit(visit.value.id, payload)
    toast.success('حُفظ الكرت.')
    visit.value = null
    emit('saved')
  } catch (err) {
    errorText.value =
      Object.values(err?.response?.data?.errors || {})[0]?.[0] ||
      err?.response?.data?.message ||
      'لم يُحفظ الكرت، تحقق من الإنترنت ثم أعد المحاولة.'
  } finally {
    saving.value = false
  }
}

const open = (target) => {
  visit.value = target
  complaint.value = target.chief_complaint || ''
  diagnosis.value = target.diagnosis || ''
  answers.value = answersToMap(target.answers)
  patientForm.value = { ...target.patient }
  changedAnswers = {}
  changedPatient = {}
  errorText.value = ''
  cardStore.ensureCard(specialtyId.value)
}

defineExpose({ open })
</script>
