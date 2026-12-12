<!-- src/modules/sales/views/terminals/components/PosTerminalsTable.vue -->
<template>
  <AppCard class="overflow-hidden">
    <AppTable
      :headers="tableHeaders"
      :items="terminals"
      :is-loading="loading"
      :row-clickable="false"
    >
      <!-- عمود الاسم والكود والربط المالي المختصر -->
      <template #cell-terminal_info="{ item }">
        <div class="flex flex-col gap-1 py-1">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-bold text-sm text-text-primary">
              {{ item.name }}
            </span>
            <span
              v-if="item.code"
              class="text-xs font-mono font-bold text-primary bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded tracking-wider"
              dir="ltr"
            >
              {{ item.code }}
            </span>
          </div>

          <div class="flex items-center flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-text-muted">
            <span v-if="item.box?.name">
              الصندوق: <strong class="text-text-secondary">{{ item.box.name }}</strong>
            </span>
            <span v-if="item.bank_account">
              البنك:
              <strong class="text-text-secondary">
                {{ formatBankName(item.bank_account) }}
              </strong>
            </span>
            <span v-if="!item.box?.name && !item.bank_account">
              الربط المالي: افتراضي من المستخدم
            </span>
          </div>
        </div>
      </template>

      <!-- عمود المستودع ومركز التكلفة وقائمة الأسعار -->
      <template #cell-warehouse_cost_center="{ item }">
        <div class="flex flex-col gap-1 text-xs">
          <div class="flex items-center gap-1.5">
            <span class="text-text-muted">المستودع:</span>
            <span class="font-bold text-text-primary">
              {{ item.warehouse?.name || '---' }}
            </span>
          </div>

          <div class="flex items-center gap-1.5 text-[11px]">
            <span class="text-text-muted">مركز التكلفة:</span>
            <span class="font-medium text-text-secondary">
              <template v-if="item.cost_center">
                <span v-if="item.cost_center.code" class="font-mono text-text-muted ml-1">
                  [{{ item.cost_center.code }}]
                </span>
                {{ item.cost_center.name }}
              </template>
              <template v-else>غير محدد</template>
            </span>
          </div>

          <div v-if="item.price_list?.name" class="flex items-center gap-1.5 text-[11px]">
            <span class="text-text-muted">التسعير:</span>
            <span class="font-medium text-primary">
              {{ item.price_list.name }}
            </span>
          </div>
        </div>
      </template>

      <!-- عمود وضع الكاشير ونطاق العزل -->
      <template #cell-ui_mode="{ item }">
        <div class="flex flex-col gap-1.5 items-start">
          <AppBadge :variant="item.ui_mode === 'touch_menu' ? 'primary' : 'info'" size="sm" pill>
            {{ item.ui_mode === 'touch_menu' ? 'مطعم / منيو لمس' : 'سوبرماركت / باركود' }}
          </AppBadge>

          <div class="flex items-center gap-2 text-[11px] text-text-muted">
            <span>
              التصنيفات:
              <strong class="text-text-secondary">
                {{
                  item.allowed_category_ids?.length
                    ? `${item.allowed_category_ids.length} محدد`
                    : 'الكل'
                }}
              </strong>
            </span>
            <span class="text-surface-border">|</span>
            <span>
              الكاشير:
              <strong class="text-text-secondary">
                {{
                  item.allowed_user_ids?.length ? `${item.allowed_user_ids.length} مستخدم` : 'الكل'
                }}
              </strong>
            </span>
          </div>
        </div>
      </template>

      <!-- عمود حالة الورديات الحية (يدعم تعدد الكاشيرات بالتوازي) -->
      <template #cell-live_shift="{ item }">
        <div v-if="getOpenShiftsList(item).length > 0" class="flex flex-col gap-1">
          <div class="inline-flex items-center gap-1.5 w-fit">
            <span class="relative flex h-2.5 w-2.5 shrink-0">
              <span
                class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"
              ></span>
              <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {{
                getOpenShiftsList(item).length === 1
                  ? 'وردية مفتوحة الآن'
                  : `${getOpenShiftsList(item).length} ورديات مفتوحة الآن`
              }}
            </span>
          </div>

          <div class="text-xs text-text-secondary font-medium">
            الكاشير:
            <span class="font-bold text-text-primary">
              {{ getOpenCashiersSummary(item) }}
            </span>
          </div>

          <div
            v-if="getOpenShiftsList(item).length === 1"
            class="flex items-center gap-2 text-[11px] text-text-muted font-mono"
          >
            <span v-if="getOpenShiftsList(item)[0].shift_number">
              {{ getOpenShiftsList(item)[0].shift_number }}
            </span>
            <span v-if="getOpenShiftsList(item)[0].opened_at">
              {{ formatOpenedAt(getOpenShiftsList(item)[0].opened_at) }}
            </span>
          </div>
        </div>

        <div v-else class="flex flex-col gap-1">
          <AppBadge variant="neutral" size="sm" dot pill> متاحة (لا توجد ورديات مفتوحة) </AppBadge>
          <span v-if="Number(item.shifts_count || 0) > 0" class="text-[11px] text-text-muted">
            إجمالي الورديات المسجلة: {{ item.shifts_count }}
          </span>
        </div>
      </template>

      <!-- عمود حالة التفعيل -->
      <template #cell-is_active="{ item }">
        <AppBadge :variant="item.is_active ? 'success' : 'danger'" size="md" dot pill>
          {{ item.is_active ? 'نشطة' : 'معطّلة' }}
        </AppBadge>
      </template>

      <!-- عمود الإجراءات -->
      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end gap-1.5">
          <button
            v-if="
              (item.ui_mode === 'touch_menu' || item.effective_settings?.enable_tables) &&
              authStore.can('sales.terminals.update')
            "
            type="button"
            class="px-2 py-1 rounded-lg border border-primary/35 bg-primary/10 text-primary hover:bg-primary hover:text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            title="إدارة وتوليد طاولات نقطة البيع"
            @click.stop="$emit('manage-tables', item)"
          >
            <span>الطاولات</span>
            <span
              v-if="item.tables_count !== undefined && item.tables_count !== null"
              class="font-mono text-[10px]"
            >
              ({{ item.tables_count }})
            </span>
          </button>

          <button
            v-if="authStore.can('sales.terminals.update')"
            type="button"
            class="p-1.5 text-emerald-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg transition-colors cursor-pointer"
            title="تعديل إعدادات نقطة البيع"
            @click.stop="$emit('edit', item)"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>

          <button
            v-if="authStore.can('sales.terminals.delete')"
            type="button"
            class="p-1.5 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            :disabled="item.is_occupied"
            :title="
              item.is_occupied
                ? 'لا يمكن حذف نقطة بيع عليها ورديات مفتوحة حالياً'
                : Number(item.shifts_count || 0) > 0
                  ? 'مرتبطة بورديات مسجلة (يفضل تعطيلها بدلاً من الحذف)'
                  : 'حذف نقطة البيع'
            "
            @click.stop="$emit('delete', item)"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppPagination from '@/components/ui/AppPagination.vue'

defineProps({
  terminals: { type: Array, required: true },
  pagination: { type: Object, default: null },
  loading: { type: Boolean, default: false },
})

defineEmits(['page-change', 'edit', 'delete', 'manage-tables'])

const authStore = useAuthStore()

const tableHeaders = computed(() => [
  { key: 'terminal_info', label: 'نقطة البيع والكود', class: 'min-w-[220px]' },
  { key: 'warehouse_cost_center', label: 'المستودع ومركز التكلفة', class: 'min-w-[210px]' },
  { key: 'ui_mode', label: 'وضع الكاشير والعزل', class: 'min-w-[180px]' },
  { key: 'live_shift', label: 'حالة الوردية الحية', class: 'min-w-[210px]' },
  { key: 'is_active', label: 'الحالة', class: 'min-w-[100px]' },
  { key: 'actions', label: 'إجراءات', class: 'text-left min-w-[95px]' },
])

const getOpenShiftsList = (item) => {
  if (Array.isArray(item?.open_shifts) && item.open_shifts.length > 0) {
    return item.open_shifts
  }
  if (item?.open_shift) {
    return [item.open_shift]
  }
  return []
}

const getOpenCashiersSummary = (item) => {
  const names = getOpenShiftsList(item)
    .map((s) => s.user_name)
    .filter(Boolean)
  return names.length > 0 ? names.join('، ') : 'مستخدم غير محدد'
}

const formatBankName = (bankAccount) => {
  if (!bankAccount) return ''
  if (bankAccount.bank_name && bankAccount.account_name) {
    return `${bankAccount.bank_name} - ${bankAccount.account_name}`
  }
  return bankAccount.account_name || bankAccount.bank_name || bankAccount.account_number || ''
}

const formatOpenedAt = (isoString) => {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>
