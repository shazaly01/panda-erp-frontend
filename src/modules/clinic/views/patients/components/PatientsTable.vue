<!-- src/modules/clinic/views/patients/components/PatientsTable.vue -->
<template>
  <AppCard>
    <AppTable :headers="tableHeaders" :items="patients" :is-loading="loading">
      <!-- 1. رقم الملف الطبي -->
      <template #cell-file_number="{ item }">
        <div class="flex flex-col items-start gap-1 py-1">
          <AppBadge variant="primary" size="sm" class="font-mono tracking-wider">
            {{ item.file_number || `#${item.id}` }}
          </AppBadge>
          <AppBadge v-if="item.has_app_account" variant="info" size="xs" pill>
            حساب تطبيق
          </AppBadge>
        </div>
      </template>

      <!-- 2. الاسم والهاتف وصلة القرابة -->
      <template #cell-patient_info="{ item }">
        <div class="flex flex-col gap-0.5 py-1 text-right" dir="rtl">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-bold text-xs sm:text-sm text-text-primary">
              {{ item.full_name }}
            </span>
            <AppBadge v-if="item.relation_label" variant="secondary" size="xs">
              {{ item.relation_label }}
            </AppBadge>
          </div>

          <span
            v-if="item.phone"
            class="text-[11px] font-mono font-semibold text-text-muted"
            dir="ltr"
          >
            {{ item.phone }}
          </span>
        </div>
      </template>

      <!-- 3. الجنس والعمر وفصيلة الدم -->
      <template #cell-demographics="{ item }">
        <div class="flex items-center justify-center gap-1.5 flex-wrap text-xs">
          <AppBadge v-if="item.gender_label" variant="secondary" size="xs">
            {{ item.gender_label }}
          </AppBadge>

          <span
            v-if="item.age !== null && item.age !== undefined"
            class="font-bold text-text-secondary"
          >
            {{ item.age }} سنة
          </span>

          <AppBadge v-if="item.blood_type" variant="danger" size="xs" class="font-mono" dir="ltr">
            {{ item.blood_type }}
          </AppBadge>
        </div>
      </template>

      <!-- 4. التنبيهات الطبية والأمراض المزمنة -->
      <template #cell-medical_notes="{ item }">
        <div class="flex flex-col gap-1 py-1 text-right max-w-[260px]" dir="rtl">
          <div
            v-if="item.has_medical_alerts || item.medical_alerts"
            class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-danger/10 text-danger border border-danger/30 text-[11px] font-bold line-clamp-1"
            :title="item.medical_alerts"
          >
            <span>⚠ {{ item.medical_alerts }}</span>
          </div>

          <span
            v-if="item.chronic_diseases"
            class="text-[11px] font-semibold text-text-secondary line-clamp-1"
            :title="item.chronic_diseases"
          >
            مزمن: {{ item.chronic_diseases }}
          </span>

          <span
            v-if="!item.medical_alerts && !item.chronic_diseases"
            class="text-xs text-text-muted"
          >
            —
          </span>
        </div>
      </template>

      <!-- 5. الزيارات والمرفقات -->
      <template #cell-activity_counts="{ item }">
        <div class="flex items-center justify-center gap-1.5">
          <AppBadge
            :variant="(item.visits_count ?? 0) > 0 ? 'success' : 'secondary'"
            size="xs"
            pill
          >
            {{ item.visits_count ?? 0 }} زيارة
          </AppBadge>
          <AppBadge :variant="(item.records_count ?? 0) > 0 ? 'info' : 'secondary'" size="xs" pill>
            {{ item.records_count ?? 0 }} مرفق
          </AppBadge>
        </div>
      </template>

      <!-- 6. الإجراءات -->
      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end gap-1.5" @click.stop>
          <button
            @click="$emit('view-history', item)"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-info bg-info/10 hover:bg-info/20 border border-info/30 rounded-lg transition-colors cursor-pointer"
            title="عرض السجل المرضي والزيارات والمرفقات"
            type="button"
          >
            <span>السجل</span>
          </button>

          <button
            v-if="clinicAuthStore.can('clinic.patients.update')"
            @click="$emit('edit', item)"
            class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
            title="تعديل بيانات ملف المريض"
            type="button"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>

          <button
            v-if="clinicAuthStore.can('clinic.patients.delete')"
            @click="$emit('delete', item)"
            class="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
            title="حذف ملف المريض"
            type="button"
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

defineProps({
  patients: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
})

defineEmits(['page-change', 'edit', 'delete', 'view-history'])

const clinicAuthStore = useClinicAuthStore()

const tableHeaders = computed(() => [
  { key: 'file_number', label: 'رقم الملف', class: 'w-[130px]' },
  { key: 'patient_info', label: 'اسم المريض والهاتف', class: 'min-w-[200px]' },
  { key: 'demographics', label: 'البيانات الحيوية', class: 'w-[175px] text-center' },
  { key: 'medical_notes', label: 'التنبيهات والأمراض المزمنة', class: 'min-w-[210px]' },
  { key: 'activity_counts', label: 'النشاط', class: 'w-[145px] text-center' },
  { key: 'actions', label: 'إجراءات', class: 'text-left w-[155px]' },
])
</script>
