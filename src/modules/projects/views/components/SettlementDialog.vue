<!-- src/modules/projects/views/components/SettlementDialog.vue -->
<!-- حساب نصيب المشرفين من ربح السنة: يُعرض سطراً سطراً ثم يُعتمد -->
<template>
  <AppDialog
    :model-value="true"
    :title="`نصيب المشرفين — ${projectName}`"
    size="lg"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <p v-if="!preview" class="py-10 text-center text-text-muted">
      {{ loadError || 'جارٍ الحساب...' }}
    </p>

    <div v-else class="space-y-4" dir="rtl">
      <CalculationLines :rows="rows" />

      <p
        v-if="needsSupervisors"
        class="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm font-bold text-text-primary"
      >
        لا يوجد مشرفون في هذا المشروع. أضفهم من «تعديل» أولاً، أو اجعل نصيب المشرفين صفراً.
      </p>
      <p v-else-if="preview.loss_carried_forward > 0" class="text-sm font-bold text-text-secondary">
        لا نصيب للمشرفين هذه السنة، وتُرحّل خسارة
        {{ formatCurrency(preview.loss_carried_forward) }} لتُغطى من ربح السنة القادمة.
      </p>
      <p v-else class="text-sm text-text-muted">
        بعد الاعتماد يُسجَّل المبلغ مستحقاً للمشرفين، ويُصرف من «مستحقات المشرفين».
      </p>

      <AppFieldError :message="generalError" />
    </div>

    <template v-if="preview" #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إغلاق</AppButton>
      <AppButton :disabled="saving || needsSupervisors" @click="settle">
        {{ saving ? 'جارٍ الحفظ...' : 'اعتماد' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import CalculationLines from '@/components/ui/CalculationLines.vue'
import { settlementRows } from '@/modules/projects/settlement'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/projects/services/project.service'

const props = defineProps({
  projectId: { type: Number, required: true },
  projectName: { type: String, required: true },
  yearId: { type: Number, required: true },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const preview = ref(null)
const loadError = ref('')
const saving = ref(false)
const { generalError, clearErrors, showErrors } = useFormErrors()

const rows = computed(() => settlementRows(preview.value))
const needsSupervisors = computed(
  () => preview.value.supervisors_amount > 0 && preview.value.lines.length === 0,
)

onMounted(async () => {
  try {
    const { data } = await service.settlementPreview(props.projectId, props.yearId)
    preview.value = data.data
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر حساب نصيب المشرفين.')
  }
})

const settle = async () => {
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.settle(props.projectId, props.yearId)
    toast.success(data.message)
    emit('saved')
    emit('close')
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
