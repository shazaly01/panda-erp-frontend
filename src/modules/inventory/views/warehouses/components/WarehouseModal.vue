<!-- src/modules/inventory/views/warehouses/components/WarehouseModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="title"
    size="md"
    border-color="border-primary"
    :loading="isSaving"
  >
    <WarehouseForm v-model="form" :users="users" :cost-centers="costCenterOptions" />

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'إضافة المستودع' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useWarehouseStore } from '@/modules/inventory/stores/warehouseStore'
import { useCostCenterStore } from '@/modules/accounting/stores/costCenterStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import WarehouseForm from './WarehouseForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  warehouseToEdit: { type: Object, default: null },
  users: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const warehouseStore = useWarehouseStore()
const costCenterStore = useCostCenterStore()

const costCenterOptions = computed(() =>
  (costCenterStore.activeCostCenters || []).map((cc) => ({
    id: cc.id,
    name: cc.code ? `${cc.code} - ${cc.name}` : cc.name,
  })),
)

const isSaving = ref(false)
const isEditMode = computed(() => !!props.warehouseToEdit)

const title = computed(() => (isEditMode.value ? 'تعديل بيانات المستودع' : 'إضافة مستودع جديد'))

const defaultForm = () => ({
  name: '',
  code: '',
  phone: '',
  address: '',
  manager_id: null,
  cost_center_id: null,
  is_active: true,
})

const form = ref(defaultForm())

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      if (costCenterStore.costCenters.length === 0) {
        costCenterStore.fetchCostCenters({ per_page: 500 }).catch(() => {})
      }
      if (isEditMode.value) {
        form.value = {
          name: props.warehouseToEdit.name || '',
          code: props.warehouseToEdit.code || '',
          phone: props.warehouseToEdit.phone || '',
          address: props.warehouseToEdit.address || '',
          manager_id: props.warehouseToEdit.manager_id || null,
          cost_center_id: props.warehouseToEdit.cost_center_id || null,
          is_active: props.warehouseToEdit.is_active ?? true,
        }
      } else {
        form.value = defaultForm()
      }
    }
  },
  { immediate: true },
)

const close = () => {
  if (isSaving.value) return
  emit('update:modelValue', false)
}

const submit = async () => {
  if (!form.value.name.trim()) {
    return toast.error('حقل اسم المستودع مطلوب.')
  }

  isSaving.value = true
  try {
    if (isEditMode.value) {
      await warehouseStore.updateWarehouse(props.warehouseToEdit.id, form.value)
      toast.success('تم تحديث بيانات المستودع بنجاح.')
    } else {
      await warehouseStore.createWarehouse(form.value)
      toast.success('تمت إضافة المستودع بنجاح.')
    }

    emit('update:modelValue', false)
    emit('saved')
  } catch {
    toast.error(warehouseStore.error || 'حدث خطأ أثناء الحفظ.')
  } finally {
    isSaving.value = false
  }
}
</script>
