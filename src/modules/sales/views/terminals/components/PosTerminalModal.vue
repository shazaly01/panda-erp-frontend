<!-- src/modules/sales/views/terminals/components/PosTerminalModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    :title="title"
    size="3xl"
    border-color="border-primary"
    :loading="isSaving"
    @update:model-value="close"
  >
    <PosTerminalForm
      v-model="form"
      v-model:active-tab="activeTab"
      :errors="validationErrors || {}"
      :is-edit-mode="isEditMode"
    />

    <template #footer>
      <AppButton variant="secondary" :disabled="isSaving" @click="close"> إلغاء </AppButton>
      <AppButton :disabled="isSaving" @click="submit">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'إضافة نقطة البيع' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { usePosTerminalStore } from '@/modules/sales/stores/posTerminalStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import PosTerminalForm from './PosTerminalForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  terminalToEdit: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const posTerminalStore = usePosTerminalStore()
const { validationErrors } = storeToRefs(posTerminalStore)

const isSaving = ref(false)
const activeTab = ref('basic')
const isEditMode = computed(() => Boolean(props.terminalToEdit?.id))

const title = computed(() =>
  isEditMode.value
    ? `تعديل إعدادات نقطة البيع: ${props.terminalToEdit?.name || ''}`
    : 'إضافة نقطة بيع جديدة',
)

const getDefaultSettingsByMode = (mode = 'retail_barcode') => {
  const isTouchMenu = mode === 'touch_menu'
  return {
    enable_order_types: isTouchMenu,
    enable_tables: isTouchMenu,
    enable_service_charge: isTouchMenu,
    enable_delivery_fee: isTouchMenu,
    enable_quick_items: !isTouchMenu,
    auto_print_receipt: true,
    stock_enforcement_mode: isTouchMenu ? 'allow_bom_negative' : 'strict',
  }
}

const defaultForm = () => ({
  name: '',
  code: '',
  warehouse_id: null,
  bom_warehouse_id: null,
  cost_center_id: null,
  price_list_id: null,
  box_id: null,
  bank_account_id: null,
  default_partner_id: null,
  ui_mode: 'retail_barcode',
  allowed_category_ids: [],
  allowed_user_ids: [],
  settings: getDefaultSettingsByMode('retail_barcode'),
  is_active: true,
})

const form = ref(defaultForm())

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen) return

    posTerminalStore.resetValidationErrors()
    activeTab.value = 'basic'

    if (isEditMode.value) {
      const terminal = props.terminalToEdit
      const mode = terminal.ui_mode || 'retail_barcode'
      const resolvedSettings = terminal.effective_settings || terminal.settings || {}

      form.value = {
        name: terminal.name || '',
        code: terminal.code || '',
        warehouse_id: terminal.warehouse_id ?? null,
        bom_warehouse_id: terminal.bom_warehouse_id ?? null,
        cost_center_id: terminal.cost_center_id ?? null,
        price_list_id: terminal.price_list_id ?? null,
        box_id: terminal.box_id ?? null,
        bank_account_id: terminal.bank_account_id ?? null,
        default_partner_id: terminal.default_partner_id ?? null,
        ui_mode: mode,
        allowed_category_ids: Array.isArray(terminal.allowed_category_ids)
          ? [...terminal.allowed_category_ids]
          : [],
        allowed_user_ids: Array.isArray(terminal.allowed_user_ids)
          ? [...terminal.allowed_user_ids]
          : [],
        settings: {
          ...getDefaultSettingsByMode(mode),
          ...resolvedSettings,
        },
        is_active: terminal.is_active !== false,
      }
    } else {
      form.value = defaultForm()
    }
  },
  { immediate: true },
)

const close = () => {
  if (isSaving.value) return
  posTerminalStore.resetValidationErrors()
  emit('update:modelValue', false)
}

const focusErrorTab = (errors) => {
  if (!errors || typeof errors !== 'object') return

  const basicFields = [
    'name',
    'code',
    'warehouse_id',
    'box_id',
    'bank_account_id',
    'default_partner_id',
    'ui_mode',
    'is_active',
  ]
  const errorKeys = Object.keys(errors)
  const hasBasicError = errorKeys.some((key) =>
    basicFields.some((field) => key === field || key.startsWith(`${field}.`)),
  )

  activeTab.value = hasBasicError ? 'basic' : 'advanced'
}

const buildPayload = () => {
  const categoryIds = Array.isArray(form.value.allowed_category_ids)
    ? form.value.allowed_category_ids.map((id) => Number(id)).filter((id) => id > 0)
    : []

  const userIds = Array.isArray(form.value.allowed_user_ids)
    ? form.value.allowed_user_ids.map((id) => Number(id)).filter((id) => id > 0)
    : []

  const defaults = getDefaultSettingsByMode(form.value.ui_mode)
  const rawSettings = form.value.settings || {}

  return {
    name: String(form.value.name || '').trim(),
    code:
      form.value.code && String(form.value.code).trim() !== ''
        ? String(form.value.code).trim()
        : null,
    warehouse_id: form.value.warehouse_id ? Number(form.value.warehouse_id) : null,
    bom_warehouse_id: form.value.bom_warehouse_id ? Number(form.value.bom_warehouse_id) : null,
    cost_center_id: form.value.cost_center_id ? Number(form.value.cost_center_id) : null,
    price_list_id: form.value.price_list_id ? Number(form.value.price_list_id) : null,
    box_id: form.value.box_id ? Number(form.value.box_id) : null,
    bank_account_id: form.value.bank_account_id ? Number(form.value.bank_account_id) : null,
    default_partner_id: form.value.default_partner_id
      ? Number(form.value.default_partner_id)
      : null,
    ui_mode: form.value.ui_mode || 'retail_barcode',
    allowed_category_ids: categoryIds.length > 0 ? categoryIds : null,
    allowed_user_ids: userIds.length > 0 ? userIds : null,
    settings: {
      enable_order_types: Boolean(rawSettings.enable_order_types ?? defaults.enable_order_types),
      enable_tables: Boolean(rawSettings.enable_tables ?? defaults.enable_tables),
      enable_service_charge: Boolean(
        rawSettings.enable_service_charge ?? defaults.enable_service_charge,
      ),
      enable_delivery_fee: Boolean(rawSettings.enable_delivery_fee ?? defaults.enable_delivery_fee),
      enable_quick_items: Boolean(rawSettings.enable_quick_items ?? defaults.enable_quick_items),
      auto_print_receipt: Boolean(rawSettings.auto_print_receipt ?? defaults.auto_print_receipt),
      stock_enforcement_mode:
        rawSettings.stock_enforcement_mode || defaults.stock_enforcement_mode,
    },
    is_active: Boolean(form.value.is_active),
  }
}

const submit = async () => {
  if (!String(form.value.name || '').trim()) {
    activeTab.value = 'basic'
    return toast.error('حقل اسم نقطة البيع مطلوب.')
  }

  if (!form.value.warehouse_id) {
    activeTab.value = 'basic'
    return toast.error('يجب تحديد المستودع المرتبط بنقطة البيع.')
  }

  isSaving.value = true
  try {
    const payload = buildPayload()

    if (isEditMode.value) {
      await posTerminalStore.updateTerminal(props.terminalToEdit.id, payload)
      toast.success('تم تحديث إعدادات نقطة البيع بنجاح.')
    } else {
      await posTerminalStore.createTerminal(payload)
      toast.success('تمت إضافة نقطة البيع بنجاح.')
    }

    emit('update:modelValue', false)
    emit('saved')
  } catch (error) {
    if (error.response?.status === 422) {
      focusErrorTab(error.response?.data?.errors)
      toast.error('يرجى مراجعة الحقول المميزة باللون الأحمر.')
    } else {
      toast.error(posTerminalStore.error || 'حدث خطأ أثناء حفظ إعدادات نقطة البيع.')
    }
  } finally {
    isSaving.value = false
  }
}
</script>
