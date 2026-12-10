<!-- src/modules/clinic/views/reception/components/VisitCancelModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    title="تأكيد إلغاء الزيارة"
    size="lg"
    border-color="border-danger"
    :loading="loading"
  >
    <div class="space-y-4 text-right" dir="rtl">
      <!-- ملخص الزيارة المراد إلغاؤها -->
      <div
        v-if="visit"
        class="p-3.5 rounded-xl bg-rose-500/8 border border-rose-500/30 flex items-center justify-between gap-3"
      >
        <div class="min-w-0">
          <p class="text-sm font-extrabold text-text-primary truncate">
            {{ visit.patient?.full_name || `مريض #${visit.patient_id}` }}
          </p>
          <p class="text-xs text-text-muted mt-0.5">
            الحالة الحالية:
            <strong class="text-text-secondary">{{ visit.status_label }}</strong>
            <template v-if="visit.patient?.phone">
              • <span class="font-mono" dir="ltr">{{ visit.patient.phone }}</span>
            </template>
          </p>
        </div>

        <AppBadge variant="danger" size="md" class="font-mono shrink-0" dir="ltr">
          {{ visit.queue_number }}
        </AppBadge>
      </div>

      <!-- أسباب إلغاء سريعة بنقرة واحدة -->
      <div class="space-y-2">
        <label class="block text-xs font-bold text-text-secondary">
          اختيار سريع لسبب الإلغاء (اختياري)
        </label>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="preset in quickReasons"
            :key="preset"
            type="button"
            :disabled="loading"
            @click="selectPresetReason(preset)"
            class="px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer select-none disabled:opacity-50"
            :class="
              reason.trim() === preset
                ? 'bg-danger text-white border-danger shadow-xs'
                : 'bg-surface-card text-text-secondary border-surface-border hover:border-danger/50 hover:text-text-primary'
            "
          >
            {{ preset }}
          </button>
        </div>
      </div>

      <!-- حقل نصي مخصص لسبب الإلغاء -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <label for="visit-cancel-reason" class="text-xs font-bold text-text-secondary">
            تفاصيل سبب الإلغاء (اختياري)
          </label>
          <span class="text-[11px] font-mono text-text-muted" dir="ltr">
            {{ reason.length }}/255
          </span>
        </div>

        <textarea
          id="visit-cancel-reason"
          v-model="reason"
          rows="3"
          maxlength="255"
          :disabled="loading"
          placeholder="اكتب سبب الإلغاء إن وجد..."
          class="w-full px-3 py-2 bg-surface-card border border-surface-border rounded-xl text-xs font-semibold text-text-primary placeholder:text-text-muted/65 focus:bg-surface-section focus:border-danger focus:ring-2 focus:ring-danger/20 focus:outline-none transition-all resize-none"
        ></textarea>
      </div>
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="loading">
        تراجع
      </AppButton>
      <AppButton variant="danger" size="sm" @click="submit" :disabled="loading">
        <span v-if="loading">جاري إلغاء الزيارة...</span>
        <span v-else>تأكيد الإلغاء</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  visit: { type: Object, default: null },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'confirm'])

const quickReasons = [
  'اعتذر المريض عن الحضور',
  'تأخر المريض ولم يحضر',
  'خطأ في تسجيل الحجز',
  'تم التحويل لطبيب أو موعد آخر',
]

const reason = ref('')

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      reason.value = ''
    }
  },
)

const selectPresetReason = (preset) => {
  reason.value = reason.value.trim() === preset ? '' : preset
}

const close = () => {
  if (props.loading) return
  emit('update:modelValue', false)
}

const submit = () => {
  if (props.loading || !props.visit) return
  const trimmed = reason.value.trim()
  emit('confirm', {
    visit: props.visit,
    reason: trimmed.length > 0 ? trimmed : null,
  })
}
</script>
