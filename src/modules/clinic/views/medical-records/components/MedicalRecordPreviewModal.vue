<!-- src/modules/clinic/views/medical-records/components/MedicalRecordPreviewModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="modalTitle"
    size="5xl"
    border-color="border-info"
    :loading="actionLoading"
  >
    <div
      v-if="activeRecord"
      class="grid grid-cols-1 lg:grid-cols-12 gap-4 text-right font-sans"
      dir="rtl"
    >
      <!-- القسم الأيمن (7 أعمدة): عارض الملف المباشر (صورة أو PDF) -->
      <div
        class="lg:col-span-7 rounded-xl bg-surface-ground border border-surface-border overflow-hidden flex flex-col min-h-[420px]"
      >
        <!-- شريط أدوات العارض -->
        <div
          class="px-3.5 py-2 bg-surface-card border-b border-surface-border flex items-center justify-between gap-2"
        >
          <div class="flex items-center gap-2">
            <AppBadge
              :variant="activeRecord.is_pdf ? 'danger' : 'info'"
              size="xs"
              class="font-mono"
            >
              {{ activeRecord.is_pdf ? 'PDF' : 'صورة' }}
            </AppBadge>
            <span
              v-if="activeRecord.file_size"
              class="text-[11px] font-mono text-text-muted"
              dir="ltr"
            >
              {{ formatFileSize(activeRecord.file_size) }}
            </span>
          </div>

          <div class="flex items-center gap-1.5">
            <button
              v-if="previewObjectUrl && !activeRecord.is_pdf"
              type="button"
              @click="imageZoomed = !imageZoomed"
              class="px-2.5 py-1 rounded-md text-[11px] font-bold bg-surface-section text-text-secondary border border-surface-border hover:border-primary/50 transition-colors cursor-pointer"
            >
              {{ imageZoomed ? 'ملاءمة الشاشة' : 'تكبير الصورة' }}
            </button>

            <button
              v-if="previewObjectUrl"
              type="button"
              @click="openInNewTab"
              class="px-2.5 py-1 rounded-md text-[11px] font-bold bg-info/10 text-info border border-info/30 hover:bg-info/20 transition-colors cursor-pointer"
            >
              فتح بملء الشاشة
            </button>

            <button
              v-if="clinicAuthStore.can('clinic.medical_records.download')"
              type="button"
              :disabled="actionLoading"
              @click="handleDownload"
              class="px-2.5 py-1 rounded-md text-[11px] font-bold bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 transition-colors cursor-pointer disabled:opacity-50"
            >
              تحميل
            </button>
          </div>
        </div>

        <!-- محتوى المعاينة -->
        <div class="flex-1 flex items-center justify-center p-2 overflow-auto max-h-[540px]">
          <div v-if="previewLoading" class="py-16 text-center space-y-2">
            <p class="text-xs font-bold text-text-muted animate-pulse">
              جاري تحميل معاينة المستند الطبي...
            </p>
          </div>

          <div v-else-if="previewError" class="py-12 px-4 text-center space-y-2">
            <p class="text-xs font-bold text-danger">تعذر عرض المعاينة المباشرة لهذا الملف.</p>
            <AppButton
              v-if="clinicAuthStore.can('clinic.medical_records.download')"
              size="sm"
              @click="handleDownload"
            >
              تحميل الملف إلى جهازك
            </AppButton>
          </div>

          <iframe
            v-else-if="previewObjectUrl && isPdfContent"
            :src="previewObjectUrl"
            title="معاينة المستند الطبي"
            class="w-full h-[500px] rounded-lg border border-surface-border bg-white"
          ></iframe>

          <img
            v-else-if="previewObjectUrl"
            :src="previewObjectUrl"
            :alt="activeRecord.title || 'مستند طبي'"
            @click="imageZoomed = !imageZoomed"
            class="rounded-lg transition-all cursor-zoom-in"
            :class="imageZoomed ? 'max-w-none w-auto' : 'max-h-[500px] w-auto object-contain'"
          />
        </div>
      </div>

      <!-- القسم الأيسر (5 أعمدة): تفاصيل المستند + لوحة الاعتماد والرفض -->
      <div class="lg:col-span-5 flex flex-col justify-between space-y-3.5">
        <!-- بطاقة البيانات الوصفية -->
        <div class="p-3.5 rounded-xl bg-surface-header border border-surface-border space-y-2.5">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <AppBadge variant="info" size="sm">
              {{ activeRecord.category_label || activeRecord.category }}
            </AppBadge>

            <AppBadge :variant="getStatusVariant(activeRecord.verification_status)" size="sm" pill>
              {{
                activeRecord.verification_status_label ||
                getStatusLabel(activeRecord.verification_status)
              }}
            </AppBadge>
          </div>

          <h4 class="text-sm font-extrabold text-text-primary leading-snug">
            {{ activeRecord.title }}
          </h4>

          <div class="space-y-1.5 pt-1 border-t border-surface-border/60 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="text-text-muted font-semibold">المريض:</span>
              <span class="font-bold text-text-primary">
                {{ activeRecord.patient?.full_name || `#${activeRecord.patient_id}` }}
                <span
                  v-if="activeRecord.patient?.file_number"
                  class="font-mono text-[11px] text-primary"
                >
                  ({{ activeRecord.patient.file_number }})
                </span>
              </span>
            </div>

            <div v-if="activeRecord.record_date" class="flex items-center justify-between gap-2">
              <span class="text-text-muted font-semibold">تاريخ المستند:</span>
              <span class="font-mono font-bold text-text-secondary" dir="ltr">
                {{ activeRecord.record_date }}
              </span>
            </div>

            <div
              v-if="activeRecord.uploader_role_label"
              class="flex items-center justify-between gap-2"
            >
              <span class="text-text-muted font-semibold">جهة الرفع:</span>
              <span class="font-bold text-text-secondary">
                {{ activeRecord.uploader_role_label }}
              </span>
            </div>

            <div
              v-if="activeRecord.medical_center?.name"
              class="flex items-center justify-between gap-2"
            >
              <span class="text-text-muted font-semibold">المركز الصحي:</span>
              <span class="font-bold text-text-secondary">
                {{ activeRecord.medical_center.name }}
              </span>
            </div>

            <div
              v-if="activeRecord.doctor?.full_name"
              class="flex items-center justify-between gap-2"
            >
              <span class="text-text-muted font-semibold">الطبيب:</span>
              <span class="font-bold text-text-secondary">
                {{ activeRecord.doctor.full_name }}
              </span>
            </div>

            <div
              v-if="activeRecord.verified_by_name"
              class="flex items-center justify-between gap-2"
            >
              <span class="text-text-muted font-semibold">تمت المراجعة بواسطة:</span>
              <span class="font-bold text-success">
                {{ activeRecord.verified_by_name }}
              </span>
            </div>
          </div>
        </div>

        <!-- لوحة مراجعة واعتماد المستند -->
        <div
          v-if="clinicAuthStore.can('clinic.medical_records.verify')"
          class="p-3.5 rounded-xl bg-surface-card border border-surface-border space-y-3"
        >
          <div class="flex items-center justify-between">
            <h5 class="text-xs font-extrabold text-text-primary">مراجعة واعتماد المستند الطبي</h5>
            <span
              v-if="activeRecord.verification_status === 'pending'"
              class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-warning/15 text-warning border border-warning/30"
            >
              بانتظار القرار
            </span>
          </div>

          <div class="flex flex-col space-y-1">
            <label for="verify-quick-notes" class="text-[11px] font-bold text-text-secondary">
              ملاحظات الطبيب / المراجع (تُحفظ مع القرار)
            </label>
            <textarea
              id="verify-quick-notes"
              rows="3"
              v-model="quickNotesInput"
              placeholder="اكتب ملاحظة طبية أو سبب الرفض في حال عدم وضوح الصورة..."
              class="w-full px-3 py-2 bg-surface-section border border-surface-border rounded-lg text-xs font-semibold text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
            ></textarea>
          </div>

          <div class="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              :disabled="actionLoading"
              @click="submitVerification('approved')"
              class="py-2.5 px-3 rounded-lg text-xs font-bold bg-success text-white hover:bg-success/90 shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              ✓ اعتماد المستند
            </button>

            <button
              type="button"
              :disabled="actionLoading"
              @click="submitVerification('rejected')"
              class="py-2.5 px-3 rounded-lg text-xs font-bold bg-danger/10 text-danger border border-danger/35 hover:bg-danger/20 transition-all cursor-pointer disabled:opacity-50"
            >
              ✕ رفض المستند
            </button>
          </div>
        </div>

        <!-- عرض الملاحظات فقط إن لم يكن لدى المستخدم صلاحية الاعتماد -->
        <div
          v-else-if="activeRecord.quick_notes"
          class="p-3 rounded-xl bg-surface-card border border-surface-border text-xs space-y-1"
        >
          <span class="text-[11px] font-bold text-text-muted block">ملاحظات المراجعة:</span>
          <p class="font-semibold text-text-primary">{{ activeRecord.quick_notes }}</p>
        </div>
      </div>
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="actionLoading">
        إغلاق المعاينة
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { useMedicalRecordStore } from '@/modules/clinic/stores/medicalRecordStore'

import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  record: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'verified'])

const toast = useToast()
const clinicAuthStore = useClinicAuthStore()
const medicalRecordStore = useMedicalRecordStore()

const { previewLoading, actionLoading } = storeToRefs(medicalRecordStore)

const localRecord = ref(null)
const previewObjectUrl = ref('')
const previewMimeType = ref('')
const previewError = ref(false)
const imageZoomed = ref(false)
const quickNotesInput = ref('')

const activeRecord = computed(() => localRecord.value || props.record)

const modalTitle = computed(() =>
  activeRecord.value?.title
    ? `معاينة المستند: ${activeRecord.value.title}`
    : 'معاينة المستند الطبي',
)

const isPdfContent = computed(() => {
  if (previewMimeType.value) {
    return previewMimeType.value.includes('pdf')
  }
  return Boolean(activeRecord.value?.is_pdf)
})

const statusLabels = {
  approved: 'معتمد',
  pending: 'بانتظار مراجعة الطبيب',
  rejected: 'مرفوض',
}

const getStatusLabel = (status) => statusLabels[status] || status

const getStatusVariant = (status) => {
  if (status === 'approved') return 'success'
  if (status === 'rejected') return 'danger'
  return 'warning'
}

const revokePreviewUrl = () => {
  if (previewObjectUrl.value) {
    window.URL.revokeObjectURL(previewObjectUrl.value)
    previewObjectUrl.value = ''
  }
  previewMimeType.value = ''
}

onBeforeUnmount(() => {
  revokePreviewUrl()
})

const loadPreview = async (recordObj) => {
  if (!recordObj?.id) return

  revokePreviewUrl()
  previewError.value = false
  imageZoomed.value = false
  localRecord.value = { ...recordObj }
  quickNotesInput.value = recordObj.quick_notes || ''

  try {
    const { url, contentType } = await medicalRecordStore.getRecordPreviewUrl(recordObj.id)
    previewObjectUrl.value = url
    previewMimeType.value = contentType || recordObj.mime_type || ''
  } catch {
    previewError.value = true
  }
}

watch(
  () => [props.modelValue, props.record?.id],
  ([isOpen]) => {
    if (isOpen && props.record?.id) {
      loadPreview(props.record)
    } else if (!isOpen) {
      revokePreviewUrl()
      localRecord.value = null
    }
  },
  { immediate: true },
)

const openInNewTab = () => {
  if (!previewObjectUrl.value) return
  window.open(previewObjectUrl.value, '_blank', 'noopener,noreferrer')
}

const handleDownload = async () => {
  if (!activeRecord.value?.id) return
  try {
    const fallbackName = activeRecord.value.title || `medical-record-${activeRecord.value.id}`
    await medicalRecordStore.downloadRecord(activeRecord.value.id, fallbackName)
  } catch {
    toast.error(medicalRecordStore.error || 'فشل تحميل المستند الطبي.')
  }
}

const submitVerification = async (statusValue) => {
  if (!activeRecord.value?.id) return

  try {
    const response = await medicalRecordStore.verifyRecord(activeRecord.value.id, {
      verification_status: statusValue,
      quick_notes: quickNotesInput.value?.trim() || null,
    })
    const updated = response?.data ?? response
    if (updated && updated.id) {
      localRecord.value = updated
    }

    toast.success(
      statusValue === 'approved' ? 'تم اعتماد المستند الطبي بنجاح.' : 'تم تسجيل رفض المستند الطبي.',
    )
    emit('verified', updated)
  } catch {
    toast.error(medicalRecordStore.error || 'فشل تحديث حالة اعتماد المستند.')
  }
}

const formatFileSize = (bytes) => {
  const size = Number(bytes || 0)
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}

const close = () => {
  if (actionLoading.value) return
  emit('update:modelValue', false)
}
</script>
