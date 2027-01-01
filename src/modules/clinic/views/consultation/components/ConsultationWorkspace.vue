<!-- src/modules/clinic/views/consultation/components/ConsultationWorkspace.vue -->
<template>
  <div class="space-y-4" dir="rtl">
    <!-- =======================================================
           الحالة 1: لا توجد وردية محددة
           ======================================================= -->
    <div
      v-if="!selectedShift"
      class="rounded-2xl bg-surface-section border border-surface-border p-10 text-center space-y-2.5 shadow-sm"
    >
      <div
        class="w-12 h-12 rounded-2xl bg-surface-ground border border-surface-border text-text-muted flex items-center justify-center mx-auto"
      >
        <ClipboardDocumentCheckIcon class="w-6 h-6" />
      </div>
      <h2 class="text-base font-extrabold text-text-primary">لا توجد وردية نشطة محددة حالياً</h2>
      <p class="text-xs text-text-muted max-w-md mx-auto leading-relaxed">
        بمجرد فتح ورديتك اليومية من الاستقبال أو الإدارة ستظهر قائمة المرضى المنتظرين هنا تلقائياً
        لبدء الكشف.
      </p>
    </div>

    <!-- =======================================================
           الحالة 2: غرفة الكشف خالية (بطاقة الاستدعاء الهادئة بضغطة واحدة)
           ======================================================= -->
    <div
      v-else-if="!visit"
      class="rounded-2xl bg-surface-section border border-surface-border p-8 sm:p-10 text-center shadow-sm space-y-5"
    >
      <div
        class="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center border"
        :class="
          selectedShift.status === 'paused'
            ? 'bg-amber-500/12 border-amber-500/35 text-amber-600 dark:text-amber-300'
            : 'bg-emerald-500/12 border-emerald-500/35 text-emerald-600 dark:text-emerald-300'
        "
      >
        <PauseIcon v-if="selectedShift.status === 'paused'" class="w-8 h-8" />
        <CheckCircleIcon v-else class="w-8 h-8" />
      </div>

      <div class="space-y-1.5 max-w-lg mx-auto">
        <h2 class="text-lg sm:text-xl font-extrabold text-text-primary">
          <template v-if="selectedShift.status === 'paused'">
            الوردية متوقفة مؤقتاً للاستراحة
          </template>
          <template v-else-if="selectedShift.status === 'closed'">
            تم إغلاق هذه الوردية نهائياً
          </template>
          <template v-else> غرفة الكشف جاهزة لاستقبال المريض التالي </template>
        </h2>

        <p class="text-xs sm:text-sm text-text-muted leading-relaxed">
          <template v-if="selectedShift.status === 'paused'">
            استأنف الوردية عندما تكون جاهزاً لمواصلة استقبال المرضى من طابور الانتظار.
          </template>
          <template v-else-if="nextWaitingVisit">
            المريض التالي في الدور جاهز للدخول إلى الغرفة بضغطة واحدة.
          </template>
          <template v-else>
            لا يوجد مرضى في طابور الانتظار حالياً — ستظهر الأسماء تلقائياً فور تسجيل حضورهم في
            الاستقبال.
          </template>
        </p>
      </div>

      <!-- بطاقة معاينة المريض التالي في الدور -->
      <div
        v-if="nextWaitingVisit && selectedShift.status !== 'closed'"
        class="max-w-md mx-auto p-4 rounded-2xl bg-surface-card border border-surface-border text-right space-y-2.5 shadow-2xs"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-bold text-text-muted">المريض القادم في الدور:</span>
          <div class="flex items-center gap-1.5">
            <span
              v-if="nextWaitingVisit.status === 'ready_for_review'"
              class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/35"
            >
              أولوية مراجعة
            </span>
            <AppBadge
              v-if="nextWaitingVisit.booking_source === 'emergency'"
              variant="danger"
              size="xs"
              pill
            >
              طوارئ
            </AppBadge>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <div
            class="px-3 py-2 rounded-xl font-mono text-base font-black border shrink-0"
            :class="
              nextWaitingVisit.booking_source === 'emergency'
                ? 'bg-rose-500/12 border-rose-500/40 text-rose-700 dark:text-rose-300'
                : nextWaitingVisit.status === 'ready_for_review'
                  ? 'bg-purple-500/15 border-purple-500/40 text-purple-700 dark:text-purple-300'
                  : 'bg-amber-500/12 border-amber-500/35 text-amber-800 dark:text-amber-300'
            "
            dir="ltr"
          >
            {{ nextWaitingVisit.queue_number }}
          </div>

          <div class="min-w-0 flex-1">
            <p class="text-sm sm:text-base font-extrabold text-text-primary truncate">
              {{ nextWaitingVisit.patient?.full_name }}
            </p>
            <p class="text-xs text-text-muted truncate">
              <template v-if="nextWaitingVisit.patient?.gender_label">
                {{ nextWaitingVisit.patient.gender_label }}
              </template>
              <template v-if="ageLabel(nextWaitingVisit.patient)">
                • {{ ageLabel(nextWaitingVisit.patient) }}
              </template>
              <template v-if="nextWaitingVisit.chief_complaint">
                • {{ nextWaitingVisit.chief_complaint }}
              </template>
            </p>
          </div>
        </div>

        <div
          v-if="nextWaitingVisit.patient?.medical_alerts"
          class="px-2.5 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-700 dark:text-rose-300 font-bold flex items-center gap-1.5"
        >
          <ExclamationTriangleIcon class="w-3.5 h-3.5 shrink-0" />
          <span class="truncate">تنبيه: {{ nextWaitingVisit.patient.medical_alerts }}</span>
        </div>
        <p
          v-if="nextWaitingVisit.patient?.chronic_diseases"
          class="text-xs font-bold text-amber-800 dark:text-amber-300"
        >
          أمراض مزمنة: {{ nextWaitingVisit.patient.chronic_diseases }}
        </p>
        <CardAnswers :answers="nextWaitingVisit.answers" is-compact />
      </div>

      <!-- زر الاستدعاء أو الاستئناف الكبير -->
      <div class="pt-1 flex items-center justify-center gap-3">
        <AppButton
          v-if="selectedShift.status === 'paused' && canResumeShift"
          variant="success"
          size="lg"
          :disabled="busyShift"
          @click="$emit('open-shift', selectedShift)"
        >
          <PlayIcon class="w-5 h-5 ml-2" />
          <span>استئناف الوردية الآن</span>
        </AppButton>

        <AppButton
          v-else-if="nextWaitingVisit && selectedShift.status !== 'closed' && canCallNext"
          variant="success"
          size="lg"
          :disabled="callingNext"
          @click="$emit('call-next', nextWaitingVisit)"
        >
          <ArrowRightOnRectangleIcon class="w-5 h-5 ml-2" />
          <span v-if="callingNext">جاري استدعاء المريض...</span>
          <span v-else>استدعاء المريض التالي ({{ nextWaitingVisit.queue_number }})</span>
        </AppButton>
      </div>
    </div>

    <!-- =======================================================
           الحالة 3: مريض داخل غرفة الكشف (ورقة الكشف الرقمية الهادئة)
           ======================================================= -->
    <template v-else>
      <!-- أ. شريط هوية المريض والتنبيهات الطبية الحمراء -->
      <div
        class="rounded-2xl bg-surface-section border border-surface-border border-t-4 border-t-emerald-500 shadow-sm overflow-hidden"
      >
        <div class="p-4 sm:p-5 space-y-3.5">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <!-- بيانات المريض الأساسية -->
            <div class="flex items-start sm:items-center gap-3 min-w-0">
              <div
                class="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-mono text-lg sm:text-xl font-black tracking-wider shadow-xs shrink-0"
                dir="ltr"
              >
                {{ visit.queue_number }}
              </div>

              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="text-base sm:text-lg font-extrabold text-text-primary truncate">
                    {{ patientInfo?.full_name || `مريض #${visit.patient_id}` }}
                  </h2>

                  <AppBadge
                    v-if="patientInfo?.blood_type"
                    variant="danger"
                    size="sm"
                    pill
                    class="font-mono"
                    dir="ltr"
                  >
                    فصيلة {{ patientInfo.blood_type }}
                  </AppBadge>

                  <AppBadge
                    v-if="visit.booking_source === 'emergency'"
                    variant="danger"
                    size="xs"
                    pill
                  >
                    حالة طارئة
                  </AppBadge>
                </div>

                <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-text-muted">
                  <span
                    v-if="patientInfo?.file_number"
                    class="font-mono font-bold text-text-secondary bg-surface-ground px-2 py-0.5 rounded border border-surface-border"
                    dir="ltr"
                  >
                    {{ patientInfo.file_number }}
                  </span>

                  <span v-if="patientInfo?.gender_label" class="font-semibold">
                    {{ patientInfo.gender_label }}
                  </span>

                  <span
                    v-if="ageLabel(patientInfo)"
                    class="text-base font-extrabold text-text-primary"
                  >
                    {{ ageLabel(patientInfo) }}
                  </span>

                  <span v-if="visit.entered_at" class="font-mono text-[11px]" dir="ltr">
                    • دخل الغرفة {{ extractClock(visit.entered_at) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- أزرار السجل المرضي وتحديث التنبيهات -->
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <button
                v-if="canUpdatePatient"
                type="button"
                @click="toggleAlertsEditor"
                class="h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer"
                :class="
                  showAlertsEditor
                    ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/40'
                    : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/60 hover:text-text-primary'
                "
              >
                <PencilSquareIcon class="w-4 h-4" />
                <span>العمر والأمراض والحساسية</span>
              </button>

              <button
                type="button"
                @click="$emit('open-history')"
                class="h-[38px] px-3.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 text-xs font-extrabold inline-flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <FolderOpenIcon class="w-4 h-4 shrink-0" />
                <span>السجل المرضي والمرفقات</span>
                <span
                  v-if="historySummaryCount > 0"
                  class="px-1.5 py-0.2 rounded-full bg-white/25 text-white font-mono text-[11px]"
                >
                  {{ historySummaryCount }}
                </span>
                <span
                  v-if="pendingPatientRecordsCount > 0"
                  class="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-900 font-mono text-[10px] font-black"
                  title="مرفقات رفعها المريض بانتظار المراجعة"
                >
                  +{{ pendingPatientRecordsCount }} جديد
                </span>
              </button>
            </div>
          </div>

          <!-- شريط التنبيهات الطبية الخطرة (أحمر صريح لا يمكن تجاهله) -->
          <div
            v-if="patientInfo?.medical_alerts"
            class="p-3 rounded-xl bg-rose-500/12 border-2 border-rose-500/45 text-xs sm:text-sm text-rose-800 dark:text-rose-200 flex items-start gap-2.5"
          >
            <ExclamationTriangleIcon
              class="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
            />
            <div>
              <span class="font-black">تنبيه طبي / حساسية دوائية: </span>
              <span class="font-bold">{{ patientInfo.medical_alerts }}</span>
            </div>
          </div>

          <!-- شريط الأمراض المزمنة -->
          <div
            v-if="patientInfo?.chronic_diseases"
            class="px-3 py-2 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
          >
            <HeartIcon class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span class="font-extrabold">أمراض مزمنة: </span>
              <span class="font-semibold">{{ patientInfo.chronic_diseases }}</span>
            </div>
          </div>

          <!-- كرت التخصص كما ملأه الاستقبال، ثم آخر زيارة -->
          <CardAnswers :answers="receptionAnswers" />

          <button
            v-if="lastVisit"
            type="button"
            class="w-full text-right px-3.5 py-2.5 rounded-xl bg-surface-ground border border-surface-border text-sm cursor-pointer"
            @click="$emit('open-history')"
          >
            <span class="font-bold text-text-muted"
              >آخر زيارة {{ formatPartialDate(lastVisit.visit_date) }}:
            </span>
            <span class="font-extrabold text-text-primary">{{ lastVisitText }}</span>
          </button>

          <!-- محرر سريع مدمج لتحديث التنبيهات الطبية والأمراض المزمنة وفصيلة الدم -->
          <div
            v-if="showAlertsEditor"
            class="p-3.5 rounded-xl bg-surface-card border border-rose-500/35 space-y-3"
          >
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold text-text-primary">
                تحديث الملف الطبي الدائم للمريض (يُحفظ في جميع زياراته القادمة)
              </span>
              <button
                type="button"
                @click="showAlertsEditor = false"
                class="p-1 text-text-muted hover:text-text-primary cursor-pointer"
              >
                <XMarkIcon class="w-4 h-4" />
              </button>
            </div>

            <PatientHealthFields
              scope="consult-patient"
              :patient="patientMedicalForm"
              :specialty-id="visit.doctor?.specialty_id ?? null"
              @change="Object.assign(patientMedicalForm, $event)"
            />

            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[11px] font-bold text-text-muted pl-1">فصيلة الدم:</span>
                <button
                  v-for="bt in bloodTypeOptions"
                  :key="bt"
                  type="button"
                  @click="
                    patientMedicalForm.blood_type = patientMedicalForm.blood_type === bt ? '' : bt
                  "
                  dir="ltr"
                  class="px-2 py-1 rounded-md border text-[11px] font-mono font-extrabold cursor-pointer transition-all"
                  :class="
                    patientMedicalForm.blood_type === bt
                      ? 'bg-danger text-white border-danger'
                      : 'bg-surface-section text-text-secondary border-surface-border hover:border-danger/50'
                  "
                >
                  {{ bt }}
                </button>
              </div>

              <div class="flex items-center justify-end gap-2">
                <AppButton
                  variant="secondary"
                  size="sm"
                  :disabled="patientSaving"
                  @click="showAlertsEditor = false"
                >
                  إلغاء
                </AppButton>
                <AppButton
                  variant="primary"
                  size="sm"
                  :disabled="patientSaving"
                  @click="savePatientMedicalInfo"
                >
                  {{ patientSaving ? 'جاري الحفظ...' : 'حفظ في ملف المريض' }}
                </AppButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ب. شريط نتائج المعمل ومرفقات الزيارة الحالية (للمعاينة الفورية بنقرة واحدة) -->
      <div
        v-if="visitRecords.length > 0"
        class="rounded-2xl p-3.5 bg-purple-500/10 border border-purple-500/35 space-y-2.5"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <BeakerIcon class="w-4 h-4 text-purple-600 dark:text-purple-300 shrink-0" />
            <span class="text-xs font-extrabold text-purple-800 dark:text-purple-200">
              مرفقات ونتائج فحوصات هذه الزيارة ({{ visitRecords.length }}) — انقر للمعاينة الفورية
            </span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="rec in visitRecords"
            :key="rec.id"
            type="button"
            @click="$emit('preview-record', rec)"
            class="px-3 py-2 rounded-xl bg-surface-section border border-purple-500/35 hover:border-purple-500 text-right inline-flex items-center gap-2.5 transition-all cursor-pointer shadow-2xs"
          >
            <EyeIcon class="w-4 h-4 text-purple-600 dark:text-purple-300 shrink-0" />
            <div class="min-w-0">
              <span class="block text-xs font-extrabold text-text-primary truncate max-w-[220px]">
                {{ rec.title }}
              </span>
              <span class="block text-[10px] text-text-muted">
                {{ rec.category_label || rec.category }}
              </span>
            </div>
          </button>
        </div>
      </div>

      <!-- ج. ورقة الكشف الرقمية (اختيار بالضغط وحفظ تلقائي) + أزرار الختام الصريحة -->
      <div
        class="rounded-2xl bg-surface-section border border-surface-border shadow-sm overflow-clip"
      >
        <VisitClinicalForm ref="clinicalFormRef" :visit="visit" scope="consult">
          <template #actions>
            <button
              v-if="canUploadRecord"
              type="button"
              @click="$emit('open-upload-prescription')"
              class="px-2.5 py-1 rounded-lg text-xs font-bold bg-surface-section text-text-secondary border border-surface-border hover:border-primary/60 hover:text-primary inline-flex items-center gap-1.5 transition-all cursor-pointer"
              title="تصوير أو إرفاق روشتة أو تقرير طبي لهذه الزيارة"
            >
              <PaperClipIcon class="w-3.5 h-3.5" />
              <span>إرفاق روشتة / تقرير</span>
            </button>
          </template>
        </VisitClinicalForm>

        <!-- شريط الإجراءات الختامية الصريحة -->
        <div
          class="sticky -bottom-8 z-10 px-4 sm:px-5 py-3.5 bg-surface-section border-t border-surface-border flex flex-wrap items-center justify-end gap-3"
        >
          <!-- الزران الختاميان الرئيسيان -->
          <div class="flex flex-wrap items-center justify-end gap-2.5">
            <button
              v-if="canSendToLab"
              type="button"
              :disabled="actionLoading"
              @click="handleSendToLabClick"
              class="h-12 px-4 rounded-xl text-xs sm:text-sm font-extrabold bg-sky-600 text-white hover:bg-sky-700 shadow-xs inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <BeakerIcon class="w-4 h-4 shrink-0" />
              <span>تحويل للمعمل / الأشعة</span>
            </button>

            <button
              v-if="canCompleteVisit"
              type="button"
              :disabled="actionLoading"
              @click="$emit('complete-visit', { visit, callNext: false })"
              class="h-12 px-4 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              :class="
                canFinishAndCall
                  ? 'bg-surface-section text-text-secondary border border-surface-border'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
              "
            >
              <CheckCircleIcon class="w-5 h-5 shrink-0" />
              <span>{{ canFinishAndCall ? 'إنهاء فقط' : 'إنهاء الكشف' }}</span>
            </button>

            <button
              v-if="canFinishAndCall"
              type="button"
              :disabled="actionLoading"
              @click="$emit('complete-visit', { visit, callNext: true })"
              class="h-12 px-5 rounded-xl text-sm sm:text-base font-extrabold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-600/25 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 min-w-0"
            >
              <ArrowRightOnRectangleIcon class="w-5 h-5 shrink-0" />
              <span class="truncate max-w-[260px]">
                إنهاء والتالي: {{ nextWaitingVisit.patient?.full_name }}
              </span>
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import {
  ClipboardDocumentCheckIcon,
  CheckCircleIcon,
  PauseIcon,
  PlayIcon,
  ArrowRightOnRectangleIcon,
  ExclamationTriangleIcon,
  HeartIcon,
  FolderOpenIcon,
  PencilSquareIcon,
  XMarkIcon,
  BeakerIcon,
  EyeIcon,
  PaperClipIcon,
} from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { usePatientStore } from '@/modules/clinic/stores/patientStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import CardAnswers from '@/modules/clinic/components/CardAnswers.vue'
import PatientHealthFields from '@/modules/clinic/components/PatientHealthFields.vue'
import { ageLabel, describeAnswer, formatPartialDate } from '@/modules/clinic/card'
import VisitClinicalForm from './VisitClinicalForm.vue'

const props = defineProps({
  selectedShift: { type: Object, default: null },
  visit: { type: Object, default: null },
  nextWaitingVisit: { type: Object, default: null },
  visitRecords: { type: Array, default: () => [] },
  historySummaryCount: { type: Number, default: 0 },
  pendingPatientRecordsCount: { type: Number, default: 0 },
  lastVisit: { type: Object, default: null },
  actionLoading: { type: Boolean, default: false },
  callingNext: { type: Boolean, default: false },
  busyShift: { type: Boolean, default: false },
})

const emit = defineEmits([
  'call-next',
  'open-shift',
  'open-send-to-lab',
  'complete-visit',
  'open-history',
  'open-upload-prescription',
  'preview-record',
  'patient-updated',
])

const toast = useToast()
const clinicAuthStore = useClinicAuthStore()
const patientStore = usePatientStore()
const { saving: patientSaving } = storeToRefs(patientStore)

// ==========================
// الصلاحيات
// ==========================
const canCallNext = computed(() => clinicAuthStore.can('clinic.visits.call_next'))
const canResumeShift = computed(() => clinicAuthStore.can('clinic.shifts.open'))
const canSendToLab = computed(() => clinicAuthStore.can('clinic.visits.send_to_lab'))
const canCompleteVisit = computed(() => clinicAuthStore.can('clinic.visits.complete'))
const canUpdatePatient = computed(() => clinicAuthStore.can('clinic.patients.update'))
const canUploadRecord = computed(() => clinicAuthStore.can('clinic.medical_records.create'))

// ==========================
// بيانات المريض ومحرر التنبيهات المدمج
// ==========================
const patientInfo = computed(() => props.visit?.patient || null)
const showAlertsEditor = ref(false)
const bloodTypeOptions = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const patientMedicalForm = ref({
  birth_date: '',
  birth_date_is_approximate: false,
  medical_alerts: '',
  chronic_diseases: '',
  blood_type: '',
})

const toggleAlertsEditor = () => {
  showAlertsEditor.value = !showAlertsEditor.value
  if (showAlertsEditor.value && patientInfo.value) {
    patientMedicalForm.value = {
      birth_date: patientInfo.value.birth_date || '',
      birth_date_is_approximate: Boolean(patientInfo.value.birth_date_is_approximate),
      medical_alerts: patientInfo.value.medical_alerts || '',
      chronic_diseases: patientInfo.value.chronic_diseases || '',
      blood_type: patientInfo.value.blood_type || '',
    }
  }
}

const savePatientMedicalInfo = async () => {
  if (!patientInfo.value?.id || patientSaving.value) return

  const payload = {
    birth_date: patientMedicalForm.value.birth_date || null,
    birth_date_is_approximate: patientMedicalForm.value.birth_date_is_approximate,
    medical_alerts: patientMedicalForm.value.medical_alerts.trim() || null,
    chronic_diseases: patientMedicalForm.value.chronic_diseases.trim() || null,
    blood_type: patientMedicalForm.value.blood_type || null,
  }

  try {
    const res = await patientStore.updatePatient(patientInfo.value.id, payload)
    const updatedPatient = res?.data ?? res
    toast.success('تم تحديث ملف المريض.')
    showAlertsEditor.value = false
    emit('patient-updated', updatedPatient)
  } catch (err) {
    toast.error(err?.response?.data?.message || patientStore.error || 'تعذر تحديث ملف المريض.')
  }
}

watch(
  () => props.visit?.id,
  () => {
    showAlertsEditor.value = false
  },
)

// ==========================
// الكرت وآخر زيارة
// ==========================
const receptionAnswers = computed(() =>
  (props.visit?.answers || []).filter((answer) => answer.filled_by === 'reception'),
)

const lastVisitText = computed(() => {
  const { diagnosis, chief_complaint: complaint, answers } = props.lastVisit
  const doctorAnswers = (answers || [])
    .filter((answer) => answer.filled_by === 'doctor')
    .map((answer) => `${answer.label}: ${describeAnswer(answer).text}`)
  return [diagnosis || complaint, ...doctorAnswers].filter(Boolean).join(' • ') || 'دون تشخيص مكتوب'
})

// ==========================
// إنهاء الكشف والتحويل
// ==========================
const clinicalFormRef = ref(null)

const canFinishAndCall = computed(
  () =>
    canCallNext.value &&
    canCompleteVisit.value &&
    props.nextWaitingVisit !== null &&
    props.selectedShift?.status !== 'paused',
)

const handleSendToLabClick = () => {
  if (!props.visit?.id) return
  emit('open-send-to-lab', {
    visit: props.visit,
    currentDoctorNotes: clinicalFormRef.value.doctorNotes().trim(),
  })
}

const extractClock = (dateTimeStr) => {
  if (!dateTimeStr) return ''
  const parts = String(dateTimeStr).split(' ')
  if (parts[1]) return parts[1].slice(0, 5)
  return String(dateTimeStr).slice(11, 16)
}

defineExpose({
  takeUnsaved: () => clinicalFormRef.value.takeUnsaved(),
})
</script>
