<!-- src/modules/clinic/views/consultation/components/PatientHistoryDrawer.vue -->
<template>
  <Transition
    enter-active-class="transition ease-out duration-200"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition ease-in duration-150"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="modelValue"
      class="fixed inset-0 z-40 bg-black/55 flex justify-end"
      dir="rtl"
      @click.self="close"
    >
      <Transition
        appear
        enter-active-class="transition ease-out duration-250 transform"
        enter-from-class="-translate-x-full"
        enter-to-class="translate-x-0"
        leave-active-class="transition ease-in duration-200 transform"
        leave-from-class="translate-x-0"
        leave-to-class="-translate-x-full"
      >
        <aside
          v-if="modelValue"
          class="w-full max-w-2xl h-full bg-surface-section border-r border-surface-border shadow-2xl flex flex-col overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          <!-- رأس الدرج الجانبي -->
          <div
            class="px-5 py-4 bg-surface-header border-b border-surface-border flex items-center justify-between gap-3 shrink-0"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <div
                class="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs"
              >
                <FolderOpenIcon class="w-5 h-5" />
              </div>
              <div class="min-w-0">
                <h2 class="text-base font-extrabold text-text-primary truncate">
                  السجل المرضي والمرفقات الطبية
                </h2>
                <p class="text-xs text-text-muted truncate">
                  {{ resolvedPatient?.full_name || 'ملف المريض' }}
                  <template v-if="resolvedPatient?.file_number">
                    •
                    <span class="font-mono font-bold" dir="ltr">{{
                      resolvedPatient.file_number
                    }}</span>
                  </template>
                </p>
              </div>
            </div>

            <button
              type="button"
              @click="close"
              class="p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface-ground transition-colors cursor-pointer"
              title="إغلاق الدرج (Esc)"
            >
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <!-- شريط ملخص هوية المريض والتنبيهات -->
          <div
            v-if="resolvedPatient"
            class="px-5 py-3 bg-surface-card/70 border-b border-surface-border space-y-2 shrink-0"
          >
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <AppBadge v-if="resolvedPatient.gender_label" variant="neutral" size="xs">
                {{ resolvedPatient.gender_label }}
              </AppBadge>
              <AppBadge
                v-if="resolvedPatient.age !== null && resolvedPatient.age !== undefined"
                variant="info"
                size="xs"
              >
                {{ resolvedPatient.age }} سنة
              </AppBadge>
              <AppBadge
                v-if="resolvedPatient.blood_type"
                variant="danger"
                size="xs"
                class="font-mono"
                dir="ltr"
              >
                {{ resolvedPatient.blood_type }}
              </AppBadge>
              <span
                v-if="resolvedPatient.phone"
                class="font-mono font-bold text-text-muted"
                dir="ltr"
              >
                {{ resolvedPatient.phone }}
              </span>
            </div>

            <div
              v-if="resolvedPatient.medical_alerts"
              class="px-3 py-1.5 rounded-lg bg-rose-500/12 border border-rose-500/35 text-xs text-rose-700 dark:text-rose-300 font-bold"
            >
              تنبيه طبي / حساسية: {{ resolvedPatient.medical_alerts }}
            </div>

            <div
              v-if="resolvedPatient.chronic_diseases"
              class="px-3 py-1.5 rounded-lg bg-amber-500/12 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 font-bold"
            >
              أمراض مزمنة: {{ resolvedPatient.chronic_diseases }}
            </div>
          </div>

          <!-- التبويبات الرئيسية داخل الدرج -->
          <div
            class="px-5 py-3 bg-surface-section border-b border-surface-border flex flex-wrap items-center justify-between gap-2 shrink-0"
          >
            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="activeTab = 'records'"
                class="px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2"
                :class="
                  activeTab === 'records'
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-surface-card text-text-secondary border border-surface-border hover:text-text-primary'
                "
              >
                <span>الفحوصات والمرفقات</span>
                <span
                  class="px-1.5 py-0.2 rounded-full text-[11px] font-mono"
                  :class="activeTab === 'records' ? 'bg-white/25 text-white' : 'bg-surface-ground'"
                >
                  {{ records.length }}
                </span>
              </button>

              <button
                type="button"
                @click="activeTab = 'visits'"
                class="px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2"
                :class="
                  activeTab === 'visits'
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-surface-card text-text-secondary border border-surface-border hover:text-text-primary'
                "
              >
                <span>الزيارات السابقة</span>
                <span
                  class="px-1.5 py-0.2 rounded-full text-[11px] font-mono"
                  :class="activeTab === 'visits' ? 'bg-white/25 text-white' : 'bg-surface-ground'"
                >
                  {{ visits.length }}
                </span>
              </button>
            </div>

            <span
              v-if="pendingRecordsCount > 0"
              class="text-[11px] font-bold text-amber-600 dark:text-amber-300"
            >
              {{ pendingRecordsCount }} مرفق بانتظار الاعتماد
            </span>
          </div>

          <!-- المحتوى القابل للتمرير -->
          <div class="flex-1 overflow-y-auto p-5 space-y-4">
            <div v-if="loading" class="space-y-3">
              <div
                v-for="n in 4"
                :key="n"
                class="h-24 rounded-xl bg-surface-card border border-surface-border dashboard-shimmer"
              ></div>
            </div>

            <!-- تبويب المرفقات والفحوصات -->
            <template v-else-if="activeTab === 'records'">
              <!-- شرائح التصفية بالتصنيف -->
              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  v-for="cat in categoryFilters"
                  :key="cat.value"
                  type="button"
                  @click="selectedCategory = cat.value"
                  class="px-2.5 py-1 rounded-lg border text-xs font-bold transition-all cursor-pointer"
                  :class="
                    selectedCategory === cat.value
                      ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                      : 'bg-surface-card text-text-secondary border-surface-border hover:border-sky-500/50'
                  "
                >
                  {{ cat.label }}
                </button>
              </div>

              <div
                v-if="filteredRecords.length === 0"
                class="py-12 text-center rounded-2xl bg-surface-card/60 border border-dashed border-surface-border space-y-1"
              >
                <p class="text-sm font-bold text-text-secondary">لا توجد مرفقات في هذا التصنيف</p>
                <p class="text-xs text-text-muted">
                  تظهر هنا نتائج المعمل والأشعة والروشتات المؤرشفة أو المرفوعة من تطبيق المريض.
                </p>
              </div>

              <div v-else class="space-y-2.5">
                <div
                  v-for="record in filteredRecords"
                  :key="record.id"
                  class="p-3.5 rounded-xl bg-surface-card border border-surface-border hover:border-primary/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div class="min-w-0 space-y-1">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="text-sm font-extrabold text-text-primary truncate">
                        {{ record.title || `مستند #${record.id}` }}
                      </span>

                      <AppBadge variant="info" size="xs">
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

                    <div class="flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
                      <span v-if="record.record_date" class="font-mono font-bold" dir="ltr">
                        {{ record.record_date }}
                      </span>
                      <span v-if="record.uploader_role_label">
                        • {{ record.uploader_role_label }}
                      </span>
                      <span v-if="record.doctor?.full_name">
                        • {{ withDoctorTitle(record.doctor.full_name) }}
                      </span>
                    </div>

                    <p v-if="record.quick_notes" class="text-xs text-text-secondary pt-0.5">
                      {{ record.quick_notes }}
                    </p>
                  </div>

                  <div class="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      @click="$emit('preview-record', record)"
                      class="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-sky-600 text-white hover:bg-sky-700 inline-flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <EyeIcon class="w-3.5 h-3.5" />
                      <span>معاينة</span>
                    </button>

                    <button
                      v-if="clinicAuthStore.can('clinic.medical_records.download')"
                      type="button"
                      :disabled="actionLoading"
                      @click="handleDownload(record)"
                      class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-surface-section text-text-secondary border border-surface-border hover:border-primary/60 hover:text-primary transition-all cursor-pointer disabled:opacity-50"
                    >
                      تحميل
                    </button>
                  </div>
                </div>
              </div>
            </template>

            <!-- تبويب الزيارات السابقة -->
            <template v-else>
              <div
                v-if="visits.length === 0"
                class="py-12 text-center rounded-2xl bg-surface-card/60 border border-dashed border-surface-border space-y-1"
              >
                <p class="text-sm font-bold text-text-secondary">لا توجد زيارات سابقة مسجلة</p>
                <p class="text-xs text-text-muted">هذه هي الزيارة الأولى للمريض في النظام.</p>
              </div>

              <div v-else class="space-y-3">
                <div
                  v-for="item in visits"
                  :key="item.id"
                  class="p-4 rounded-xl bg-surface-card border space-y-2.5"
                  :class="
                    currentVisitId && Number(item.id) === Number(currentVisitId)
                      ? 'border-emerald-500/50 bg-emerald-500/5'
                      : 'border-surface-border'
                  "
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2">
                      <span
                        class="px-2 py-0.5 rounded bg-surface-section border border-surface-border font-mono text-xs font-bold text-text-primary"
                        dir="ltr"
                      >
                        {{ item.visit_date }}
                      </span>

                      <span class="text-xs sm:text-sm font-extrabold text-text-primary">
                        {{ withDoctorTitle(item.doctor?.full_name) || 'الطبيب المعالج' }}
                      </span>

                      <span
                        v-if="item.doctor?.specialty?.name"
                        class="text-[11px] font-bold text-info"
                      >
                        ({{ item.doctor.specialty.name }})
                      </span>

                      <AppBadge
                        v-if="currentVisitId && Number(item.id) === Number(currentVisitId)"
                        variant="success"
                        size="xs"
                        pill
                      >
                        الزيارة الحالية
                      </AppBadge>
                    </div>

                    <AppBadge :variant="getVisitStatusVariant(item.status)" size="xs" pill>
                      {{ item.status_label || item.status }}
                    </AppBadge>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div
                      v-if="item.chief_complaint"
                      class="p-2.5 rounded-lg bg-surface-section border border-surface-border/70"
                    >
                      <span class="block text-[10px] font-bold text-text-muted">الشكوى:</span>
                      <p class="font-semibold text-text-primary mt-0.5">
                        {{ item.chief_complaint }}
                      </p>
                    </div>

                    <div
                      v-if="item.diagnosis"
                      class="p-2.5 rounded-lg bg-surface-section border border-surface-border/70"
                    >
                      <span class="block text-[10px] font-bold text-text-muted">التشخيص:</span>
                      <p class="font-semibold text-text-primary mt-0.5">{{ item.diagnosis }}</p>
                    </div>
                  </div>

                  <CardAnswers :answers="item.answers" is-compact />

                  <div
                    v-if="item.doctor_notes"
                    class="p-2.5 rounded-lg bg-primary/5 border border-primary/20 text-xs"
                  >
                    <span class="block text-[10px] font-bold text-primary">ملاحظات الطبيب:</span>
                    <p class="font-semibold text-text-secondary mt-0.5">{{ item.doctor_notes }}</p>
                  </div>

                  <div
                    v-if="item.follow_up_date"
                    class="text-[11px] font-bold text-text-muted flex items-center gap-1.5"
                  >
                    <span>موعد المراجعة المحدد:</span>
                    <span class="font-mono text-primary" dir="ltr">{{ item.follow_up_date }}</span>
                  </div>
                </div>
              </div>
            </template>
          </div>

          <!-- تذييل الدرج -->
          <div
            class="px-5 py-3 bg-surface-card/40 border-t border-surface-border flex items-center justify-between gap-3 shrink-0"
          >
            <span class="text-[11px] text-text-muted">
              تبقى ورقة الكشف مفتوحة ومحتفظة ببياناتك في الخلفية
            </span>
            <AppButton variant="secondary" size="sm" @click="close"> إغلاق السجل </AppButton>
          </div>
        </aside>
      </Transition>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { FolderOpenIcon, XMarkIcon, EyeIcon } from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { useMedicalRecordStore } from '@/modules/clinic/stores/medicalRecordStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import CardAnswers from '@/modules/clinic/components/CardAnswers.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { withDoctorTitle } from '@/modules/clinic/doctorName'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  patient: { type: Object, default: null },
  historyData: { type: Object, default: null },
  visits: { type: Array, default: () => [] },
  records: { type: Array, default: () => [] },
  currentVisitId: { type: [Number, String, null], default: null },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'preview-record'])

const toast = useToast()
const clinicAuthStore = useClinicAuthStore()
const medicalRecordStore = useMedicalRecordStore()
const { actionLoading } = storeToRefs(medicalRecordStore)

const activeTab = ref('records') // 'records' | 'visits'
const selectedCategory = ref('all')

const categoryFilters = [
  { value: 'all', label: 'الكل' },
  { value: 'lab', label: 'تحاليل' },
  { value: 'radiology', label: 'أشعة' },
  { value: 'prescription', label: 'روشتات' },
  { value: 'report', label: 'تقارير' },
  { value: 'visit_card', label: 'كروت الزيارات' },
  { value: 'other', label: 'أخرى' },
]

// يدعم بنية PatientHistoryResource ({ patient: {...}, visits: [...], medical_records: [...] })
const resolvedPatient = computed(() => props.historyData?.patient || props.patient)

const filteredRecords = computed(() => {
  if (selectedCategory.value === 'all') return props.records
  return props.records.filter((r) => r.category === selectedCategory.value)
})

const pendingRecordsCount = computed(
  () => props.records.filter((r) => r.verification_status === 'pending').length,
)

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      selectedCategory.value = 'all'
      activeTab.value = props.records.length > 0 ? 'records' : 'visits'
    }
  },
)

const handleKeydown = (e) => {
  if (e.key === 'Escape' && props.modelValue) {
    close()
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown)
})

const getVerificationVariant = (status) => {
  if (status === 'approved' || status === 'verified') return 'success'
  if (status === 'rejected') return 'danger'
  return 'warning'
}

const getVisitStatusVariant = (status) => {
  if (status === 'completed') return 'success'
  if (status === 'in_consultation' || status === 'ready_for_review') return 'primary'
  if (status === 'pending_lab' || status === 'waiting') return 'warning'
  if (status === 'cancelled' || status === 'no_show') return 'danger'
  return 'info'
}

const handleDownload = async (record) => {
  try {
    const fallbackName = record.title || `medical-record-${record.id}`
    await medicalRecordStore.downloadRecord(record.id, fallbackName)
  } catch {
    toast.error(medicalRecordStore.error || 'تعذر تحميل المستند الطبي.')
  }
}

const close = () => {
  emit('update:modelValue', false)
}
</script>
