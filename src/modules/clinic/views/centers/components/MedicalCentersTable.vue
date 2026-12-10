<!-- src/modules/clinic/views/centers/components/MedicalCentersTable.vue -->
<template>
  <AppCard>
    <AppTable :headers="tableHeaders" :items="centers" :is-loading="loading">
      <!-- 1. كود المركز -->
      <template #cell-code="{ item }">
        <div class="flex items-center justify-start">
          <AppBadge variant="primary" size="sm" class="font-mono tracking-wider">
            {{ item.code }}
          </AppBadge>
        </div>
      </template>

      <!-- 2. اسم المركز ونوع المنشأة -->
      <template #cell-center_info="{ item }">
        <div class="flex flex-col gap-1 py-1 text-right" dir="rtl">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-bold text-xs sm:text-sm text-text-primary">
              {{ item.name }}
            </span>
            <AppBadge v-if="item.type" :variant="getTypeVariant(item.type)" size="xs">
              {{ getTypeLabel(item.type) }}
            </AppBadge>
          </div>
          <span
            v-if="item.english_name"
            class="text-[11px] font-semibold text-text-muted font-sans"
            dir="ltr"
          >
            {{ item.english_name }}
          </span>
        </div>
      </template>

      <!-- 3. المدينة والهاتف -->
      <template #cell-contact_location="{ item }">
        <div class="flex flex-col gap-0.5 text-right text-xs" dir="rtl">
          <span v-if="item.city || item.address" class="font-semibold text-text-secondary">
            {{ [item.city, item.address].filter(Boolean).join(' - ') }}
          </span>
          <span v-else class="text-text-muted">—</span>

          <span v-if="item.phone" class="text-[11px] font-mono font-bold text-text-muted" dir="ltr">
            {{ item.phone }}
          </span>
        </div>
      </template>

      <!-- 4. حالة المركز -->
      <template #cell-status="{ item }">
        <div class="flex justify-center items-center gap-2" dir="rtl" @click.stop>
          <button
            v-if="clinicAuthStore.can('clinic.centers.update')"
            type="button"
            :disabled="togglingId === item.id"
            @click="$emit('toggle-status', item)"
            class="relative inline-flex items-center cursor-pointer select-none disabled:opacity-50"
            :title="item.is_active ? 'اضغط لتعطيل المركز' : 'اضغط لتفعيل المركز'"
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

      <!-- 5. الإجراءات (إدارة الطاقم + تعديل + حذف) -->
      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end gap-1.5" @click.stop>
          <button
            v-if="clinicAuthStore.can('clinic.centers.update')"
            @click="$emit('manage-staff', item)"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-info bg-info/10 hover:bg-info/20 border border-info/30 rounded-lg transition-colors cursor-pointer"
            title="إدارة طاقم المركز الصحي (موظفو الاستقبال والإدارة)"
            type="button"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span>الطاقم</span>
          </button>

          <button
            v-if="clinicAuthStore.can('clinic.centers.update')"
            @click="$emit('edit', item)"
            class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
            title="تعديل بيانات المركز"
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
            v-if="clinicAuthStore.can('clinic.centers.delete')"
            @click="$emit('delete', item)"
            class="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
            title="حذف المركز الصحي"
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
  centers: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  togglingId: { type: [Number, String], default: null },
})

defineEmits(['page-change', 'edit', 'delete', 'toggle-status', 'manage-staff'])

const clinicAuthStore = useClinicAuthStore()

const typeLabels = {
  clinic: 'عيادة خاصة',
  medical_center: 'مركز طبي',
  polyclinic: 'مجمع عيادات',
  hospital: 'مستشفى',
}

const typeVariants = {
  clinic: 'secondary',
  medical_center: 'info',
  polyclinic: 'primary',
  hospital: 'warning',
}

const getTypeLabel = (type) => typeLabels[type] || type

const getTypeVariant = (type) => typeVariants[type] || 'secondary'

const tableHeaders = computed(() => [
  { key: 'code', label: 'الكود', class: 'w-[115px]' },
  { key: 'center_info', label: 'المركز الصحي والنوع', class: 'min-w-[230px]' },
  { key: 'contact_location', label: 'الموقع والتواصل', class: 'min-w-[200px]' },
  { key: 'status', label: 'الحالة', class: 'w-[140px] text-center' },
  { key: 'actions', label: 'إجراءات', class: 'text-left w-[170px]' },
])
</script>
