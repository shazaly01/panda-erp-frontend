<!-- src/modules/hr/views/leaves/components/LeaveTypesPanel.vue -->
<template>
  <div class="space-y-3">
    <AppButton v-if="canManage" size="sm" @click="openForm(null)">إضافة نوع إجازة</AppButton>

    <p v-if="loadError" class="text-sm font-bold text-danger">{{ loadError }}</p>
    <AppTable v-else :headers="HEADERS" :items="types" :is-loading="isLoading">
      <template #cell-name="{ item }">
        <span class="font-bold text-text-primary">{{ item.name }}</span>
      </template>
      <template #cell-pay="{ item }">{{ item.is_paid ? 'براتب' : 'بدون راتب' }}</template>
      <template #cell-days="{ item }">
        {{ item.is_paid ? daysLabel(item.max_days_per_year) : 'لا رصيد لها' }}
      </template>
      <template #cell-actions="{ item }">
        <div v-if="canManage" class="flex justify-end gap-2">
          <AppButton size="sm" variant="outline" @click="openForm(item)">تعديل</AppButton>
          <AppButton
            v-if="!item.requests_count"
            size="sm"
            variant="outline"
            @click="openDelete(item)"
          >
            حذف
          </AppButton>
        </div>
      </template>
    </AppTable>

    <AppDialog
      v-if="isFormOpen"
      :model-value="true"
      :title="edited ? 'تعديل نوع الإجازة' : 'إضافة نوع إجازة'"
      size="md"
      :loading="isSaving"
      @update:model-value="isFormOpen = false"
    >
      <form id="leave-type-form" class="space-y-4" dir="rtl" @submit.prevent="save">
        <div>
          <AppInput
            id="leave-type-name"
            v-model="form.name"
            label="الاسم"
            placeholder="مثال: إجازة سنوية"
            required
          />
          <AppFieldError :message="errors.name" />
        </div>
        <AppSegmented v-model="form.pay" :options="PAY" />
        <div v-if="form.pay === 'paid'">
          <AppInput
            id="leave-type-days"
            v-model="form.max_days_per_year"
            type="number"
            label="عدد الأيام في السنة لكل موظف"
            dir="ltr"
            required
          />
          <AppFieldError :message="errors.max_days_per_year" />
          <p v-if="edited?.is_paid" class="mt-2 text-xs text-text-muted">
            التغيير يسري من السنة الحالية، ولا يغيّر رصيداً عدّلته بنفسك.
          </p>
        </div>
        <p v-else class="text-sm text-text-secondary">تُخصم أيامها من الراتب، ولا رصيد لها.</p>
        <AppFieldError :message="generalError" />
      </form>
      <template #footer>
        <AppButton variant="secondary" :disabled="isSaving" @click="isFormOpen = false">
          رجوع
        </AppButton>
        <AppButton type="submit" form="leave-type-form" :disabled="isSaving">
          {{ isSaving ? 'جارٍ الحفظ...' : 'حفظ' }}
        </AppButton>
      </template>
    </AppDialog>

    <AppConfirmDialog
      v-model="isDeleteOpen"
      title="حذف نوع الإجازة"
      :message="`هل تريد حذف (${toDelete?.name})؟`"
      @confirmed="confirmDelete"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppTable from '@/components/ui/AppTable.vue'
import { useAuthStore } from '@/stores/authStore'
import { useLeaveStore } from '@/modules/hr/stores/leaveStore'
import leaveService from '@/modules/hr/services/leave.service'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { daysLabel } from '../leaveDisplay'

const HEADERS = [
  { key: 'name', label: 'النوع' },
  { key: 'pay', label: 'الراتب' },
  { key: 'days', label: 'الأيام في السنة' },
  { key: 'actions', label: '' },
]
const PAY = [
  { value: 'paid', label: 'براتب' },
  { value: 'unpaid', label: 'بدون راتب' },
]

const toast = useToast()
const authStore = useAuthStore()
const leaveStore = useLeaveStore()
const { types } = storeToRefs(leaveStore)
const canManage = computed(() => authStore.can('hr.leaves.manage'))

const isLoading = ref(true)
const loadError = ref('')

const load = async () => {
  try {
    await leaveStore.fetchTypes()
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل أنواع الإجازات.')
  } finally {
    isLoading.value = false
  }
}

onMounted(load)

const isFormOpen = ref(false)
const isSaving = ref(false)
const edited = ref(null)
const form = ref({})
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'name',
  'max_days_per_year',
])

const openForm = (type) => {
  clearErrors()
  edited.value = type
  form.value = {
    name: type?.name ?? '',
    pay: type && !type.is_paid ? 'unpaid' : 'paid',
    max_days_per_year: type?.max_days_per_year ?? '',
  }
  isFormOpen.value = true
}

const save = async () => {
  if (isSaving.value) return
  clearErrors()
  isSaving.value = true
  const { name, pay, max_days_per_year } = form.value
  const payload = { name, is_paid: pay === 'paid', max_days_per_year }
  try {
    if (edited.value) await leaveService.updateType(edited.value.id, payload)
    else await leaveService.createType(payload)
    toast.success('تم حفظ نوع الإجازة.')
    isFormOpen.value = false
    await load()
  } catch (error) {
    showErrors(error)
  } finally {
    isSaving.value = false
  }
}

const isDeleteOpen = ref(false)
const toDelete = ref(null)

const openDelete = (type) => {
  toDelete.value = type
  isDeleteOpen.value = true
}

const confirmDelete = async () => {
  try {
    const { data } = await leaveService.deleteType(toDelete.value.id)
    toast.success(data.message)
    await load()
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
