<!-- src/modules/hr/views/custodies/components/EmployeeCustodies.vue -->
<!-- كل ما عند موظف واحد من عهد: تسليم واستلام دفعة واحدة، وطباعة الكشف أو إخلاء الطرف -->
<template>
  <div class="space-y-4">
    <div
      class="p-4 sm:p-5 bg-surface-header rounded-xl border border-surface-border border-t-4 border-t-primary shadow-sm flex flex-wrap items-end gap-3"
    >
      <div class="w-full sm:w-80">
        <AppDropdown
          id="employee-custodies-employee"
          :model-value="employeeId"
          @update:model-value="$emit('update:employeeId', $event)"
          label="الموظف"
          :options="employees"
          option-label="full_name"
          option-value="id"
          placeholder="اختر الموظف لعرض كل عهده"
          :filter="true"
          filter-placeholder="ابحث بالاسم..."
        />
      </div>

      <div v-if="clearance" class="flex flex-wrap items-center gap-2">
        <AppButton v-if="canManage" size="sm" @click="isAssignOpen = true">تسليم عهد</AppButton>
        <AppButton
          v-if="canManage && !clearance.is_clear"
          variant="success"
          size="sm"
          @click="openReceive(clearance.holdings)"
        >
          استلام الكل
        </AppButton>
        <AppButton variant="outline" size="sm" @click="openPrint">
          {{ clearance.is_clear ? 'طباعة إخلاء طرف' : 'طباعة كشف العهد' }}
        </AppButton>
      </div>
    </div>

    <div
      v-if="!employeeId"
      class="text-center py-12 text-text-muted text-sm bg-surface-card border border-dashed border-surface-border rounded-xl"
    >
      اختر موظفاً لترى كل ما عنده من عهد.
    </div>

    <div v-else-if="loading && !clearance" class="py-12 text-center text-sm text-text-muted">
      جاري تحميل عهد الموظف...
    </div>

    <div
      v-else-if="loadFailed"
      class="text-center py-12 text-sm bg-surface-card border border-dashed border-surface-border rounded-xl space-y-3"
    >
      <p class="text-danger font-bold">تعذر تحميل عهد الموظف.</p>
      <AppButton variant="outline" size="sm" @click="load">إعادة المحاولة</AppButton>
    </div>

    <template v-else-if="clearance">
      <div
        v-if="clearance.is_clear"
        class="text-center py-12 text-sm font-bold text-text-secondary bg-surface-card border border-dashed border-surface-border rounded-xl"
      >
        لا توجد أي عهدة عند هذا الموظف، وطرفه مُخلى.
      </div>

      <AppCard v-else>
        <div class="flex flex-wrap items-center gap-x-6 gap-y-1 pb-3 text-sm text-text-secondary">
          <span>
            عنده
            <strong class="text-lg font-black font-mono text-text-primary">{{
              clearance.active_custodies_count
            }}</strong>
            قطعة
          </span>
          <span>
            بقيمة
            <strong class="font-mono text-text-primary">{{
              formatCurrency(clearance.total_estimated_value)
            }}</strong>
          </span>
        </div>

        <AppTable :headers="tableHeaders" :items="clearance.holdings" :row-clickable="false">
          <template #cell-item="{ item }">
            <div class="text-right space-y-0.5">
              <p class="font-bold text-sm text-text-primary">{{ item.custody.item_name }}</p>
              <p class="text-[11px] text-text-muted">
                <span class="font-mono">{{ item.custody.code }}</span>
                <span v-if="item.custody.reference_number" class="font-mono">
                  • SN: {{ item.custody.reference_number }}
                </span>
                <span v-if="item.custody.category"> • {{ item.custody.category.name }}</span>
              </p>
            </div>
          </template>

          <template #cell-quantity="{ item }">
            <span class="text-base font-black font-mono text-text-primary">{{ item.quantity }}</span>
          </template>

          <template #cell-received="{ item }">
            <span class="font-mono text-xs text-text-secondary">{{
              item.received_date || '---'
            }}</span>
          </template>

          <template #cell-condition="{ item }">
            <AppBadge :variant="getCustodyConditionVariant(item.condition)" size="xs">
              {{ item.condition_label }}
            </AppBadge>
          </template>

          <template #cell-value="{ item }">
            <span class="font-mono text-xs font-bold text-text-primary">
              {{ formatCurrency(item.custody.estimated_value * item.quantity) }}
            </span>
          </template>

          <template #cell-actions="{ item }">
            <AppButton v-if="canManage" variant="outline" size="sm" @click="openReceive([item])">
              استلام
            </AppButton>
          </template>
        </AppTable>
      </AppCard>
    </template>

    <EmployeeAssignModal
      v-if="isAssignOpen"
      v-model="isAssignOpen"
      :employee-id="employeeId"
      :employee-name="employeeName"
      @saved="$emit('changed')"
    />

    <CustodyReceiveModal
      v-if="isReceiveOpen"
      v-model="isReceiveOpen"
      :employee-id="employeeId"
      :employee-name="employeeName"
      :holdings="holdingsToReceive"
      @saved="$emit('changed')"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/authStore'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import { formatCurrency } from '@/utils/formatters'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppTable from '@/components/ui/AppTable.vue'
import CustodyReceiveModal from './CustodyReceiveModal.vue'
import EmployeeAssignModal from './EmployeeAssignModal.vue'
import { getCustodyConditionVariant } from '../custodyConstants'

const props = defineProps({
  employeeId: { type: Number, default: null },
  employees: { type: Array, default: () => [] },
})

defineEmits(['update:employeeId', 'changed'])

const router = useRouter()
const authStore = useAuthStore()
const custodyStore = useCustodyStore()
const { employeeClearance } = storeToRefs(custodyStore)

const canManage = computed(() => authStore.can('hr.custodies.manage'))
const loading = ref(false)
const loadFailed = ref(false)

// رد متأخر لموظف سابق لا يظهر تحت اسم الموظف المختار
const clearance = computed(() =>
  employeeClearance.value?.employee_id === props.employeeId ? employeeClearance.value : null,
)
const employeeName = computed(
  () => props.employees.find((employee) => employee.id === props.employeeId)?.full_name || '',
)

const load = async () => {
  if (!props.employeeId) return
  loading.value = true
  loadFailed.value = false
  try {
    await custodyStore.fetchEmployeeClearance(props.employeeId)
  } catch {
    loadFailed.value = true
  } finally {
    loading.value = false
  }
}
watch(() => props.employeeId, load, { immediate: true })

const isAssignOpen = ref(false)
const isReceiveOpen = ref(false)
const holdingsToReceive = ref([])

const openReceive = (holdings) => {
  holdingsToReceive.value = holdings
  isReceiveOpen.value = true
}

const openPrint = () => {
  const page = router.resolve({
    name: 'hr.custodies.employee.print',
    params: { id: props.employeeId },
  })
  window.open(page.href, '_blank')
}

const tableHeaders = [
  { key: 'item', label: 'العهدة' },
  { key: 'quantity', label: 'الكمية', class: '!text-center', cellClass: 'text-center' },
  { key: 'received', label: 'تاريخ الاستلام', class: '!text-center', cellClass: 'text-center' },
  { key: 'condition', label: 'الحالة', class: '!text-center', cellClass: 'text-center' },
  { key: 'value', label: 'القيمة', class: '!text-center', cellClass: 'text-center' },
  { key: 'actions', label: '', cellClass: 'text-left' },
]
</script>
