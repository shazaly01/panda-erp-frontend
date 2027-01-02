<!-- src/modules/studies/views/prices/PriceFormDialog.vue -->
<!-- سعر لبند ليس في القائمة بعد، أو سعر خاص بولاية -->
<template>
  <AppDialog
    :model-value="true"
    title="سعر جديد"
    size="xl"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="price-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <div>
        <AppDropdown
          id="price-item"
          v-model="form.item_id"
          label="البند"
          :options="options"
          option-label="label"
          placeholder="اختر البند"
        >
          <template #label-append>
            <button
              type="button"
              class="text-xs font-bold text-primary hover:underline"
              @click="isAddingItem = true"
            >
              + بند جديد
            </button>
          </template>
        </AppDropdown>
        <AppFieldError :message="errors.item_id" />
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <span class="mb-1.5 block text-xs font-semibold text-text-muted">نوع السعر</span>
          <AppSegmented v-model="form.type" :options="TYPES" />
        </div>
        <div>
          <AppCurrencyInput
            id="price-value"
            v-model="form.price"
            :label="chosen ? `السعر لكل ${chosen.unit}` : 'السعر'"
          />
          <AppFieldError :message="errors.price" />
        </div>
        <div>
          <AppDropdown
            id="price-region"
            v-model="form.region_id"
            label="لأي ولاية؟"
            :options="regions"
            placeholder="كل الولايات"
          />
          <AppFieldError :message="errors.region_id" />
        </div>
        <div>
          <AppInput id="price-date" v-model="form.price_date" type="date" label="تاريخ السعر" />
          <AppFieldError :message="errors.price_date" />
        </div>
      </div>

      <div>
        <span class="mb-1.5 block text-xs font-semibold text-text-muted">من وين السعر؟</span>
        <AppSegmented v-model="form.status" :options="SOURCES" />
      </div>
      <div v-if="canPickSupplier">
        <SupplierDropdown id="price-supplier" v-model="form.supplier_id" label="المورد (اختياري)" />
        <AppFieldError :message="errors.supplier_id" />
      </div>
      <AppInput id="price-note" v-model="form.note" label="ملاحظة لك (اختياري)" />
      <AppFieldError :message="generalError" />
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="price-form" :disabled="saving || !canSave">
        {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
      </AppButton>
    </template>
  </AppDialog>

  <ItemFormDialog v-if="isAddingItem" @close="isAddingItem = false" @saved="chooseNewItem" />
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import SupplierDropdown from '@/modules/purchasing/forms/SupplierDropdown.vue'
import ItemFormDialog from '@/modules/studies/components/ItemFormDialog.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { todayString } from '@/utils/dates'
import service from '@/modules/studies/services/prices.service'

const TYPES = [
  { value: 'purchase', label: 'شراء' },
  { value: 'sale', label: 'بيع' },
]
const SOURCES = [
  { value: 'confirmed', label: 'مؤكد من السوق' },
  { value: 'trial', label: 'تجريبي' },
]
const FIELDS = ['item_id', 'price', 'region_id', 'price_date', 'supplier_id']

const props = defineProps({
  items: { type: Array, required: true },
  regions: { type: Array, required: true },
  canPickSupplier: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'saved', 'item-added'])

const toast = useToast()
const saving = ref(false)
const isAddingItem = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(FIELDS)

const form = reactive({
  item_id: null,
  type: 'purchase',
  price: null,
  region_id: null,
  price_date: todayString(),
  status: 'confirmed',
  supplier_id: null,
  note: '',
})

const options = computed(() =>
  props.items.map((item) => ({ ...item, label: `${item.name} (${item.unit})` })),
)
const chosen = computed(() => props.items.find((item) => item.id === form.item_id))
const canSave = computed(() => Boolean(form.item_id && Number(form.price) && form.price_date))

const chooseNewItem = (item) => {
  isAddingItem.value = false
  emit('item-added', item)
  form.item_id = item.id
}

// الخادم يستقبل الأسعار دفعة، وهنا سعر واحد
const withoutIndex = (error) => {
  const given = error.response?.data?.errors
  if (given) {
    error.response.data.errors = Object.fromEntries(
      Object.entries(given).map(([key, messages]) => [key.replace(/^prices\.0\./, ''), messages]),
    )
  }
  return error
}

const save = async () => {
  if (saving.value || !canSave.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.record([{ ...form }])
    toast.success(data.message)
    emit('saved')
  } catch (error) {
    showErrors(withoutIndex(error))
  } finally {
    saving.value = false
  }
}
</script>
