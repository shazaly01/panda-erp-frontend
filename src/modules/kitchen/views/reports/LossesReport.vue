<!-- src/modules/kitchen/views/reports/LossesReport.vue -->
<template>
  <div class="space-y-4">
    <div v-if="report" class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <FigureCard label="التالف" :value="formatCurrency(report.data.totals.waste)" />
      <FigureCard label="الضيافة" :value="formatCurrency(report.data.totals.hospitality)" />
      <FigureCard label="عاد للمخزن" :value="formatCurrency(report.data.totals.return)" />
    </div>
    <AppCard>
      <AppTable
        :headers="HEADERS"
        :items="report?.data.rows || []"
        :is-loading="loading"
        :row-clickable="false"
      >
        <template #cell-happened_at="{ item }">
          <span class="text-text-secondary">{{ dateTimeText(item.happened_at) }}</span>
        </template>
        <template #cell-type="{ item }">
          <AppBadge :variant="VARIANTS[item.type.value]">{{ item.type.label }}</AppBadge>
        </template>
        <template #cell-product_name="{ item }">
          <span class="block font-bold text-text-primary">{{ item.product_name }}</span>
          <span v-if="item.notes" class="whitespace-normal text-xs text-text-muted">
            {{ item.notes }}
          </span>
        </template>
        <template #cell-quantity="{ item }">
          {{ quantityText(item.quantity, item.unit_name) }}
        </template>
        <template #cell-value="{ item }">{{ formatCurrency(item.value) }}</template>
        <template #cell-section_name="{ item }">
          <span class="block text-text-secondary">{{ item.section_name }}</span>
          <span class="text-xs text-text-muted">{{ item.cook_name || 'بلا طباخ مستلم' }}</span>
        </template>
        <template #cell-actions="{ item }">
          <button
            v-if="item.can_delete && authStore.can('kitchen.movements.delete')"
            type="button"
            class="text-xs font-bold text-danger hover:underline"
            @click="askToDelete(item)"
          >
            حذف
          </button>
        </template>
      </AppTable>
    </AppCard>
    <AppConfirmDialog
      v-model="isDeleting"
      title="حذف الحركة"
      :message="`تعود كمية «${selected?.product_name}» إلى عهدة القسم.`"
      @confirmed="remove"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import FigureCard from '@/components/ui/FigureCard.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { useKitchenReport } from '@/modules/kitchen/composables/useKitchenReport'
import { dateTimeText, quantityText } from '@/modules/kitchen/format'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/kitchen/services/kitchen.service'

const VARIANTS = { waste: 'danger', hospitality: 'info', return: 'neutral' }
const HEADERS = [
  { key: 'happened_at', label: 'الوقت' },
  { key: 'type', label: 'النوع' },
  { key: 'product_name', label: 'الصنف' },
  { key: 'quantity', label: 'الكمية' },
  { key: 'value', label: 'القيمة' },
  { key: 'section_name', label: 'القسم والطباخ' },
  { key: 'actions', label: '' },
]

const props = defineProps({
  filters: { type: Object, required: true },
})

const authStore = useAuthStore()
const toast = useToast()
const selected = ref(null)
const isDeleting = ref(false)

const { report, loading, load } = useKitchenReport(
  () => props.filters,
  (filters) => service.report('losses', filters),
)

const askToDelete = (item) => {
  selected.value = item
  isDeleting.value = true
}
const remove = async () => {
  try {
    const { data } = await service.deleteMovement(selected.value.id)
    toast.success(data.message)
    load()
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
