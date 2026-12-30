<!-- src/modules/hr/views/leaves/components/LeaveBalancesPanel.vue -->
<!-- رصيد كل موظف في السنة. الضغط على الرقم يعدّله لمن يدير الإجازات -->
<template>
  <div class="space-y-3">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
      <AppInput
        id="balance-search"
        v-model="search"
        label="الموظف"
        placeholder="الاسم أو الرقم الوظيفي"
      />
      <AppSegmented v-model="year" class="self-end sm:w-72" :options="years" />
    </div>

    <p v-if="loadError" class="text-sm font-bold text-danger">{{ loadError }}</p>

    <div
      v-else-if="hasNoTypes"
      class="rounded-xl border border-surface-border bg-surface-section p-5 text-sm"
    >
      <p class="font-bold text-text-primary">لا توجد إجازات براتب بعد</p>
      <p class="mt-1 text-text-secondary">أضف نوعاً وعدد أيامه، فيظهر رصيد كل موظف هنا.</p>
      <AppButton v-if="canManage" size="sm" class="mt-3" @click="$emit('add-types')">
        إضافة الأنواع
      </AppButton>
    </div>

    <template v-else>
      <AppTable :headers="headers" :items="rows" :is-loading="isLoading">
        <template #cell-employee="{ item }">
          <span class="block font-bold text-text-primary">{{ item.employee_name }}</span>
          <span class="text-xs text-text-muted">
            {{ [item.employee_number, item.department_name].filter(Boolean).join('، ') }}
          </span>
        </template>
        <template v-for="type in paidTypes" :key="type.id" #[`cell-type-${type.id}`]="{ item }">
          <component
            :is="canManage ? 'button' : 'span'"
            :type="canManage ? 'button' : undefined"
            class="inline-block rounded-lg px-3 py-1.5 text-right"
            :class="
              canManage
                ? 'border border-surface-border bg-surface-card transition-colors hover:border-primary cursor-pointer'
                : ''
            "
            :title="canManage ? 'تعديل الرصيد' : undefined"
            @click="canManage && openEdit(item, type.id)"
          >
            <strong class="text-text-primary">{{ balanceOf(item, type.id)?.remaining }}</strong>
            <span class="text-xs text-text-muted">
              من {{ balanceOf(item, type.id)?.allocated }}
            </span>
          </component>
        </template>
      </AppTable>
      <AppPagination :meta="meta" @page-change="load" />
    </template>

    <AppDialog
      v-if="editing"
      :model-value="true"
      :title="`رصيد ${editing.employee_name}`"
      size="sm"
      :loading="isSaving"
      @update:model-value="editing = null"
    >
      <form id="balance-form" class="space-y-3" dir="rtl" @submit.prevent="save">
        <p class="text-sm text-text-secondary">
          {{ editing.balance.name }}، سنة {{ editing.balance.year }}. أخذ منها:
          {{ daysLabel(editing.balance.used) }}
        </p>
        <AppInput
          id="balance-remaining"
          v-model="remaining"
          type="number"
          label="الأيام المتبقية له الآن"
          dir="ltr"
          required
        />
        <AppFieldError :message="errors.remaining" />
        <AppFieldError :message="generalError" />
      </form>
      <template #footer>
        <AppButton variant="secondary" :disabled="isSaving" @click="editing = null">رجوع</AppButton>
        <AppButton type="submit" form="balance-form" :disabled="isSaving || remaining === ''">
          {{ isSaving ? 'جارٍ الحفظ...' : 'حفظ' }}
        </AppButton>
      </template>
    </AppDialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppTable from '@/components/ui/AppTable.vue'
import { useAuthStore } from '@/stores/authStore'
import { useLeaveStore } from '@/modules/hr/stores/leaveStore'
import leaveService from '@/modules/hr/services/leave.service'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { daysLabel } from '../leaveDisplay'

defineEmits(['add-types'])

const toast = useToast()
const authStore = useAuthStore()
const leaveStore = useLeaveStore()
const { types } = storeToRefs(leaveStore)
const canManage = computed(() => authStore.can('hr.leaves.manage'))

const thisYear = new Date().getFullYear()
const years = [thisYear - 1, thisYear, thisYear + 1].map((value) => ({
  value: String(value),
  label: String(value),
}))
const year = ref(String(thisYear))
const search = ref('')
const rows = ref([])
const meta = ref({})
const isLoading = ref(true)
const typesLoaded = ref(false)
const loadError = ref('')

const paidTypes = computed(() => types.value.filter((type) => type.is_paid))
const hasNoTypes = computed(() => typesLoaded.value && !paidTypes.value.length)
const headers = computed(() => [
  { key: 'employee', label: 'الموظف' },
  ...paidTypes.value.map((type) => ({ key: `type-${type.id}`, label: type.name })),
])

const balanceOf = (row, typeId) => row.balances.find((item) => item.leave_type_id === typeId)

let latest = 0
const load = async (page = 1) => {
  const current = ++latest
  isLoading.value = true
  loadError.value = ''
  try {
    const { data } = await leaveService.balances({ page, year: year.value, search: search.value })
    if (current !== latest) return
    rows.value = data.data
    meta.value = data
  } catch (error) {
    if (current === latest) loadError.value = errorMessage(error, 'تعذر تحميل الأرصدة.')
  } finally {
    if (current === latest) isLoading.value = false
  }
}

onMounted(async () => {
  load()
  try {
    await leaveStore.fetchTypes()
    typesLoaded.value = true
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل أنواع الإجازات.')
  }
})

let searchTimeout = null
watch(search, () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => load(), 400)
})
watch(year, () => load())

const editing = ref(null)
const remaining = ref('')
const isSaving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(['remaining'])

const openEdit = (row, typeId) => {
  clearErrors()
  const balance = balanceOf(row, typeId)
  editing.value = { ...row, balance }
  remaining.value = balance.remaining
}

const save = async () => {
  if (isSaving.value) return
  clearErrors()
  isSaving.value = true
  const { employee_id, balance } = editing.value
  try {
    const { data } = await leaveService.updateBalance({
      employee_id,
      leave_type_id: balance.leave_type_id,
      year: balance.year,
      remaining: remaining.value,
    })
    rows.value.find((row) => row.employee_id === employee_id).balances = data.data
    toast.success(data.message)
    editing.value = null
  } catch (error) {
    showErrors(error)
  } finally {
    isSaving.value = false
  }
}
</script>
