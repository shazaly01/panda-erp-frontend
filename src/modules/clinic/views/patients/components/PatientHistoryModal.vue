<!-- src/modules/clinic/views/patients/components/PatientHistoryModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="modalTitle"
    size="4xl"
    border-color="border-info"
    :loading="historyLoading"
  >
    <div class="space-y-4 text-right font-sans" dir="rtl">
      <!-- حالة التحميل -->
      <div
        v-if="historyLoading && !activePatient"
        class="py-12 text-center text-xs font-bold text-text-muted bg-surface-section rounded-xl border border-surface-border"
      >
        جاري تحميل السجل المرضي والزيارات السابقة...
      </div>

      <template v-else-if="activePatient">
        <!-- بطاقة تعريف المريض والتنبيهات الطبية -->
        <div class="p-4 bg-surface-header rounded-xl border border-surface-border space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 flex-wrap">
              <AppBadge
                v-if="activePatient.file_number"
                variant="primary"
                size="sm"
                class="font-mono tracking-wider"
              >
                {{ activePatient.file_number }}
              </AppBadge>

              <h4 class="text-base font-extrabold text-text-primary">
                {{ activePatient.full_name }}
              </h4>

              <AppBadge v-if="activePatient.gender_label" variant="secondary" size="xs">
                {{ activePatient.gender_label }}
              </AppBadge>

              <AppBadge
                v-if="activePatient.age !== null && activePatient.age !== undefined"
                variant="info"
                size="xs"
              >
                {{ activePatient.age }} سنة
              </AppBadge>

              <AppBadge
                v-if="activePatient.blood_type"
                variant="danger"
                size="xs"
                class="font-mono"
                dir="ltr"
              >
                {{ activePatient.blood_type }}
              </AppBadge>
            </div>

            <div class="flex items-center gap-2 text-xs font-mono font-bold text-text-secondary">
              <span v-if="activePatient.phone" dir="ltr">{{ activePatient.phone }}</span>
            </div>
          </div>

          <!-- شريط التنبيهات الطبية الحرجة -->
          <div
            v-if="activePatient.medical_alerts"
            class="p-2.5 rounded-lg bg-danger/10 border border-danger/35 text-xs text-danger font-bold"
          >
            <span>تنبيه طبي / حساسية: </span>
            <span class="font-semibold">{{ activePatient.medical_alerts }}</span>
          </div>

          <!-- الأمراض المزمنة -->
          <div
            v-if="activePatient.chronic_diseases"
            class="p-2.5 rounded-lg bg-warning/10 border border-warning/35 text-xs text-warning font-bold"
          >
            <span>الأمراض المزمنة: </span>
            <span class="font-semibold text-text-primary">{{
              activePatient.chronic_diseases
            }}</span>
          </div>
        </div>

        <!-- التبويبات: سجل الزيارات / المرفقات الطبية -->
        <div
          class="flex items-center gap-2 p-1 rounded-xl bg-surface-card border border-surface-border w-fit"
        >
          <button
            type="button"
            @click="activeTab = 'visits'"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            :class="
              activeTab === 'visits'
                ? 'bg-primary text-white shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            "
          >
            <span>سجل الزيارات</span>
            <span
              class="px-1.5 py-0.2 rounded-full text-[10px] font-mono"
              :class="activeTab === 'visits' ? 'bg-white/20 text-white' : 'bg-surface-ground'"
            >
              {{ currentPatientVisits.length }}
            </span>
          </button>

          <button
            type="button"
            @click="activeTab = 'records'"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            :class="
              activeTab === 'records'
                ? 'bg-primary text-white shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            "
          >
            <span>المرفقات والفحوصات</span>
            <span
              class="px-1.5 py-0.2 rounded-full text-[10px] font-mono"
              :class="activeTab === 'records' ? 'bg-white/20 text-white' : 'bg-surface-ground'"
            >
              {{ currentPatientMedicalRecords.length }}
            </span>
          </button>
        </div>

        <!-- محتوى تبويب الزيارات -->
        <div v-if="activeTab === 'visits'" class="space-y-2.5 max-h-[360px] overflow-y-auto pr-0.5">
          <div
            v-if="currentPatientVisits.length === 0"
            class="py-10 text-center rounded-xl bg-surface-section border border-dashed border-surface-border text-xs font-bold text-text-muted"
          >
            لا توجد زيارات مسجلة في ملف هذا المريض حتى الآن.
          </div>

          <div
            v-for="visit in currentPatientVisits"
            :key="visit.id"
            class="p-3.5 rounded-xl bg-surface-section border border-surface-border space-y-2"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2 flex-wrap">
                <span
                  class="px-2 py-0.5 rounded bg-surface-ground border border-surface-border text-xs font-mono font-bold text-text-primary"
                  dir="ltr"
                >
                  {{ visit.visit_date || (visit.created_at || '').slice(0, 10) }}
                </span>

                <span class="text-xs sm:text-sm font-extrabold text-text-primary">
                  {{ visit.doctor?.full_name || 'الطبيب المعالج' }}
                </span>

                <span v-if="visit.doctor?.specialty?.name" class="text-[11px] font-bold text-info">
                  ({{ visit.doctor.specialty.name }})
                </span>
              </div>

              <AppBadge :variant="getVisitStatusVariant(visit.status)" size="xs" pill>
                {{ visit.status_label || visit.status }}
              </AppBadge>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
              <div v-if="visit.chief_complaint" class="p-2 rounded-lg bg-surface-card/70">
                <span class="text-[11px] font-bold text-text-muted block">الشكوى الرئيسية:</span>
                <p class="font-semibold text-text-primary mt-0.5">{{ visit.chief_complaint }}</p>
              </div>

              <div v-if="visit.diagnosis" class="p-2 rounded-lg bg-surface-card/70">
                <span class="text-[11px] font-bold text-text-muted block">التشخيص:</span>
                <p class="font-semibold text-text-primary mt-0.5">{{ visit.diagnosis }}</p>
              </div>
            </div>

            <div
              v-if="visit.doctor_notes"
              class="p-2 rounded-lg bg-primary/5 border border-primary/20 text-xs"
            >
              <span class="text-[11px] font-bold text-primary block">ملاحظات الطبيب:</span>
              <p class="font-semibold text-text-secondary mt-0.5">{{ visit.doctor_notes }}</p>
            </div>
          </div>
        </div>

        <!-- محتوى تبويب المرفقات والفحوصات -->
        <div v-else class="space-y-2.5 max-h-[360px] overflow-y-auto pr-0.5">
          <div
            v-if="currentPatientMedicalRecords.length === 0"
            class="py-10 text-center rounded-xl bg-surface-section border border-dashed border-surface-border text-xs font-bold text-text-muted"
          >
            لا توجد مرفقات أو تقارير طبية محفوظة لهذا المريض.
          </div>

          <div
            v-for="record in currentPatientMedicalRecords"
            :key="record.id"
            class="p-3 rounded-xl bg-surface-section border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div class="space-y-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs sm:text-sm font-bold text-text-primary truncate">
                  {{ record.title || record.original_filename || `مستند #${record.id}` }}
                </span>

                <AppBadge v-if="record.category_label || record.category" variant="info" size="xs">
                  {{ record.category_label || record.category }}
                </AppBadge>

                <AppBadge
                  v-if="record.verification_status"
                  :variant="getVerificationVariant(record.verification_status)"
                  size="xs"
                  pill
                >
                  {{ record.verification_status_label || record.verification_status }}
                </AppBadge>
              </div>

              <div class="text-[11px] text-text-muted flex items-center gap-2">
                <span v-if="record.created_at" class="font-mono" dir="ltr">
                  {{ String(record.created_at).slice(0, 10) }}
                </span>
                <span v-if="record.notes" class="truncate">— {{ record.notes }}</span>
              </div>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                :disabled="previewLoading"
                @click="handlePreviewRecord(record)"
                class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-info/10 text-info border border-info/30 hover:bg-info/20 transition-colors cursor-pointer disabled:opacity-50"
              >
                معاينة
              </button>

              <button
                type="button"
                :disabled="actionLoading"
                @click="handleDownloadRecord(record)"
                class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-surface-card text-text-secondary border border-surface-border hover:border-primary/50 hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
              >
                تحميل
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close"> إغلاق </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { usePatientStore } from '@/modules/clinic/stores/patientStore'
import { useMedicalRecordStore } from '@/modules/clinic/stores/medicalRecordStore'

import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  patient: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue'])

const toast = useToast()
const patientStore = usePatientStore()
const medicalRecordStore = useMedicalRecordStore()

const { patientHistory, historyLoading, currentPatientVisits, currentPatientMedicalRecords } =
  storeToRefs(patientStore)

const { previewLoading, actionLoading } = storeToRefs(medicalRecordStore)

const activeTab = ref('visits')

const activePatient = computed(() => patientHistory.value?.patient || props.patient)

const modalTitle = computed(() =>
  activePatient.value?.full_name
    ? `السجل المرضي: ${activePatient.value.full_name}`
    : 'السجل المرضي للمريض',
)

const getVisitStatusVariant = (status) => {
  if (status === 'completed') return 'success'
  if (status === 'in_consultation' || status === 'ready_for_review') return 'primary'
  if (status === 'pending_lab' || status === 'waiting') return 'warning'
  if (status === 'cancelled' || status === 'no_show') return 'danger'
  return 'info'
}

const getVerificationVariant = (status) => {
  if (status === 'verified') return 'success'
  if (status === 'rejected') return 'danger'
  return 'warning'
}

watch(
  () => props.modelValue,
  async (isOpen) => {
    if (isOpen && props.patient?.id) {
      activeTab.value = 'visits'
      try {
        await patientStore.fetchPatientHistory(props.patient.id)
      } catch {
        toast.error(patientStore.error || 'فشل تحميل السجل المرضي للمريض.')
      }
    } else if (!isOpen) {
      patientStore.clearPatientHistory()
    }
  },
  { immediate: true },
)

const handlePreviewRecord = async (record) => {
  try {
    const { url } = await medicalRecordStore.getRecordPreviewUrl(record.id)
    window.open(url, '_blank', 'noopener,noreferrer')
  } catch {
    toast.error(medicalRecordStore.error || 'تعذر معاينة المستند الطبي.')
  }
}

const handleDownloadRecord = async (record) => {
  try {
    const fallbackName = record.original_filename || record.title || `record-${record.id}`
    await medicalRecordStore.downloadRecord(record.id, fallbackName)
  } catch {
    toast.error(medicalRecordStore.error || 'تعذر تحميل المستند الطبي.')
  }
}

const close = () => {
  emit('update:modelValue', false)
}
</script>
