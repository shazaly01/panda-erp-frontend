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
            {{ formatCurrency(custody.estimated_value || 0) }}
          </div>
          <AppBadge :variant="getCustodyConditionVariant(custody.condition)" size="xs">
            الحالة: {{ custody.condition_label || custody.condition }}
          </AppBadge>
        </div>
      </div>

      <!-- شبكة معلومات الحيازة والمخزون -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div class="p-3 rounded-xl bg-surface-ground/50 border border-surface-border">
          <span class="text-[11px] font-bold text-text-muted block mb-1">الموظف المستلم حالياً</span>
          <span class="font-black text-text-primary">
            {{ custody.employee?.full_name || 'غير مسلّمة حالياً' }}
          </span>
          <span v-if="custody.received_date" class="block text-[11px] font-mono text-text-muted mt-0.5">
            تاريخ الاستلام: {{ custody.received_date }}
          </span>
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

      <!-- أزرار الحركات السريعة -->
      <div v-if="canManage" class="flex flex-wrap items-center gap-2 pt-1">
        <AppButton
          v-if="custody.status === 'available'"
          size="sm"
          @click="$emit('action', { type: 'assign', custody })"
        >
          تسليم لموظف
        </AppButton>
        <AppButton
          v-if="custody.status === 'assigned'"
          variant="success"
          size="sm"
          @click="$emit('action', { type: 'return', custody })"
        >
          استلام / إرجاع
        </AppButton>
        <AppButton
          v-if="custody.status === 'assigned'"
          variant="secondary"
          size="sm"
          @click="$emit('action', { type: 'transfer', custody })"
        >
          نقل لموظف آخر
        </AppButton>
        <AppButton
          v-if="['available', 'assigned', 'damaged'].includes(custody.status)"
          variant="warning"
          size="sm"
          @click="$emit('action', { type: 'maintenance_in', custody })"
        >
          إرسال للصيانة
        </AppButton>
        <AppButton
          v-if="custody.status === 'in_maintenance'"
          variant="success"
          size="sm"
          @click="$emit('action', { type: 'maintenance_out', custody })"
        >
          استلام من الصيانة
        </AppButton>
        <AppButton
          v-if="['available', 'assigned', 'in_maintenance'].includes(custody.status)"
          variant="danger"
          size="sm"
          @click="$emit('action', { type: 'mark_damaged', custody })"
        >
          تسجيل تلف
        </AppButton>
        <AppButton
          v-if="['available', 'assigned', 'in_maintenance'].includes(custody.status)"
          variant="danger"
          size="sm"
          @click="$emit('action', { type: 'mark_lost', custody })"
        >
          تسجيل فقدان
        </AppButton>
        <AppButton
          v-if="['available', 'damaged', 'in_maintenance'].includes(custody.status)"
          variant="outline"
          size="sm"
          @click="$emit('action', { type: 'retire', custody })"
        >
          تكهين
        </AppButton>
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
import {
  getCustodyStatusVariant,
  getCustodyStatusLabel,
  getCustodyConditionVariant,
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
