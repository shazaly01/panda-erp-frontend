<!-- src/modules/kitchen/views/components/MovementDialog.vue -->
<!-- تالف أو ضيافة (متابعة فقط)، أو إرجاع مادة للمخزن (يخفّض مصروف القسم) -->
<template>
  <AppDialog
    :model-value="true"
    :title="`خصم من قسم ${section.name}`"
    size="lg"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="movement-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <AppSegmented :model-value="form.type" :options="TYPES" @update:model-value="chooseType" />

      <AppSegmented
        v-if="form.type !== 'return'"
        :model-value="source"
        :options="SOURCES"
        @update:model-value="chooseSource"
      />

      <div>
        <AppDropdown
          id="movement-product"
          :model-value="form.product_id"
          :label="source === 'dish' ? 'الوجبة' : 'المادة'"
          :options="products"
          option-label="product_name"
          option-value="product_id"
          :loading="loading"
          :placeholder="source === 'dish' ? 'اختر الوجبة' : 'اختر المادة'"
          @update:model-value="chooseProduct"
        />
        <AppFieldError :message="errors.product_id" />
        <p v-if="source === 'dish'" class="mt-1 text-xs text-text-muted">
          تُخصم مواد الوجبة حسب وصفتها.
        </p>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <AppInput
            id="movement-quantity"
            v-model="form.quantity"
            type="number"
            min="0"
            step="any"
            label="الكمية"
          />
          <AppFieldError :message="errors.quantity" />
        </div>
        <AppDropdown
          id="movement-unit"
          v-model="form.product_unit_id"
          label="الوحدة"
          :options="units"
          :filter="false"
          :show-clear="false"
          placeholder="الوحدة"
        />
      </div>

      <div v-if="form.type === 'return'">
        <WarehouseDropdown
          id="movement-warehouse"
          v-model="form.warehouse_id"
          label="عادت إلى مخزن"
        />
        <AppFieldError :message="errors.warehouse_id" />
        <p class="mt-1 text-xs text-text-muted">تعود الكمية للمخزن ويقل مصروف القسم بقيمتها.</p>
      </div>

      <AppInput id="movement-notes" v-model="form.notes" label="السبب (اختياري)" />
      <AppFieldError :message="generalError" />
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="movement-form" :disabled="saving || !canSave">
        {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import WarehouseDropdown from '@/modules/inventory/forms/WarehouseDropdown.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import service from '@/modules/kitchen/services/kitchen.service'

const TYPES = [
  { value: 'waste', label: 'تالف' },
  { value: 'hospitality', label: 'ضيافة' },
  { value: 'return', label: 'إرجاع للمخزن' },
]
const SOURCES = [
  { value: 'material', label: 'مادة خام' },
  { value: 'dish', label: 'وجبة كاملة' },
]

const props = defineProps({
  section: { type: Object, required: true },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const materials = ref([])
const dishes = ref([])
const source = ref('material')
const loading = ref(true)
const saving = ref(false)
const form = ref({
  type: 'waste',
  product_id: null,
  product_unit_id: null,
  quantity: '',
  warehouse_id: null,
  notes: '',
})
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'product_id',
  'quantity',
  'warehouse_id',
])

onMounted(async () => {
  try {
    const [sheet, dishList] = await Promise.all([
      service.countSheet(props.section.id),
      service.dishes(props.section.id),
    ])
    materials.value = sheet.data.data
    dishes.value = dishList.data.data
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل مواد القسم.'))
    emit('close')
  } finally {
    loading.value = false
  }
})

const products = computed(() => (source.value === 'dish' ? dishes.value : materials.value))
const units = computed(
  () => products.value.find((item) => item.product_id === form.value.product_id)?.units || [],
)

const chooseProduct = (id) => {
  form.value.product_id = id
  form.value.product_unit_id =
    products.value.find((item) => item.product_id === id)?.unit_id || null
}
const chooseSource = (value) => {
  source.value = value
  chooseProduct(null)
}
const chooseType = (value) => {
  form.value.type = value
  // المخزن لا يستقبل وجبات
  if (value === 'return' && source.value === 'dish') chooseSource('material')
}

const canSave = computed(
  () =>
    form.value.product_id &&
    Number(form.value.quantity) > 0 &&
    (form.value.type !== 'return' || form.value.warehouse_id),
)

const save = async () => {
  if (saving.value || !canSave.value) return

  clearErrors()
  saving.value = true
  try {
    const { data } = await service.createMovement(props.section.id, {
      ...form.value,
      quantity: Number(form.value.quantity),
      warehouse_id: form.value.type === 'return' ? form.value.warehouse_id : null,
      notes: form.value.notes.trim() || null,
    })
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
