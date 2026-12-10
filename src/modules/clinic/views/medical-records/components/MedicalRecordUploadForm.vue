<!-- src/modules/clinic/views/medical-records/components/MedicalRecordUploadForm.vue -->
<template>
  <div
    class="-m-3 p-4 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-3.5 text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <!-- 1. اختيار المريض (بحث فوري أو عرض المريض المحدد مسبقاً) -->
    <div class="p-3 rounded-xl bg-surface-card/90 border border-surface-border space-y-2">
      <div class="flex items-center justify-between">
        <label class="text-xs font-bold text-text-secondary"> المريض صاحب المستند * </label>
        <button
          v-if="selectedPatient && !lockPatient"
          type="button"
          @click="clearSelectedPatient"
          class="text-[11px] font-bold text-danger hover:underline cursor-pointer"
        >
          تغيير المريض
        </button>
      </div>

      <!-- بطاقة المريض المختار -->
      <div
        v-if="selectedPatient"
        class="p-2.5 rounded-lg bg-primary/5 border border-primary/30 flex flex-wrap items-center justify-between gap-2"
      >
        <div class="flex items-center gap-2 flex-wrap">
          <AppBadge
            v-if="selectedPatient.file_number"
            variant="primary"
            size="sm"
            class="font-mono tracking-wider"
          >
            {{ selectedPatient.file_number }}
          </AppBadge>
          <span class="text-xs sm:text-sm font-extrabold text-text-primary">
            {{ selectedPatient.full_name }}
          </span>
          <span
            v-if="selectedPatient.phone"
            class="text-[11px] font-mono text-text-muted"
            dir="ltr"
          >
            ({{ selectedPatient.phone }})
          </span>
        </div>

        <span
          v-if="selectedPatient.medical_alerts"
          class="px-2 py-0.5 rounded bg-danger/10 text-danger border border-danger/30 text-[10px] font-bold"
        >
          ⚠ {{ selectedPatient.medical_alerts }}
        </span>
      </div>

      <!-- صندوق البحث السريع عن مريض -->
      <div v-else class="relative">
        <div
          class="relative w-full h-[42px] bg-surface-section border border-surface-border rounded-lg flex items-center transition-all hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
        >
          <span class="absolute right-3 text-text-muted pointer-events-none">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </span>

          <input
            type="text"
            v-model="patientSearchText"
            @input="onPatientSearchInput"
            @focus="showDropdown = true"
            placeholder="ابحث باسم المريض، رقم الملف الطبي، أو رقم الهاتف..."
            class="block w-full h-full pr-9 pl-3 bg-transparent text-text-primary placeholder:text-text-muted focus:outline-none text-xs font-semibold"
          />

          <span
            v-if="searchLoading"
            class="absolute left-3 text-[11px] font-bold text-primary animate-pulse"
          >
            جاري البحث...
          </span>
        </div>

        <!-- قائمة نتائج البحث المنسدلة -->
        <div
          v-if="showDropdown && patientSearchText.trim().length > 0"
          class="mt-1.5 rounded-xl bg-surface-section border border-surface-border shadow-xl max-h-48 overflow-y-auto divide-y divide-surface-border/60"
        >
          <div
            v-if="!searchLoading && searchResults.length === 0"
            class="p-3 text-center text-xs font-semibold text-text-muted"
          >
            لا توجد نتائج مطابقة لـ "{{ patientSearchText }}"
          </div>

          <button
            v-for="patient in searchResults"
            :key="patient.id"
            type="button"
            @click="selectPatient(patient)"
            class="w-full px-3 py-2 text-right hover:bg-primary/10 transition-colors flex items-center justify-between gap-2 cursor-pointer"
          >
            <div class="flex items-center gap-2 min-w-0">
              <AppBadge
                v-if="patient.file_number"
                variant="primary"
                size="xs"
                class="font-mono shrink-0"
              >
                {{ patient.file_number }}
              </AppBadge>
              <span class="text-xs font-bold text-text-primary truncate">
                {{ patient.full_name }}
              </span>
            </div>

            <span
              v-if="patient.phone"
              class="text-[11px] font-mono text-text-muted shrink-0"
              dir="ltr"
            >
              {{ patient.phone }}
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- 2. تصنيف المستند الطبي (اختيار سريع بالأزرار) -->
    <div class="space-y-1.5">
      <label class="block text-xs font-bold text-text-secondary pr-1"> نوع المستند الطبي * </label>
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
        <button
          v-for="cat in categoryOptions"
          :key="cat.value"
          type="button"
          :aria-pressed="modelValue.category === cat.value"
          @click="updateField('category', cat.value)"
          class="py-2 px-2 rounded-lg border text-xs font-bold text-center transition-all cursor-pointer select-none"
          :class="
            modelValue.category === cat.value
              ? 'bg-primary text-white border-primary shadow-xs'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50 hover:text-text-primary'
          "
        >
          {{ cat.label }}
        </button>
      </div>
    </div>

    <!-- 3. منطقة سحب وإفلات الملف (صورة أو PDF) -->
    <div class="space-y-1.5">
      <label class="block text-xs font-bold text-text-secondary pr-1">
        ملف المستند (صورة JPG/PNG/WEBP أو ملف PDF) *
      </label>

      <input
        ref="fileInputRef"
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        class="hidden"
        @change="handleFileInputChange"
      />

      <!-- حالة عدم اختيار ملف بعد -->
      <div
        v-if="!modelValue.file"
        @click="triggerFilePicker"
        @dragover.prevent="isDragging = true"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="handleFileDrop"
        class="p-5 rounded-xl border-2 border-dashed transition-all cursor-pointer text-center space-y-1.5"
        :class="
          isDragging
            ? 'border-primary bg-primary/10'
            : 'border-surface-border bg-surface-card/70 hover:border-primary/60 hover:bg-surface-card'
        "
      >
        <div
          class="w-10 h-10 mx-auto rounded-xl bg-primary/10 text-primary flex items-center justify-center"
        >
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
            />
          </svg>
        </div>
        <p class="text-xs font-bold text-text-primary">
          اضغط لاختيار الملف من جهازك أو اسحبه وأفلته هنا
        </p>
        <p class="text-[11px] text-text-muted">الصيغ المدعومة: PDF, JPG, PNG, WEBP</p>
      </div>

      <!-- حالة وجود ملف مختار مع معاينة مصغرة -->
      <div
        v-else
        class="p-3 rounded-xl bg-surface-card border border-primary/40 flex items-center justify-between gap-3"
      >
        <div class="flex items-center gap-3 min-w-0">
          <!-- مصغرة الصورة أو شارة PDF -->
          <div
            class="w-14 h-14 rounded-lg border border-surface-border bg-surface-section overflow-hidden flex items-center justify-center shrink-0"
          >
            <img
              v-if="localImagePreviewUrl"
              :src="localImagePreviewUrl"
              alt="معاينة"
              class="w-full h-full object-cover"
            />
            <span
              v-else
              class="text-xs font-mono font-extrabold text-danger bg-danger/10 px-2 py-1 rounded"
            >
              PDF
            </span>
          </div>

          <div class="min-w-0 space-y-0.5">
            <p class="text-xs font-extrabold text-text-primary truncate" dir="ltr">
              {{ modelValue.file.name }}
            </p>
            <p class="text-[11px] font-mono text-text-muted" dir="ltr">
              {{ formatFileSize(modelValue.file.size) }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            @click="triggerFilePicker"
            class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-surface-section text-text-secondary border border-surface-border hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
          >
            تغيير
          </button>

          <button
            type="button"
            @click="clearSelectedFile"
            class="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
            title="إزالة الملف"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- 4. عنوان المستند + تاريخ الفحص / المستند -->
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
      <div class="sm:col-span-7">
        <AppInput
          id="record-title-input"
          type="text"
          label="عنوان المستند الطبي *"
          :model-value="modelValue.title"
          @update:model-value="handleTitleInput($event)"
          placeholder="مثال: تحليل صورة دم كاملة CBC، أشعة صدر..."
          maxlength="200"
          required
        />
      </div>

      <div class="sm:col-span-5">
        <div class="flex items-center justify-between mb-1.5">
          <label
            for="record-date-input"
            class="block text-xs font-semibold text-text-muted select-none"
          >
            تاريخ المستند
          </label>
          <button
            type="button"
            @click="updateField('record_date', todayDateStr)"
            class="text-[11px] font-bold text-primary hover:underline cursor-pointer"
          >
            اليوم
          </button>
        </div>
        <input
          id="record-date-input"
          type="date"
          :max="todayDateStr"
          :value="modelValue.record_date"
          @input="updateField('record_date', $event.target.value)"
          dir="ltr"
          class="block w-full h-[42px] rounded-lg px-3 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-text-primary text-sm font-bold font-mono text-center shadow-2xs hover:border-primary/70 focus:bg-surface-section dark:focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
        />
      </div>
    </div>

    <!-- 5. المركز الصحي + الطبيب (اختياري) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <AppDropdown
          id="record-center-id"
          label="المركز الصحي (اختياري)"
          :model-value="modelValue.medical_center_id"
          @update:model-value="updateField('medical_center_id', $event)"
          :options="centers"
          option-label="name"
          option-value="id"
          placeholder="اختر المركز الصحي..."
          filter-placeholder="ابحث باسم المركز..."
        />
      </div>

      <div>
        <AppDropdown
          id="record-doctor-id"
          label="الطبيب المعالج (اختياري)"
          :model-value="modelValue.doctor_id"
          @update:model-value="updateField('doctor_id', $event)"
          :options="doctors"
          option-label="full_name"
          option-value="id"
          placeholder="اختر الطبيب..."
          filter-placeholder="ابحث باسم الطبيب..."
        />
      </div>
    </div>

    <!-- 6. ملاحظات سريعة -->
    <div class="flex flex-col space-y-1">
      <label for="record-quick-notes" class="text-xs font-bold text-text-secondary pr-1">
        ملاحظات سريعة حول المستند (اختياري)
      </label>
      <textarea
        id="record-quick-notes"
        rows="2"
        :value="modelValue.quick_notes"
        @input="updateField('quick_notes', $event.target.value)"
        placeholder="أي ملاحظة مختصرة تظهر للطبيب عند استعراض المستند..."
        class="w-full px-3 py-2 bg-surface-card border border-surface-border rounded-lg text-xs font-semibold text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
      ></textarea>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { usePatientStore } from '@/modules/clinic/stores/patientStore'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
  initialPatient: { type: Object, default: null },
  lockPatient: { type: Boolean, default: false },
  centers: { type: Array, default: () => [] },
  doctors: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue'])

const patientStore = usePatientStore()
const { searchResults, searchLoading } = storeToRefs(patientStore)

const categoryOptions = [
  { value: 'lab', label: 'تحليل مخبري' },
  { value: 'radiology', label: 'أشعة / تصوير' },
  { value: 'prescription', label: 'روشتة طبية' },
  { value: 'report', label: 'تقرير طبي' },
  { value: 'other', label: 'مرفق آخر' },
]

const todayDateStr = computed(() => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
})

// إدارة البحث عن المريض
const selectedPatient = ref(null)
const patientSearchText = ref('')
const showDropdown = ref(false)
let searchDebounce = null

watch(
  () => props.initialPatient,
  (val) => {
    if (val && val.id) {
      selectedPatient.value = val
    }
  },
  { immediate: true },
)

const onPatientSearchInput = () => {
  showDropdown.value = true
  clearTimeout(searchDebounce)
  searchDebounce = setTimeout(() => {
    patientStore.searchPatients(patientSearchText.value)
  }, 350)
}

const selectPatient = (patient) => {
  selectedPatient.value = patient
  patientSearchText.value = ''
  showDropdown.value = false
  patientStore.clearSearchResults()
  updateField('patient_id', Number(patient.id))
}

const clearSelectedPatient = () => {
  selectedPatient.value = null
  patientSearchText.value = ''
  updateField('patient_id', null)
}

// إدارة الملف المحلي والمعاينة المصغرة
const fileInputRef = ref(null)
const isDragging = ref(false)
const localImagePreviewUrl = ref('')
const titleManuallyEdited = ref(false)

const revokeLocalPreview = () => {
  if (localImagePreviewUrl.value) {
    URL.revokeObjectURL(localImagePreviewUrl.value)
    localImagePreviewUrl.value = ''
  }
}

onBeforeUnmount(() => {
  revokeLocalPreview()
  clearTimeout(searchDebounce)
})

const triggerFilePicker = () => {
  fileInputRef.value?.click()
}

const applySelectedFile = (file) => {
  if (!file) return
  revokeLocalPreview()

  if (file.type && file.type.startsWith('image/')) {
    localImagePreviewUrl.value = URL.createObjectURL(file)
  }

  const nextModel = {
    ...props.modelValue,
    file,
  }

  if (!titleManuallyEdited.value && !String(nextModel.title || '').trim()) {
    const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ')
    nextModel.title = cleanName
  }

  emit('update:modelValue', nextModel)
}

const handleFileInputChange = (event) => {
  const file = event.target?.files?.[0]
  if (file) {
    applySelectedFile(file)
  }
  if (event.target) {
    event.target.value = ''
  }
}

const handleFileDrop = (event) => {
  isDragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) {
    applySelectedFile(file)
  }
}

const clearSelectedFile = () => {
  revokeLocalPreview()
  updateField('file', null)
}

const handleTitleInput = (val) => {
  titleManuallyEdited.value = Boolean(String(val || '').trim())
  updateField('title', val)
}

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}

const formatFileSize = (bytes) => {
  const size = Number(bytes || 0)
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}
</script>
