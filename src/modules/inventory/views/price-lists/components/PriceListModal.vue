<!-- src/modules/inventory/views/price-lists/components/PriceListModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="title"
    size="md"
    border-color="border-primary"
    :loading="isSaving"
  >
    <PriceListForm
      v-model="form"
      :currencies="currencies"
      :loading-currencies="loadingCurrencies"
    />

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'إضافة قائمة الأسعار' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { usePriceListStore } from '@/modules/inventory/stores/priceListStore'
import { useCurrencyStore } from '@/modules/accounting/stores/currencyStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import PriceListForm from './PriceListForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  priceListToEdit: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const priceListStore = usePriceListStore()
const currencyStore = useCurrencyStore()

const { currencies, baseCurrency, loading: loadingCurrencies } = storeToRefs(currencyStore)

const isSaving = ref(false)
const isEditMode = computed(() => !!props.priceListToEdit)

const title = computed(() =>
  isEditMode.value ? 'تعديل بيانات قائمة الأسعار' : 'إضافة قائمة أسعار جديدة',
)

const defaultForm = () => ({
  name: '',
  code: '',
  currency_id: baseCurrency.value?.id || null,
  is_default: false,
  is_active: true,
})

const form = ref(defaultForm())

watch(
  () => props.modelValue,
  async (isOpen) => {
    if (isOpen) {
      if (currencies.value.length === 0) {
        await currencyStore.fetchCurrencies()
      }

      if (isEditMode.value) {
        form.value = {
          name: props.priceListToEdit.name || '',
          code: props.priceListToEdit.code || '',
          currency_id:
            props.priceListToEdit.currency?.id ?? props.priceListToEdit.currency_id ?? null,
          is_default: props.priceListToEdit.is_default ?? false,
          is_active: props.priceListToEdit.is_active ?? true,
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
    return toast.error('حقل اسم قائمة الأسعار مطلوب.')
  }
  if (!form.value.currency_id) {
    return toast.error('يرجى اختيار العملة الخاصة بقائمة الأسعار.')
  }

  const payload = {
    name: form.value.name.trim(),
    code: form.value.code?.trim() || null,
    currency_id: form.value.currency_id,
    is_default: Boolean(form.value.is_default),
    is_active: Boolean(form.value.is_active),
  }

  isSaving.value = true
  try {
    if (isEditMode.value) {
      await priceListStore.updatePriceList(props.priceListToEdit.id, payload)
      toast.success('تم تحديث قائمة الأسعار بنجاح.')
    } else {
      await priceListStore.createPriceList(payload)
      toast.success('تمت إضافة قائمة الأسعار بنجاح.')
    }

    emit('update:modelValue', false)
    emit('saved')
  } catch (error) {
    toast.error(priceListStore.error || 'حدث خطأ أثناء الحفظ.')
  } finally {
    isSaving.value = false
  }
}
</script>
