<!-- src/modules/hr/views/custodies/components/CustodyDetailsModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="custody ? `تفاصيل العهدة: ${custody.item_name}` : 'تفاصيل العهدة'"
    size="4xl"
    border-color="border-primary"
    :loading="loading"
  >
    <div v-if="loading && !custody" class="py-12 text-center text-sm text-text-muted">
      جاري تحميل بيانات العهدة وسجل حركاتها...
    </div>

    <div v-else-if="custody" class="space-y-5 text-right font-sans" dir="rtl">
      <!-- بطاقة الملخص العلوي -->
      <div class="p-4 rounded-xl bg-surface-card border border-surface-border flex flex-wrap justify-between items-start gap-4">
        <div class="space-y-1.5">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 text-xs font-mono font-black rounded bg-primary/10 text-primary border border-primary/25">
              {{ custody.code }}
            </span>
            <h4 class="text-base font-black text-text-primary">{{ custody.item_name }}</h4>
            <AppBadge :variant="getCustodyStatusVariant(custody.status)" size="sm" pill dot>
              {{ getCustodyStatusLabel(custody.status, custody.status_label) }}
            </AppBadge>
          </div>

          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
            <span v-if="custody.category?.name">التصنيف: <strong class="text-text-secondary">{{ custody.category.name }}</strong></span>
            <span v-if="custody.brand || custody.model">الماركة/الموديل: <strong class="text-text-secondary">{{ [custody.brand, custody.model].filter(Boolean).join(' ') }}</strong></span>
            <span v-if="custody.reference_number" class="font-mono">SN: <strong class="text-text-secondary">{{ custody.reference_number }}</strong></span>
          </div>
        </div>

        <div class="text-left space-y-1">
          <div class="text-sm font-mono font-black text-primary">
            {{ formatCurrency((custody.estimated_value || 0) * custody.quantity) }}
          </div>
          <span v-if="custody.quantity > 1" class="block text-[11px] font-mono text-text-muted">
            القطعة: {{ formatCurrency(custody.estimated_value || 0) }}
          </span>
        </div>
      </div>

      <!-- شبكة معلومات الحيازة والمخزون -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div class="p-3 rounded-xl bg-surface-ground/50 border border-surface-border">
          <span class="text-[11px] font-bold text-text-muted block mb-1">الكمية</span>
          <span class="font-black text-text-primary">
            {{ custody.quantity }}
            <span class="font-bold text-text-secondary">
              (في المخزن {{ custody.quantities.available }}، مسلّم {{ custody.quantities.assigned }})
            </span>
          </span>
          <div v-if="canEditQuantity" class="flex gap-3 mt-1">
            <button
              type="button"
              class="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              @click="openQuantityModal('add')"
            >
              زيادة الكمية
            </button>
            <button
              type="button"
              class="text-[11px] font-bold text-text-muted hover:text-primary hover:underline cursor-pointer"
              @click="openQuantityModal('correct')"
            >
              تصحيح الكمية
            </button>
          </div>
        </div>

        <div class="p-3 rounded-xl bg-surface-ground/50 border border-surface-border">
          <span class="text-[11px] font-bold text-text-muted block mb-1">مصدر العهدة والربط المخزني</span>
          <span class="font-bold text-text-primary">
            {{ custody.source_type_label || (custody.source_type === 'purchase_issue' ? 'إذن صرف مخزني' : 'إدخال مباشر') }}
          </span>
          <span v-if="custody.purchase_issue?.issue_number" class="block text-[11px] font-mono text-sky-600 dark:text-sky-400 mt-0.5">
            إذن #{{ custody.purchase_issue.issue_number }} • {{ custody.warehouse?.name || '' }}
          </span>
        </div>

        <div class="p-3 rounded-xl bg-surface-ground/50 border border-surface-border flex items-center justify-between gap-2">
          <div>
            <span class="text-[11px] font-bold text-text-muted block mb-1">المرفقات والمحاضر</span>
            <span class="font-bold text-text-primary">{{ custody.documents?.length || 0 }} ملف مرفق</span>
          </div>
          <AppButton variant="outline" size="sm" @click="isDocumentsOpen = true">
            الأرشيف والمرفقات
          </AppButton>
        </div>
      </div>

      <!-- أين الكمية الآن، ولكل جزء حركاته -->
      <div class="space-y-2.5">
        <h5 class="text-xs font-black text-text-primary border-b border-surface-border pb-2">
          أين هي الآن؟
        </h5>

        <div
          v-for="holding in custody.holdings"
          :key="holding.id"
          class="p-3 rounded-xl bg-surface-card border border-surface-border flex flex-wrap justify-between items-center gap-3 text-xs"
        >
          <div class="flex items-center gap-3">
            <span class="text-lg font-black font-mono text-text-primary min-w-[2rem] text-center">
              {{ holding.quantity }}
            </span>
            <div class="space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span v-if="holding.employee" class="font-black text-text-primary">
                  {{ holding.employee.full_name }}
                </span>
                <AppBadge :variant="getCustodyStatusVariant(holding.status)" size="xs">
                  {{ getCustodyStatusLabel(holding.status, holding.status_label) }}
                </AppBadge>
              </div>
              <p class="text-[11px] text-text-muted">
                الحالة: {{ holding.condition_label }}
                <span v-if="holding.received_date" class="font-mono">
                  • استلم في {{ holding.received_date }}
                </span>
                <span v-else-if="holding.return_date" class="font-mono">
                  • رجعت في {{ holding.return_date }}
                </span>
                <span v-if="holding.warehouse">• {{ holding.warehouse.name }}</span>
              </p>
            </div>
          </div>

          <div v-if="canManage" class="flex flex-wrap items-center gap-1.5">
            <AppButton
              v-for="action in actionsFor(holding)"
              :key="action.type"
              :variant="action.variant"
              size="sm"
              @click="$emit('action', { type: action.type, custody, holding })"
            >
              {{ action.label }}
            </AppButton>
          </div>
        </div>
      </div>

      <!-- الخط الزمني لسجل الحركات -->
      <div class="space-y-2.5">
        <h5 class="text-xs font-black text-text-primary border-b border-surface-border pb-2">
          السجل التاريخي لحركات العهدة ({{ custody.logs?.length || 0 }})
        </h5>

        <div v-if="!custody.logs?.length" class="py-6 text-center text-xs text-text-muted">
          لا توجد حركات مسجلة بعد.
        </div>

        <div v-else class="space-y-2 max-h-64 overflow-y-auto pr-1">
          <div
            v-for="log in custody.logs"
            :key="log.id"
            class="p-3 rounded-xl bg-surface-card border border-surface-border flex flex-wrap justify-between items-start gap-2 text-xs"
          >
            <div class="space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <AppBadge :variant="getCustodyLogVariant(log.action)" size="xs">
                  {{ log.action_label || log.action }}
                </AppBadge>
                <span class="font-black text-text-primary">الكمية: {{ log.quantity }}</span>
                <span class="font-mono text-[11px] text-text-muted">{{ log.action_date }}</span>
                <span v-if="log.condition_label" class="text-[11px] text-text-secondary">
                  • الحالة: {{ log.condition_label }}
                </span>
              </div>

              <div class="text-text-secondary">
                <span v-if="log.from_employee">من: <strong>{{ log.from_employee.full_name }}</strong></span>
                <span v-if="log.from_employee && log.to_employee" class="mx-1.5">←</span>
                <span v-if="log.to_employee">إلى: <strong>{{ log.to_employee.full_name }}</strong></span>
                <span v-if="log.warehouse && log.action === 'returned_to_warehouse'" class="mr-1 text-sky-600 dark:text-sky-400">
                  (المخزن: {{ log.warehouse.name }})
                </span>
              </div>

              <p v-if="log.notes" class="text-[11px] text-text-muted">{{ log.notes }}</p>
            </div>

            <span v-if="log.performer" class="text-[10px] text-text-muted">
              بواسطة: {{ log.performer.name }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close">
        إغلاق
      </AppButton>
    </template>

    <!-- نافذة إدارة مرفقات ومحاضر العهدة -->
    <DocumentsManagerModal
      v-if="isDocumentsOpen && custody"
      v-model="isDocumentsOpen"
      :owner="{ id: custody.id, name: `${custody.code} - ${custody.item_name}` }"
      target-type="custody"
    />

    <CustodyQuantityModal
      v-if="isQuantityModalOpen && custody"
      v-model="isQuantityModalOpen"
      :custody="custody"
      :mode="quantityMode"
      @saved="$emit('updated')"
    />
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/authStore'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import { formatCurrency } from '@/utils/formatters'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import DocumentsManagerModal from '@/modules/core/views/documents/DocumentsManagerModal.vue'
import CustodyQuantityModal from './CustodyQuantityModal.vue'
import {
  CUSTODY_ACTION_SOURCES,
  getCustodyStatusVariant,
  getCustodyStatusLabel,
  getCustodyLogVariant,
} from '../custodyConstants'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  custodyId: { type: [Number, String, null], default: null },
})

const emit = defineEmits(['update:modelValue', 'action', 'updated'])

const authStore = useAuthStore()
const custodyStore = useCustodyStore()
const { singleCustody: custody, loading } = storeToRefs(custodyStore)

const isDocumentsOpen = ref(false)
const canManage = computed(() => authStore.can('hr.custodies.manage'))
const canUpdate = computed(() => authStore.can('hr.custodies.update') || canManage.value)

// كمية القطعة ذات الرقم التسلسلي ثابتة، وكمية ما جاء بإذن صرف تتبع الإذن
const canEditQuantity = computed(
  () =>
    canUpdate.value && custody.value.source_type === 'manual' && !custody.value.is_single_piece,
)
const isQuantityModalOpen = ref(false)
const quantityMode = ref('add')
const openQuantityModal = (mode) => {
  quantityMode.value = mode
  isQuantityModalOpen.value = true
}

const actionsFor = (holding) => {
  const actions = [
    { type: 'assign', label: 'تسليم لموظف', variant: 'primary' },
    { type: 'receive', label: 'استلام', variant: 'success' },
    { type: 'transfer', label: 'نقل لموظف آخر', variant: 'secondary' },
    { type: 'maintenance_out', label: 'استلام من الصيانة', variant: 'success' },
    { type: 'maintenance_in', label: 'صيانة', variant: 'warning' },
    { type: 'mark_damaged', label: 'تلف', variant: 'outline' },
    { type: 'mark_lost', label: 'فقدان', variant: 'outline' },
    { type: 'retire', label: 'استبعاد', variant: 'outline' },
  ]
  if (custody.value.can_return_to_warehouse) {
    actions.push({ type: 'return_to_stock', label: 'لمخزن البضاعة', variant: 'outline' })
  }
  return actions.filter((action) => CUSTODY_ACTION_SOURCES[action.type].includes(holding.status))
}

watch(
  () => [props.modelValue, props.custodyId],
  async ([isOpen, id]) => {
    if (isOpen && id) {
      await custodyStore.fetchCustodyById(id)
    }
  },
  { immediate: true },
)

const close = () => {
  emit('update:modelValue', false)
}
</script>
