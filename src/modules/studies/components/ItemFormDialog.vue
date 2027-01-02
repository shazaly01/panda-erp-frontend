<!-- src/modules/studies/components/ItemFormDialog.vue -->
<template>
  <!-- فوق الصفحة كلها، لأن البطاقة التي تفتحه تحبس ما بداخلها -->
  <Teleport to="body">
    <div dir="rtl">
      <AppDialog
        :model-value="true"
        :title="item ? 'تعديل البند' : 'بند جديد'"
        size="lg"
        :loading="saving"
        @update:model-value="$emit('close')"
      >
        <form id="study-item-form" class="space-y-4" dir="rtl" @submit.prevent.stop="save">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <AppInput
                id="item-name"
                v-model="form.name"
                label="اسم البند"
                placeholder="مثال: علف بادي"
              />
              <AppFieldError :message="errors.name" />
            </div>
            <div>
              <AppInput
                id="item-unit"
                v-model="form.unit"
                label="يُباع بـ"
                placeholder="جوال، كيلو، قطعة..."
              />
              <AppFieldError :message="errors.unit" />
            </div>
          </div>

          <div class="rounded-xl border border-surface-border p-4">
            <AppCheckbox id="item-dollar" v-model="form.follows_dollar" label="سعره يتبع الدولار" />
            <p class="mt-1 text-xs text-text-muted">
              إذا تحرك الدولار يظهر له سعر «تقديري» حتى تؤكده من المورد.
            </p>
          </div>

          <div>
            <AppInput
              id="item-valid"
              v-model="form.valid_days"
              type="number"
              label="السعر يصير قديماً بعد كم يوم؟"
            />
            <AppFieldError :message="errors.valid_days" />
          </div>
          <AppTextarea id="item-notes" v-model="form.notes" label="ملاحظة لك (اختياري)" rows="2" />
          <AppFieldError :message="generalError" />
        </form>

        <template #footer>
          <AppButton variant="secondary" :disabled="saving" @click="$emit('close')"
            >إلغاء</AppButton
          >
          <AppButton type="submit" form="study-item-form" :disabled="saving || !canSave">
            {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
          </AppButton>
        </template>
      </AppDialog>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import service from '@/modules/studies/services/prices.service'

const props = defineProps({
  item: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'name',
  'unit',
  'valid_days',
])

const form = reactive({
  name: props.item?.name || '',
  unit: props.item?.unit || '',
  follows_dollar: props.item?.follows_dollar || false,
  valid_days: props.item?.valid_days ?? '',
  notes: props.item?.notes || '',
})

const canSave = computed(() => Boolean(form.name.trim() && form.unit.trim()))

const save = async () => {
  if (saving.value || !canSave.value) return
  clearErrors()
  const days = String(form.valid_days).trim()
  if (days && !(Number.isInteger(Number(days)) && days >= 1 && days <= 365)) {
    errors.value.valid_days = 'اكتب عدد أيام بين 1 و365.'
    return
  }

  saving.value = true
  try {
    const { valid_days, ...rest } = form
    // الفارغ يأخذ المدة المعتادة في الخادم
    const { data } = await service.saveItem(
      days ? { ...rest, valid_days: Number(valid_days) } : rest,
      props.item?.id,
    )
    toast.success(data.message)
    emit('saved', data.data)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
