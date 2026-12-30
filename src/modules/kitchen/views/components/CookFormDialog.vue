<!-- src/modules/kitchen/views/components/CookFormDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    :title="cook ? 'تعديل الطباخ' : 'طباخ جديد'"
    size="lg"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="cook-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <div v-if="authStore.can('hr.employees.view')">
        <AppDropdown
          id="cook-employee"
          :model-value="form.employee_id"
          label="الموظف (اختياري)"
          :options="employees"
          option-label="full_name"
          placeholder="اختر من الموظفين ليُملأ الاسم"
          @update:model-value="chooseEmployee"
        />
        <AppFieldError :message="errors.employee_id" />
      </div>
      <div>
        <AppInput id="cook-name" v-model="form.name" label="اسم الطباخ" />
        <AppFieldError :message="errors.name" />
      </div>
      <div>
        <AppDropdown
          id="cook-section"
          v-model="form.section_id"
          label="قسمه المعتاد (اختياري)"
          :options="sections"
          option-label="label"
          placeholder="يمكنه الاستلام في أي قسم"
        />
        <AppFieldError :message="errors.section_id" />
      </div>
      <AppCheckbox v-if="cook" id="cook-active" v-model="form.is_active" label="يعمل" />
      <AppFieldError :message="generalError" />
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="cook-form" :disabled="saving || !form.name.trim()">
        {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import employeeService from '@/modules/hr/services/employee.service'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import service from '@/modules/kitchen/services/kitchen.service'

const props = defineProps({
  cook: { type: Object, default: null },
  // [{ id, label }]
  sections: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved'])

const authStore = useAuthStore()
const toast = useToast()

const form = ref({
  name: props.cook?.name || '',
  section_id: props.cook?.section_id || null,
  employee_id: props.cook?.employee_id || null,
  is_active: props.cook?.is_active ?? true,
})
const employees = ref([])
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(Object.keys(form.value))

onMounted(async () => {
  if (!authStore.can('hr.employees.view')) return
  try {
    const { data } = await employeeService.get({ status: 'active', per_page: 500 })
    employees.value = data.data
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل الموظفين.'))
  }
})

const chooseEmployee = (id) => {
  form.value.employee_id = id
  const employee = employees.value.find((item) => item.id === id)
  if (employee) form.value.name = employee.full_name
}

const save = async () => {
  if (saving.value || !form.value.name.trim()) return

  clearErrors()
  saving.value = true
  try {
    const { data } = props.cook
      ? await service.updateCook(props.cook.id, form.value)
      : await service.createCook(form.value)
    toast.success(data.message)
    emit('close')
    emit('saved')
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
