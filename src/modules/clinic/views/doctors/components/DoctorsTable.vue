<!-- src/modules/clinic/views/doctors/components/DoctorsTable.vue -->
<template>
  <AppCard>
    <AppTable :headers="tableHeaders" :items="doctors" :is-loading="loading">
      <!-- 1. بيانات الطبيب -->
      <template #cell-doctor_info="{ item }">
        <div class="flex items-center gap-3 py-1 text-right" dir="rtl">
          <DoctorAvatar :doctor="item" class="w-11 h-11" />
          <div class="flex flex-col gap-0.5 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-bold text-xs sm:text-sm text-text-primary">
                {{ item.full_name || `مستخدم #${item.user_id}` }}
              </span>
              <AppBadge v-if="item.title" variant="primary" size="xs">
                {{ item.title }}
              </AppBadge>
            </div>

            <div class="flex items-center gap-3 text-[11px] text-text-muted">
              <span v-if="item.license_number" class="font-mono" dir="ltr">
                ترخيص: {{ item.license_number }}
              </span>
              <span v-if="item.phone" class="font-mono" dir="ltr">
                {{ item.phone }}
              </span>
            </div>
          </div>
        </div>
      </template>

      <!-- 2. التخصص الطبي -->
      <template #cell-specialty="{ item }">
        <div class="flex items-center justify-start">
          <AppBadge v-if="item.specialty?.name" variant="info" size="sm">
            {{ item.specialty.name }}
          </AppBadge>
          <span v-else class="text-xs text-text-muted">—</span>
        </div>
      </template>

      <!-- 3. المراكز الصحية والغرف -->
      <template #cell-centers="{ item }">
        <div class="flex flex-wrap items-center gap-1.5 py-1" dir="rtl">
          <template v-if="getDoctorCenters(item).length > 0">
            <span
              v-for="center in getDoctorCenters(item)"
              :key="center.id"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border bg-surface-ground/80 border-surface-border text-text-secondary"
            >
              <span>{{ center.name }}</span>
              <span
                v-if="center.doctor_assignment?.room_number"
                class="text-[10px] font-mono text-primary"
              >
                ({{ center.doctor_assignment.room_number }})
              </span>
            </span>
          </template>
          <span v-else class="text-xs text-text-muted">غير مرتبط بمركز</span>
        </div>
      </template>

      <!-- 4. مدة الكشف -->
      <template #cell-durations="{ item }">
        <div class="flex flex-col items-center justify-center text-[11px] font-semibold">
          <span class="text-text-primary">
            جديد: <strong class="font-mono">{{ item.default_consultation_minutes ?? 15 }}</strong> د
          </span>
          <span class="text-text-muted">
            مراجعة:
            <strong class="font-mono">{{ item.return_consultation_minutes ?? 10 }}</strong> د
          </span>
        </div>
      </template>

      <!-- 5. حالة الطبيب -->
      <template #cell-status="{ item }">
        <div class="flex justify-center items-center gap-2" dir="rtl" @click.stop>
          <button
            v-if="clinicAuthStore.can('clinic.doctors.update')"
            type="button"
            :disabled="togglingId === item.id"
            @click="$emit('toggle-status', item)"
            class="relative inline-flex items-center cursor-pointer select-none disabled:opacity-50"
            :title="item.is_active ? 'اضغط لتعطيل ملف الطبيب' : 'اضغط لتفعيل ملف الطبيب'"
          >
            <span
              class="w-9 h-5 rounded-full transition-colors duration-200 flex items-center px-0.5"
              :class="item.is_active ? 'bg-success' : 'bg-surface-border'"
            >
              <span
                class="w-4 h-4 rounded-full bg-white shadow transition-transform duration-200"
                :class="item.is_active ? '-translate-x-4' : 'translate-x-0'"
              ></span>
            </span>
          </button>

          <AppBadge :variant="item.is_active ? 'success' : 'danger'" size="xs" pill>
            {{ item.is_active ? 'نشط' : 'موقوف' }}
          </AppBadge>
        </div>
      </template>

      <!-- 6. الإجراءات -->
      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end space-x-1 space-x-reverse" @click.stop>
          <button
            v-if="clinicAuthStore.can('clinic.doctors.update')"
            @click="$emit('edit', item)"
            class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
            title="تعديل ملف الطبيب"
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
            v-if="clinicAuthStore.can('clinic.doctors.delete')"
            @click="$emit('delete', item)"
            class="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
            title="حذف ملف الطبيب"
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
import DoctorAvatar from '@/modules/clinic/components/DoctorAvatar.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

defineProps({
  doctors: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  togglingId: { type: [Number, String], default: null },
})

defineEmits(['page-change', 'edit', 'delete', 'toggle-status'])

const clinicAuthStore = useClinicAuthStore()

const getDoctorCenters = (doctor) => {
  if (Array.isArray(doctor?.medical_centers)) return doctor.medical_centers
  if (Array.isArray(doctor?.medicalCenters)) return doctor.medicalCenters
  return []
}

const tableHeaders = computed(() => [
  { key: 'doctor_info', label: 'الطبيب والترخيص', class: 'min-w-[210px]' },
  { key: 'specialty', label: 'التخصص الطبي', class: 'w-[155px]' },
  { key: 'centers', label: 'المراكز الصحية والغرف', class: 'min-w-[210px]' },
  { key: 'durations', label: 'مدة الكشف', class: 'w-[120px] text-center' },
  { key: 'status', label: 'الحالة', class: 'w-[135px] text-center' },
  { key: 'actions', label: 'إجراءات', class: 'text-left w-[105px]' },
])
</script>
