<!-- src/modules/clinic/views/specialties/components/SpecialtiesTable.vue -->
<template>
  <AppCard>
    <AppTable :headers="tableHeaders" :items="specialties" :is-loading="loading">
      <!-- 1. ترتيب الظهور -->
      <template #cell-sort_order="{ item }">
        <div class="flex justify-center items-center">
          <span
            class="inline-flex items-center justify-center min-w-[2rem] px-2 py-0.5 rounded-md bg-surface-ground border border-surface-border text-xs font-mono font-bold text-text-secondary"
          >
            {{ item.sort_order ?? 0 }}
          </span>
        </div>
      </template>

      <!-- 2. كود التخصص -->
      <template #cell-code="{ item }">
        <div class="flex items-center justify-start">
          <AppBadge variant="primary" size="sm" class="font-mono tracking-wider">
            {{ item.code }}
          </AppBadge>
        </div>
      </template>

      <!-- 3. اسم التخصص العربي والإنجليزي والأيقونة -->
      <template #cell-specialty_info="{ item }">
        <div class="flex flex-col gap-0.5 py-1 text-right" dir="rtl">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-bold text-xs sm:text-sm text-text-primary">
              {{ item.name }}
            </span>
            <span
              v-if="item.english_name"
              class="text-[11px] font-semibold text-text-muted font-sans"
              dir="ltr"
            >
              ({{ item.english_name }})
            </span>
            <span
              v-if="item.icon"
              class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-info/10 text-info border border-info/25"
              dir="ltr"
              title="رمز الأيقونة"
            >
              {{ item.icon }}
            </span>
          </div>
          <p v-if="item.description" class="text-[11px] text-text-muted line-clamp-1">
            {{ item.description }}
          </p>
        </div>
      </template>

      <!-- 4. عدد الأطباء المرتبطين -->
      <template #cell-doctors_count="{ item }">
        <div class="flex justify-center items-center">
          <AppBadge :variant="(item.doctors_count ?? 0) > 0 ? 'info' : 'secondary'" size="xs" pill>
            {{ item.doctors_count ?? 0 }} طبيب
          </AppBadge>
        </div>
      </template>

      <!-- 5. حالة التخصص (مع تبديل سريع للتفعيل/التعطيل) -->
      <template #cell-status="{ item }">
        <div class="flex justify-center items-center gap-2" dir="rtl" @click.stop>
          <button
            v-if="clinicAuthStore.can('clinic.specialties.update')"
            type="button"
            :disabled="togglingId === item.id"
            @click="$emit('toggle-status', item)"
            class="relative inline-flex items-center cursor-pointer select-none disabled:opacity-50"
            :title="item.is_active ? 'اضغط لتعطيل التخصص' : 'اضغط لتفعيل التخصص'"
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
            v-if="clinicAuthStore.can('clinic.specialties.update')"
            type="button"
            class="h-8 px-2.5 text-xs font-bold text-primary border border-primary/40 hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
            title="أسئلة الكرت وقوائم الشكوى والتشخيص"
            @click="$emit('edit-card', item)"
          >
            الكرت
          </button>

          <button
            v-if="clinicAuthStore.can('clinic.specialties.update')"
            @click="$emit('edit', item)"
            class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
            title="تعديل التخصص الطبي"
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
            v-if="clinicAuthStore.can('clinic.specialties.delete')"
            @click="$emit('delete', item)"
            class="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
            title="حذف التخصص الطبي"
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
  specialties: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  togglingId: { type: [Number, String], default: null },
})

defineEmits(['page-change', 'edit', 'edit-card', 'delete', 'toggle-status'])

const clinicAuthStore = useClinicAuthStore()

const tableHeaders = computed(() => [
  { key: 'sort_order', label: 'الترتيب', class: 'w-[85px] text-center' },
  { key: 'code', label: 'الكود', class: 'w-[120px]' },
  { key: 'specialty_info', label: 'التخصص الطبي', class: 'min-w-[230px]' },
  { key: 'doctors_count', label: 'الأطباء', class: 'w-[110px] text-center' },
  { key: 'status', label: 'الحالة', class: 'w-[140px] text-center' },
  { key: 'actions', label: 'إجراءات', class: 'text-left w-[170px]' },
])
</script>
