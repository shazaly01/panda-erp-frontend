<!-- src/modules/hr/views/custodies/components/CustodiesTable.vue -->
<template>
  <AppCard>
    <AppTable
      :headers="tableHeaders"
      :items="custodies"
      :is-loading="loading"
      :row-clickable="true"
      @row-click="$emit('view-details', $event)"
    >
      <!-- 1. كود العهدة والمعدة -->
      <template #cell-item_info="{ item }">
        <div class="flex flex-col items-start gap-1 py-0.5 text-right" dir="rtl">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-primary/10 text-primary border border-primary/20">
              {{ item.code || `#${item.id}` }}
            </span>
            <span class="font-bold text-xs sm:text-sm text-text-primary">
              {{ item.item_name }}
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
            <span v-if="item.category?.name" class="font-semibold text-text-secondary">
              {{ item.category.name }}
            </span>
            <span v-if="item.brand || item.model" class="text-text-muted">
              • {{ [item.brand, item.model].filter(Boolean).join(' ') }}
            </span>
            <span v-if="item.reference_number" class="font-mono text-sky-600 dark:text-sky-400">
              SN: {{ item.reference_number }}
            </span>
          </div>
        </div>
      </template>

      <!-- 2. المستلم الحالي / المصدر -->
      <template #cell-holder="{ item }">
        <div class="flex flex-col items-start gap-1 py-0.5 text-right" dir="rtl">
          <template v-if="item.employee">
            <span class="font-bold text-xs text-text-primary">
              {{ item.employee.full_name }}
            </span>
            <span class="text-[11px] text-text-muted">
              <span v-if="item.employee.department?.name">{{ item.employee.department.name }}</span>
              <span v-if="item.received_date" class="font-mono mr-1">
                • استلم في {{ item.received_date }}
              </span>
            </span>
          </template>
          <template v-else-if="item.status === 'returned_to_warehouse'">
            <span class="text-xs font-bold text-sky-600 dark:text-sky-400">
              أُرجعت إلى: {{ item.warehouse?.name || 'المخزن' }}
            </span>
            <span v-if="item.return_date" class="text-[11px] font-mono text-text-muted">
              بتاريخ {{ item.return_date }}
            </span>
          </template>
          <template v-else>
            <span class="text-xs text-text-muted italic">غير مسلّمة لموظف</span>
          </template>

          <div v-if="item.source_type === 'purchase_issue'" class="flex items-center gap-1 text-[10px]">
            <AppBadge variant="info" size="xs">
              إذن صرف {{ item.purchase_issue?.issue_number ? `#${item.purchase_issue.issue_number}` : '' }}
            </AppBadge>
            <span v-if="item.warehouse?.name" class="text-text-muted">{{ item.warehouse.name }}</span>
          </div>
        </div>
      </template>

      <!-- 3. القيمة والحالة الفيزيائية -->
      <template #cell-value_and_condition="{ item }">
        <div class="flex flex-col items-start gap-1 py-0.5 text-right" dir="rtl">
          <span class="font-mono font-black text-xs text-text-primary">
            {{ formatCurrency(item.estimated_value || 0) }}
          </span>
          <AppBadge :variant="getCustodyConditionVariant(item.condition)" size="xs">
            الحالة: {{ item.condition_label || item.condition }}
          </AppBadge>
        </div>
      </template>

      <!-- 4. الحالة التشغيلية -->
      <template #cell-status="{ item }">
        <div class="flex flex-col items-center justify-center gap-1" dir="rtl">
          <AppBadge :variant="getCustodyStatusVariant(item.status)" size="xs" pill dot>
            {{ getCustodyStatusLabel(item.status, item.status_label) }}
          </AppBadge>
          <div class="flex items-center gap-2 text-[10px] text-text-muted font-mono">
            <span v-if="item.logs_count !== undefined">{{ item.logs_count }} حركة</span>
            <span v-if="item.documents_count">{{ item.documents_count }} مرفق</span>
          </div>
        </div>
      </template>

      <!-- 5. الإجراءات السياقية السريعة -->
      <template #cell-actions="{ item }">
        <div class="flex flex-wrap items-center justify-end gap-1.5" @click.stop>
          <!-- متاحة: تسليم لموظف أو صيانة -->
          <template v-if="item.status === 'available' && canManage">
            <button
              type="button"
              @click="$emit('action', { type: 'assign', custody: item })"
              class="px-2 py-1 text-[11px] font-bold rounded-lg bg-primary text-white hover:bg-primary-dark transition-colors cursor-pointer"
              title="تسليم العهدة لموظف"
            >
              تسليم
            </button>
            <button
              type="button"
              @click="$emit('action', { type: 'maintenance_in', custody: item })"
              class="px-2 py-1 text-[11px] font-bold rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-500/30 transition-colors cursor-pointer"
              title="إرسال للصيانة"
            >
              صيانة
            </button>
          </template>

          <!-- بعهدة موظف: إرجاع أو نقل أو صيانة/تلف/فقدان -->
          <template v-else-if="item.status === 'assigned' && canManage">
            <button
              type="button"
              @click="$emit('action', { type: 'return', custody: item })"
              class="px-2 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              title="إرجاع العهدة (للإدارة أو للمخزن)"
            >
              إرجاع
            </button>
            <button
              type="button"
              @click="$emit('action', { type: 'transfer', custody: item })"
              class="px-2 py-1 text-[11px] font-bold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer"
              title="نقل العهدة مباشرة لموظف آخر"
            >
              نقل
            </button>
          </template>

          <!-- تحت الصيانة: استلام من الصيانة -->
          <template v-else-if="item.status === 'in_maintenance' && canManage">
            <button
              type="button"
              @click="$emit('action', { type: 'maintenance_out', custody: item })"
              class="px-2 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              title="استلام العهدة من الصيانة"
            >
              استلام من الصيانة
            </button>
          </template>

          <!-- تالفة: إرسال للصيانة أو تكهين -->
          <template v-else-if="item.status === 'damaged' && canManage">
            <button
              type="button"
              @click="$emit('action', { type: 'maintenance_in', custody: item })"
              class="px-2 py-1 text-[11px] font-bold rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-500/30 transition-colors cursor-pointer"
            >
              إصلاح
            </button>
            <button
              type="button"
              @click="$emit('action', { type: 'retire', custody: item })"
              class="px-2 py-1 text-[11px] font-bold rounded-lg bg-surface-ground text-text-secondary border border-surface-border hover:text-danger transition-colors cursor-pointer"
            >
              تكهين
            </button>
          </template>

          <!-- عرض التفاصيل والسجل التاريخي -->
          <button
            type="button"
            @click="$emit('view-details', item)"
            class="p-1.5 text-info hover:bg-info/10 rounded-lg transition-colors cursor-pointer"
            title="التفاصيل وسجل الحركات"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
              />
            </svg>
          </button>

          <!-- تعديل البيانات -->
          <button
            v-if="canUpdate"
            type="button"
            @click="$emit('edit', item)"
            class="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
            title="تعديل بيانات العهدة"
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

          <!-- حذف (لغير المسلّمة وغير المرجعة للمخزن) -->
          <button
            v-if="canDelete && item.status !== 'assigned' && item.status !== 'returned_to_warehouse'"
            type="button"
            @click="$emit('delete', item)"
            class="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
            title="حذف العهدة"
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
import { useAuthStore } from '@/stores/authStore'
import { formatCurrency } from '@/utils/formatters'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import {
  getCustodyStatusVariant,
  getCustodyStatusLabel,
  getCustodyConditionVariant,
} from '../custodyConstants'

defineProps({
  custodies: { type: Array, required: true },
  pagination: { type: Object, required: true },
  loading: { type: Boolean, default: false },
})

defineEmits(['page-change', 'edit', 'delete', 'view-details', 'action'])

const authStore = useAuthStore()

const canManage = computed(() => authStore.can('hr.custodies.manage'))
const canUpdate = computed(() => authStore.can('hr.custodies.update') || canManage.value)
const canDelete = computed(() => authStore.can('hr.custodies.delete') || canManage.value)

const tableHeaders = computed(() => [
  { key: 'item_info', label: 'العهدة / المعدة' },
  { key: 'holder', label: 'المستلم والمصدر' },
  { key: 'value_and_condition', label: 'القيمة والحالة' },
  { key: 'status', label: 'الحالة التشغيلية', class: 'text-center' },
  { key: 'actions', label: 'الإجراءات', class: 'text-left min-w-[200px]' },
])
</script>
