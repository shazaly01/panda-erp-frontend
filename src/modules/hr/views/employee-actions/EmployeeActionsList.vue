<!-- src/modules/hr/views/employee-actions/EmployeeActionsList.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-5 pb-12">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-2xl font-bold text-text-primary">الإجراءات الوظيفية</h1>
        <AppButton v-if="canCreate" @click="isCreating = true">+ إجراء جديد</AppButton>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <AppInput
          id="actions-search"
          v-model="search"
          label="بحث"
          placeholder="اسم الموظف أو رقمه أو رقم القرار"
          @update:model-value="list.search"
        />
        <AppDropdown
          id="actions-type"
          v-model="type"
          label="النوع"
          :options="[...TYPES, REINSTATEMENT]"
          option-label="label"
          option-value="value"
          :filter="false"
          placeholder="كل الأنواع"
        />
        <AppDropdown
          id="actions-status"
          v-model="status"
          label="الحالة"
          :options="STATUSES"
          option-label="label"
          option-value="value"
          :filter="false"
          placeholder="كل الحالات"
        />
      </div>

      <AppTable
        :headers="HEADERS"
        :items="list.items.value"
        :is-loading="list.loading.value"
        @row-click="opened = $event"
      >
        <template #cell-employee="{ item }">
          <span class="block font-bold text-text-primary">{{ item.employee.name }}</span>
          <span class="text-xs text-text-muted" dir="ltr">{{ item.number }}</span>
        </template>
        <template #cell-type="{ item }">
          <span class="font-bold text-text-secondary">{{ item.type_label }}</span>
        </template>
        <template #cell-changes="{ item }">
          <ChangesList :changes="item.changes" />
        </template>
        <template #cell-status="{ item }">
          <AppBadge :variant="statusVariant(item)">{{ statusLabel(item) }}</AppBadge>
        </template>
      </AppTable>
      <AppPagination :meta="list.meta.value" @page-change="list.load" />
    </div>

    <EmployeeActionDialog v-if="isCreating" @close="isCreating = false" @saved="list.reload" />
    <EmployeeActionDetails
      v-if="opened"
      :action="opened"
      @close="opened = null"
      @saved="list.reload"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppTable from '@/components/ui/AppTable.vue'
import ChangesList from './components/ChangesList.vue'
import EmployeeActionDetails from './components/EmployeeActionDetails.vue'
import EmployeeActionDialog from './components/EmployeeActionDialog.vue'
import { usePagedList } from '@/composables/usePagedList'
import { useAuthStore } from '@/stores/authStore'
import service from '@/modules/hr/services/employeeAction.service'
import {
  REINSTATEMENT,
  STATUSES,
  TYPES,
  statusLabel,
  statusVariant,
} from './employeeActionConstants'

const HEADERS = [
  { key: 'employee', label: 'الموظف' },
  { key: 'type', label: 'الإجراء' },
  { key: 'changes', label: 'التغيير' },
  { key: 'effective_date', label: 'التاريخ' },
  { key: 'status', label: 'الحالة' },
]

const authStore = useAuthStore()
const canCreate = computed(() => authStore.can('hr.employee_actions.create'))

const search = ref('')
const type = ref(null)
const status = ref(null)
const isCreating = ref(false)
const opened = ref(null)

const list = usePagedList(service.list, () => ({
  search: search.value,
  type: type.value,
  status: status.value,
}))
watch([type, status], () => list.load(), { immediate: true })
</script>
