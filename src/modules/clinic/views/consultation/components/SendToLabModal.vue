<!-- src/modules/clinic/views/consultation/components/SendToLabModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    title="تحويل المريض إلى المعمل / الأشعة"
    size="lg"
    border-color="border-info"
    :loading="loading"
  >
    <div class="space-y-4 text-right" dir="rtl">
      <!-- بطاقة تعريف المريض المحوّل -->
      <div
        v-if="visit"
        class="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-between gap-3"
      >
        <div class="min-w-0">
          <p class="text-sm font-extrabold text-text-primary truncate">
            {{ visit.patient?.full_name || `مريض #${visit.patient_id}` }}
          </p>
          <p class="text-xs text-text-muted mt-0.5">
            سيُحوّل المريض مؤقتاً للمعمل وتخلو الغرفة لاستقبال المريض التالي، ويعود بأولوية فور رفع
            النتيجة.
          </p>
        </div>

        <AppBadge variant="info" size="md" class="font-mono shrink-0" dir="ltr">
          {{ visit.queue_number }}
        </AppBadge>
      </div>

      <!-- شرائح فحوصات سريعة بنقرة واحدة -->
      <div class="space-y-2">
        <label class="block text-xs font-bold text-text-secondary">
          إضافة فحوصات شائعة بنقرة واحدة (اختياري)
        </label>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="preset in quickLabTests"
            :key="preset"
            type="button"
            :disabled="loading"
            @click="togglePresetTest(preset)"
            class="px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer select-none disabled:opacity-50"
            :class="
              isPresetIncluded(preset)
                ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                : 'bg-surface-card text-text-secondary border-surface-border hover:border-sky-500/50 hover:text-text-primary'
            "
          >
            {{ isPresetIncluded(preset) ? `✓ ${preset}` : `+ ${preset}` }}
          </button>
        </div>
      </div>

      <!-- ملاحظات الفحص المطلوب (تظهر لموظف الاستقبال في تبويب المعمل) -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <label for="send-to-lab-notes" class="text-xs font-bold text-text-secondary">
            الفحوصات المطلوبة / ملاحظات للاستقبال والمعمل (اختياري)
          </label>
          <button
            v-if="notes.trim()"
            type="button"
            :disabled="loading"
            @click="notes = ''"
            class="text-[11px] font-bold text-danger hover:underline cursor-pointer"
          >
            مسح النص
          </button>
        </div>

        <textarea
          id="send-to-lab-notes"
          v-model="notes"
          rows="3"
          :disabled="loading"
          placeholder="اكتب اسم التحليل أو الأشعة المطلوبة (أو اتركه فارغاً للتحويل المباشر)..."
          class="w-full px-3.5 py-2.5 bg-surface-card border border-surface-border rounded-xl text-xs sm:text-sm font-semibold text-text-primary placeholder:text-text-muted/65 placeholder:font-normal focus:bg-surface-section focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none transition-all resize-none"
        ></textarea>
      </div>
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="loading">
        تراجع
      </AppButton>
      <button
        type="button"
        :disabled="loading"
        @click="submit"
        class="px-4 py-2 rounded-lg text-sm font-extrabold bg-sky-600 text-white hover:bg-sky-700 shadow-xs inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
      >
        <BeakerIcon class="w-4 h-4" />
        <span v-if="loading">جاري التحويل للمعمل...</span>
        <span v-else>تأكيد التحويل للمعمل</span>
      </button>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { BeakerIcon } from '@heroicons/vue/24/outline'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  visit: { type: Object, default: null },
  initialNotes: { type: String, default: '' },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'confirm'])

const quickLabTests = [
  'صورة دم كاملة (CBC)',
  'فحص ملاريا وتيفويد',
  'فحص سكر الدم',
  'تحليل بول كامل',
  'وظائف كلى وكبد',
  'أشعة سينية (X-Ray)',
  'موجات صوتية (Ultrasound)',
]

const notes = ref('')

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      notes.value = props.initialNotes || ''
    }
  },
)

const isPresetIncluded = (preset) => notes.value.includes(preset)

const togglePresetTest = (preset) => {
  const current = notes.value.trim()
  if (!current) {
    notes.value = preset
    return
  }

  const parts = current
    .split('،')
    .map((s) => s.trim())
    .filter(Boolean)

  const existingIndex = parts.indexOf(preset)
  if (existingIndex !== -1) {
    parts.splice(existingIndex, 1)
    notes.value = parts.join('، ')
  } else {
    parts.push(preset)
    notes.value = parts.join('، ')
  }
}

const close = () => {
  if (props.loading) return
  emit('update:modelValue', false)
}

const submit = () => {
  if (props.loading || !props.visit) return
  const trimmed = notes.value.trim()
  emit('confirm', {
    visit: props.visit,
    doctorNotes: trimmed.length > 0 ? trimmed : null,
  })
}
</script>
