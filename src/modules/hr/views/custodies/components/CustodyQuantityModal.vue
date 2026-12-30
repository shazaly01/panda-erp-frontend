<!-- src/modules/hr/views/custodies/components/CustodyQuantityModal.vue -->
<!-- زيادة كمية عهدة موجودة، أو تصحيح كمية سُجلت بالخطأ -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="mode === 'add' ? 'زيادة الكمية' : 'تصحيح الكمية'"
    size="md"
    border-color="border-primary"
    :loading="isSaving"
  >
    <div class="space-y-4 text-right font-sans" dir="rtl">
      <p class="text-sm text-text-secondary">
        <strong class="text-text-primary">{{ custody.item_name }}</strong>
        — المسجل الآن {{ custody.quantity }}، منها {{ custody.quantities.available }} في المخزن.
      </p>

      <AppInput
        id="custody-new-quantity"
        v-model="quantity"
        :label="mode === 'add' ? 'كم قطعة جديدة دخلت المخزن؟' : 'الكمية الكلية الصحيحة'"
        type="number"
      />

      <p v-if="mode === 'correct'" class="text-xs text-text-muted">
        النقص يؤخذ مما في المخزن فقط. أقل رقم ممكن {{ minimum }}، لأن الباقي خرج بحركات مسجلة.
      </p>

      <AppInput id="custody-quantity-notes" v-model="notes" label="ملاحظات (اختياري)" />
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" :disabled="isSaving" @click="close">إلغاء</AppButton>
      <AppButton size="sm" :disabled="isSaving" @click="submit">
        {{ isSaving ? 'جاري الحفظ...' : 'حفظ' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useToast } from 'vue-toastification'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  custody: { type: Object, required: true },
  mode: { type: String, default: 'add' }, // add | correct
  initialQuantity: { type: Number, default: null }, // ما كتبه المستخدم قبل أن يعرف أن الصنف موجود
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const custodyStore = useCustodyStore()

const isSaving = ref(false)
const notes = ref('')
const quantity = ref(props.mode === 'add' ? (props.initialQuantity ?? '') : props.custody.quantity)
const minimum = computed(() =>
  Math.max(1, props.custody.quantity - props.custody.quantities.available),
)

const close = () => {
  if (isSaving.value) return
  emit('update:modelValue', false)
}

const submit = async () => {
  const value = Number(quantity.value)
  const least = props.mode === 'add' ? 1 : minimum.value
  if (!Number.isInteger(value) || value < least) {
    return toast.error(`اكتب رقماً صحيحاً لا يقل عن ${least}.`)
  }

  isSaving.value = true
  try {
    await custodyStore.adjustQuantity(props.custody.id, {
      mode: props.mode,
      quantity: value,
      notes: notes.value.trim() || null,
    })
    toast.success(props.mode === 'add' ? 'تمت زيادة الكمية في المخزن.' : 'تم تصحيح الكمية.')
    emit('update:modelValue', false)
    emit('saved')
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر حفظ الكمية.')
  } finally {
    isSaving.value = false
  }
}
</script>
