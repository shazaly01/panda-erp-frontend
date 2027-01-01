<!-- src/modules/clinic/views/schedules/components/DoctorSchedulesTable.vue -->
<template>
  <AppCard>
    <AppTable :headers="tableHeaders" :items="schedules" :is-loading="loading">
      <!-- 1. اليوم والفترة -->
      <template #cell-day_info="{ item }">
        <div class="flex flex-col gap-1 py-1 text-right" dir="rtl">
          <div class="flex items-center gap-2">
            <AppBadge variant="primary" size="sm">
              {{ item.day_name || getDayLabel(item.day_of_week) }}
            </AppBadge>
            <span v-if="item.shift_label" class="text-xs font-bold text-text-secondary">
              {{ item.shift_label }}
            </span>
          </div>
        </div>
      </template>

      <!-- 2. الطبيب والتخصص -->
      <template #cell-doctor_info="{ item }">
        <div class="flex items-center gap-2.5 text-right" dir="rtl">
          <DoctorAvatar :doctor="item.doctor" class="w-9 h-9" />
          <div class="flex flex-col gap-0.5 min-w-0">
            <span class="font-bold text-xs sm:text-sm text-text-primary">
              {{ item.doctor?.full_name || `طبيب #${item.doctor_id}` }}
            </span>
            <span v-if="item.doctor?.specialty?.name" class="text-[11px] font-semibold text-info">
              {{ item.doctor.specialty.name }}
            </span>
          </div>
        </div>
      </template>

      <!-- 3. المركز الصحي -->
      <template #cell-center="{ item }">
        <div class="text-xs font-bold text-text-secondary">
          {{ item.medical_center?.name || `مركز #${item.medical_center_id}` }}
        </div>
      </template>

      <!-- 4. التوقيت -->
      <template #cell-time_range="{ item }">
        <div class="flex justify-center">
          <span
            class="inline-flex items-center px-2.5 py-1 rounded-md bg-surface-ground border border-surface-border text-xs font-mono font-extrabold text-text-primary"
            dir="ltr"
          >
            {{ formatTime(item.start_time) }} - {{ formatTime(item.end_time) }}
          </span>
        </div>
      </template>

      <!-- 5. الحد الأقصى للحجوزات -->
      <template #cell-max_bookings="{ item }">
        <div class="flex justify-center">
          <AppBadge :variant="item.max_bookings ? 'warning' : 'secondary'" size="xs" pill>
            {{ item.max_bookings ? `${item.max_bookings} حجز` : 'مفتوح' }}
          </AppBadge>
        </div>
      </template>

      <!-- 6. حالة التفعيل -->
      <template #cell-status="{ item }">
        <div class="flex justify-center items-center gap-2" dir="rtl" @click.stop>
          <button
            v-if="clinicAuthStore.can('clinic.schedules.update')"
            type="button"
            :disabled="togglingId === item.id"
            @click="$emit('toggle-status', item)"
            class="relative inline-flex items-center cursor-pointer select-none disabled:opacity-50"
            :title="item.is_active ? 'اضغط لتعطيل موعد الدوام' : 'اضغط لتفعيل موعد الدوام'"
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

      <!-- 7. الإجراءات -->
      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end space-x-1 space-x-reverse" @click.stop>
          <button
            v-if="clinicAuthStore.can('clinic.schedules.update')"
            @click="$emit('edit', item)"
            class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
            title="تعديل موعد الدوام"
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
            v-if="clinicAuthStore.can('clinic.schedules.delete')"
            @click="$emit('delete', item)"
            class="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
            title="حذف موعد الدوام"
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
  schedules: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  togglingId: { type: [Number, String], default: null },
})

defineEmits(['page-change', 'edit', 'delete', 'toggle-status'])

const clinicAuthStore = useClinicAuthStore()

const dayNamesMap = {
  0: 'الأحد',
  1: 'الإثنين',
  2: 'الثلاثاء',
  3: 'الأربعاء',
  4: 'الخميس',
  5: 'الجمعة',
  6: 'السبت',
}

const getDayLabel = (dayOfWeek) => dayNamesMap[Number(dayOfWeek)] || `يوم ${dayOfWeek}`

const formatTime = (timeStr) => {
  if (!timeStr) return '--:--'
  return String(timeStr).slice(0, 5)
}

const tableHeaders = computed(() => [
  { key: 'day_info', label: 'اليوم والفترة', class: 'min-w-[175px]' },
  { key: 'doctor_info', label: 'الطبيب والتخصص', class: 'min-w-[190px]' },
  { key: 'center', label: 'المركز الصحي', class: 'min-w-[160px]' },
  { key: 'time_range', label: 'التوقيت', class: 'w-[140px] text-center' },
  { key: 'max_bookings', label: 'الحد اليومي', class: 'w-[110px] text-center' },
  { key: 'status', label: 'الحالة', class: 'w-[135px] text-center' },
  { key: 'actions', label: 'إجراءات', class: 'text-left w-[105px]' },
])
</script>
