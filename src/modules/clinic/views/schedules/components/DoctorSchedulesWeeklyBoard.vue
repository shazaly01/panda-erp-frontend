<!-- src/modules/clinic/views/schedules/components/DoctorSchedulesWeeklyBoard.vue -->
<template>
  <div class="space-y-4" dir="rtl">
    <!-- حالة التحميل -->
    <div
      v-if="loading"
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4"
    >
      <div
        v-for="n in 7"
        :key="n"
        class="h-56 rounded-2xl bg-surface-section border border-surface-border dashboard-shimmer"
      ></div>
    </div>

    <!-- الشبكة الأسبوعية -->
    <div
      v-else
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 items-start"
    >
      <div
        v-for="day in visibleDays"
        :key="day.value"
        class="rounded-2xl bg-surface-section border border-surface-border border-t-4 shadow-sm overflow-hidden transition-all"
        :class="
          getDaySchedules(day.value).length > 0 ? 'border-t-primary' : 'border-t-surface-border'
        "
      >
        <!-- ترويسة اليوم -->
        <div
          class="px-4 py-3 bg-surface-header/70 border-b border-surface-border flex items-center justify-between gap-2"
        >
          <div class="flex items-center gap-2">
            <h3 class="text-sm font-extrabold text-text-primary">
              {{ day.label }}
            </h3>
            <AppBadge
              :variant="getDaySchedules(day.value).length > 0 ? 'primary' : 'secondary'"
              size="xs"
              pill
            >
              {{ getDaySchedules(day.value).length }}
            </AppBadge>
          </div>

          <button
            v-if="clinicAuthStore.can('clinic.schedules.create')"
            type="button"
            @click="$emit('add-for-day', day.value)"
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-primary text-white hover:bg-primary-dark transition-colors cursor-pointer"
            :title="`إضافة موعد دوام ليوم ${day.label}`"
          >
            <span>+ إضافة</span>
          </button>
        </div>

        <!-- محتوى اليوم -->
        <div class="p-3 space-y-2.5 min-h-[140px]">
          <div
            v-if="getDaySchedules(day.value).length === 0"
            class="h-28 rounded-xl border border-dashed border-surface-border/80 flex flex-col items-center justify-center text-center p-3"
          >
            <span class="text-xs font-semibold text-text-muted">لا توجد فترات دوام</span>
            <span class="text-[10px] text-text-muted/80 mt-0.5">
              اضغط (+ إضافة) لتحديد دوام في هذا اليوم
            </span>
          </div>

          <div
            v-for="item in getDaySchedules(day.value)"
            :key="item.id"
            class="p-3 rounded-xl border transition-all space-y-2"
            :class="
              item.is_active
                ? 'bg-surface-card/75 border-surface-border hover:border-primary/50'
                : 'bg-surface-ground/60 border-surface-border/70 opacity-75'
            "
          >
            <!-- الوقت ومسمى الفترة -->
            <div class="flex items-center justify-between gap-2">
              <span
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/25 text-xs font-mono font-extrabold"
                dir="ltr"
              >
                {{ formatTime(item.start_time) }} - {{ formatTime(item.end_time) }}
              </span>

              <span
                v-if="item.shift_label"
                class="text-[11px] font-bold text-text-secondary truncate"
              >
                {{ item.shift_label }}
              </span>
            </div>

            <!-- الطبيب والتخصص -->
            <div class="flex items-center gap-2">
              <DoctorAvatar :doctor="item.doctor" class="w-9 h-9" />
              <div class="space-y-0.5 min-w-0 flex-1">
                <div class="text-xs font-extrabold text-text-primary truncate">
                  {{ item.doctor?.full_name || `طبيب #${item.doctor_id}` }}
                </div>
                <div class="flex items-center flex-wrap gap-1.5 text-[11px] text-text-muted">
                  <span v-if="item.doctor?.specialty?.name" class="font-semibold text-info">
                    {{ item.doctor.specialty.name }}
                  </span>
                  <span v-if="item.doctor?.specialty?.name && item.medical_center?.name">•</span>
                  <span v-if="item.medical_center?.name" class="truncate">
                    {{ item.medical_center.name }}
                  </span>
                </div>
              </div>
            </div>

            <!-- الشريط السفلي: السعة + التفعيل + التعديل والحذف -->
            <div
              class="pt-2 border-t border-surface-border/60 flex items-center justify-between gap-2"
            >
              <div class="flex items-center gap-1.5">
                <AppBadge :variant="item.max_bookings ? 'warning' : 'secondary'" size="xs">
                  {{ item.max_bookings ? `الحد: ${item.max_bookings}` : 'مفتوح' }}
                </AppBadge>
              </div>

              <div class="flex items-center gap-1" @click.stop>
                <button
                  v-if="clinicAuthStore.can('clinic.schedules.update')"
                  type="button"
                  :disabled="togglingId === item.id"
                  @click="$emit('toggle-status', item)"
                  class="px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer disabled:opacity-50"
                  :class="
                    item.is_active
                      ? 'bg-success/10 text-success border-success/30 hover:bg-success/20'
                      : 'bg-danger/10 text-danger border-danger/30 hover:bg-danger/20'
                  "
                  :title="item.is_active ? 'نشط - اضغط للإيقاف' : 'موقوف - اضغط للتفعيل'"
                >
                  {{ item.is_active ? 'نشط' : 'موقوف' }}
                </button>

                <button
                  v-if="clinicAuthStore.can('clinic.schedules.update')"
                  type="button"
                  @click="$emit('edit', item)"
                  class="p-1 text-primary hover:bg-primary/10 rounded-md transition-colors cursor-pointer"
                  title="تعديل موعد الدوام"
                >
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                  type="button"
                  @click="$emit('delete', item)"
                  class="p-1 text-danger hover:bg-danger/10 rounded-md transition-colors cursor-pointer"
                  title="حذف موعد الدوام"
                >
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import DoctorAvatar from '@/modules/clinic/components/DoctorAvatar.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  schedulesByDay: { type: Object, default: () => ({}) },
  selectedDayFilter: { type: String, default: '' },
  loading: { type: Boolean, default: false },
  togglingId: { type: [Number, String], default: null },
})

defineEmits(['add-for-day', 'edit', 'delete', 'toggle-status'])

const clinicAuthStore = useClinicAuthStore()

const weekDays = [
  { value: 6, label: 'السبت' },
  { value: 0, label: 'الأحد' },
  { value: 1, label: 'الإثنين' },
  { value: 2, label: 'الثلاثاء' },
  { value: 3, label: 'الأربعاء' },
  { value: 4, label: 'الخميس' },
  { value: 5, label: 'الجمعة' },
]

const visibleDays = computed(() => {
  if (props.selectedDayFilter !== '' && props.selectedDayFilter !== null) {
    const targetDay = Number(props.selectedDayFilter)
    return weekDays.filter((d) => d.value === targetDay)
  }
  return weekDays
})

const getDaySchedules = (dayValue) => {
  const list = props.schedulesByDay?.[dayValue]
  return Array.isArray(list) ? list : []
}

const formatTime = (timeStr) => {
  if (!timeStr) return '--:--'
  return String(timeStr).slice(0, 5)
}
</script>
