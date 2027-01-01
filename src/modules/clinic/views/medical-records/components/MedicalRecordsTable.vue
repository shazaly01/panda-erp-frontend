<!-- src/modules/clinic/views/medical-records/components/MedicalRecordsTable.vue -->
<template>
  <AppCard>
    <AppTable :headers="tableHeaders" :items="records" :is-loading="loading">
      <!-- 1. المستند الطبي ونوع الملف -->
      <template #cell-record_info="{ item }">
        <div class="flex items-start gap-2.5 py-1 text-right" dir="rtl">
          <span
            class="px-2 py-1 rounded-md text-[10px] font-mono font-extrabold shrink-0 mt-0.5 border"
            :class="
              item.is_pdf
                ? 'bg-danger/10 text-danger border-danger/30'
                : 'bg-info/10 text-info border-info/30'
            "
          >
            {{ item.is_pdf ? 'PDF' : 'IMG' }}
          </span>

          <div class="min-w-0 space-y-0.5">
            <button
              v-if="clinicAuthStore.can('clinic.medical_records.view')"
              type="button"
              @click="$emit('preview', item)"
              class="font-bold text-xs sm:text-sm text-text-primary hover:text-primary transition-colors text-right line-clamp-1 cursor-pointer"
              :title="item.title"
            >
              {{ item.title }}
            </button>
            <span v-else class="font-bold text-xs sm:text-sm text-text-primary line-clamp-1">
              {{ item.title }}
            </span>

            <div class="flex items-center gap-2 flex-wrap text-[11px] text-text-muted">
              <span v-if="item.file_size" class="font-mono" dir="ltr">
                {{ formatFileSize(item.file_size) }}
              </span>
              <span
                v-if="item.quick_notes"
                class="truncate max-w-[210px]"
                :title="item.quick_notes"
              >
                — {{ item.quick_notes }}
              </span>
            </div>
          </div>
        </div>
      </template>

      <!-- 2. المريض وجهـة الرفع -->
      <template #cell-patient_info="{ item }">
        <div class="flex flex-col gap-1 py-1 text-right" dir="rtl">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="font-bold text-xs text-text-primary">
              {{ item.patient?.full_name || `مريض #${item.patient_id}` }}
            </span>
            <AppBadge
              v-if="item.patient?.file_number"
              variant="primary"
              size="xs"
              class="font-mono"
            >
              {{ item.patient.file_number }}
            </AppBadge>
          </div>

          <span v-if="item.uploader_role_label" class="text-[11px] text-text-muted">
            رفع بواسطة: <strong class="text-text-secondary">{{ item.uploader_role_label }}</strong>
          </span>
        </div>
      </template>

      <!-- 3. تصنيف المستند -->
      <template #cell-category="{ item }">
        <div class="flex justify-center">
          <AppBadge :variant="getCategoryVariant(item.category)" size="xs">
            {{ item.category_label || getCategoryLabel(item.category) }}
          </AppBadge>
        </div>
      </template>

      <!-- 4. التاريخ والمركز والطبيب -->
      <template #cell-context_info="{ item }">
        <div class="flex flex-col gap-0.5 text-right text-xs" dir="rtl">
          <span
            v-if="item.record_date || item.created_at"
            class="font-mono font-bold text-text-secondary text-[11px]"
            dir="ltr"
          >
            {{ item.record_date || String(item.created_at).slice(0, 10) }}
          </span>

          <span v-if="item.medical_center?.name" class="text-[11px] text-text-muted truncate">
            {{ item.medical_center.name }}
          </span>

          <span v-if="item.doctor?.full_name" class="text-[11px] font-semibold text-info truncate">
            {{ withDoctorTitle(item.doctor.full_name) }}
          </span>
        </div>
      </template>

      <!-- 5. حالة الاعتماد -->
      <template #cell-verification="{ item }">
        <div class="flex flex-col items-center justify-center gap-0.5">
          <AppBadge :variant="getStatusVariant(item.verification_status)" size="xs" pill>
            {{ item.verification_status_label || getStatusLabel(item.verification_status) }}
          </AppBadge>

          <span
            v-if="item.verified_by_name"
            class="text-[10px] text-text-muted truncate max-w-[130px]"
            :title="`تمت المراجعة بواسطة: ${item.verified_by_name}`"
          >
            {{ item.verified_by_name }}
          </span>
        </div>
      </template>

      <!-- 6. الإجراءات -->
      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end gap-1.5" @click.stop>
          <button
            v-if="clinicAuthStore.can('clinic.medical_records.view')"
            type="button"
            @click="$emit('preview', item)"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg border transition-colors cursor-pointer"
            :class="
              item.verification_status === 'pending' &&
              clinicAuthStore.can('clinic.medical_records.verify')
                ? 'bg-warning/15 text-warning border-warning/40 hover:bg-warning/25'
                : 'bg-info/10 text-info border-info/30 hover:bg-info/20'
            "
            title="معاينة المستند الطبي واعتماده"
          >
            <span>
              {{
                item.verification_status === 'pending' &&
                clinicAuthStore.can('clinic.medical_records.verify')
                  ? 'مراجعة'
                  : 'معاينة'
              }}
            </span>
          </button>

          <button
            v-if="clinicAuthStore.can('clinic.medical_records.download')"
            type="button"
            :disabled="downloadingId === item.id"
            @click="$emit('download', item)"
            class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            title="تحميل الملف"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
          </button>

          <button
            v-if="clinicAuthStore.can('clinic.medical_records.delete')"
            type="button"
            @click="$emit('delete', item)"
            class="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
            title="حذف المستند الطبي"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </template>
    </AppTable>

    <AppPagination :meta="pagination" @page-change="$emit('page-change', $event)" />
  </AppCard>
</template>

<script setup>
import { computed } from 'vue'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import { withDoctorTitle } from '@/modules/clinic/doctorName'

defineProps({
  records: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  downloadingId: { type: [Number, String], default: null },
})

defineEmits(['page-change', 'preview', 'download', 'delete'])

const clinicAuthStore = useClinicAuthStore()

const categoryLabels = {
  prescription: 'روشتة / وصفة طبية',
  lab: 'تحليل مخبري',
  radiology: 'أشعة / تصوير طبي',
  report: 'تقرير طبي',
  visit_card: 'كرت الزيارة',
  other: 'مرفق آخر',
}

const categoryVariants = {
  lab: 'info',
  radiology: 'warning',
  prescription: 'primary',
  report: 'success',
  visit_card: 'primary',
  other: 'secondary',
}

const statusLabels = {
  approved: 'معتمد',
  pending: 'بانتظار مراجعة الطبيب',
  rejected: 'مرفوض',
}

const getCategoryLabel = (cat) => categoryLabels[cat] || cat
const getCategoryVariant = (cat) => categoryVariants[cat] || 'secondary'
const getStatusLabel = (status) => statusLabels[status] || status

const getStatusVariant = (status) => {
  if (status === 'approved') return 'success'
  if (status === 'rejected') return 'danger'
  return 'warning'
}

const formatFileSize = (bytes) => {
  const size = Number(bytes || 0)
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}

const tableHeaders = computed(() => [
  { key: 'record_info', label: 'المستند الطبي', class: 'min-w-[230px]' },
  { key: 'patient_info', label: 'المريض وجهة الرفع', class: 'min-w-[190px]' },
  { key: 'category', label: 'التصنيف', class: 'w-[145px] text-center' },
  { key: 'context_info', label: 'التاريخ والمركز', class: 'min-w-[165px]' },
  { key: 'verification', label: 'حالة الاعتماد', class: 'w-[155px] text-center' },
  { key: 'actions', label: 'إجراءات', class: 'text-left w-[155px]' },
])
</script>
