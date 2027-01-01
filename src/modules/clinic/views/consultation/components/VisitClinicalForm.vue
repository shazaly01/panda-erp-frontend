<!-- src/modules/clinic/views/consultation/components/VisitClinicalForm.vue -->
<!-- ورقة الكشف: اختيار بالضغط، وحفظ تلقائي. تُستخدم أثناء الكشف ولتعديل من انتهى اليوم -->
<template>
  <div>
    <div
      class="px-4 sm:px-5 py-3 bg-surface-header/50 border-b border-surface-border flex flex-wrap items-center justify-between gap-2"
    >
      <h3 class="text-sm font-extrabold text-text-primary">ورقة الكشف</h3>
      <div class="flex items-center gap-2">
        <span
          v-if="statusView"
          role="status"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
          :class="statusView.class"
        >
          <span>{{ statusView.label }}</span>
          <button
            v-if="status === 'failed'"
            type="button"
            class="underline cursor-pointer"
            @click="flush()"
          >
            أعد المحاولة
          </button>
        </span>
        <slot name="actions" />
      </div>
    </div>

    <div class="p-4 sm:p-5 space-y-6">
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-x-6 gap-y-6 items-start">
        <TermPicker
          :id="`${scope}-diagnosis`"
          label="التشخيص"
          english-label="Diagnosis"
          :model-value="form.diagnosis || ''"
          :terms="card.diagnosis"
          :list="{ category: 'diagnosis' }"
          :specialty-id="specialtyId"
          :disabled="!canEdit"
          @update:model-value="setField('diagnosis', $event)"
        />
        <TermPicker
          :id="`${scope}-complaint`"
          label="الشكوى"
          english-label="Complaint"
          :model-value="form.chief_complaint || ''"
          :terms="card.complaint"
          :list="{ category: 'complaint' }"
          :specialty-id="specialtyId"
          :quick-count="form.chief_complaint ? 4 : 8"
          :disabled="!canEdit"
          @update:model-value="setField('chief_complaint', $event)"
        />
        <CardFields
          :scope="scope"
          :fields="doctorFields"
          :answers="form.answers"
          :disabled="!canEdit"
          @change="setAnswer"
        />

        <!-- المراجعة -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <label :for="`${scope}-follow-up`" class="text-sm font-extrabold text-text-primary">
              المراجعة
            </label>
            <button
              v-if="form.follow_up_date"
              type="button"
              class="text-xs font-bold text-danger cursor-pointer py-1"
              @click="setField('follow_up_date', '')"
            >
              مسح
            </button>
          </div>
          <div class="grid grid-cols-4 gap-1.5">
            <button
              v-for="preset in followUpPresets"
              :key="preset.days"
              type="button"
              :disabled="!canEdit"
              class="h-11 px-1 rounded-xl border text-sm font-bold cursor-pointer"
              :class="
                form.follow_up_date === addDays(today(), preset.days)
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary'
              "
              @click="toggleFollowUp(addDays(today(), preset.days))"
            >
              {{ preset.label }}
            </button>
          </div>
          <input
            :id="`${scope}-follow-up`"
            :value="form.follow_up_date || ''"
            type="date"
            :min="today()"
            :disabled="!canEdit"
            dir="ltr"
            class="block w-full h-11 rounded-xl px-3 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-sm font-mono font-bold text-text-primary text-center focus:border-primary focus:outline-none"
            @change="changeFollowUp($event.target.value)"
          />
        </div>
      </div>

      <!-- الاختياري مطوي حتى تبقى الورقة قصيرة -->
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          :aria-expanded="isNotesOpen"
          class="h-11 px-4 rounded-xl text-sm font-bold bg-surface-card text-text-secondary border border-surface-border cursor-pointer"
          @click="isNotesOpen = !isNotesOpen"
        >
          {{ isNotesOpen ? 'إخفاء الملاحظات' : form.doctor_notes ? 'الملاحظات ✓' : '+ ملاحظات' }}
        </button>
        <button
          v-if="receptionFields.length > 0"
          type="button"
          :aria-expanded="isCardOpen"
          class="h-11 px-4 rounded-xl text-sm font-bold bg-surface-card text-text-secondary border border-surface-border cursor-pointer"
          @click="isCardOpen = !isCardOpen"
        >
          {{ isCardOpen ? 'إخفاء بيانات الكرت' : 'تعديل بيانات الكرت' }}
        </button>
      </div>

      <AppTextarea
        v-if="isNotesOpen"
        :id="`${scope}-notes`"
        label="ملاحظات الطبيب وخطة العلاج (لا تظهر للمريض)"
        :model-value="form.doctor_notes || ''"
        :rows="3"
        :disabled="!canEdit"
        @update:model-value="setField('doctor_notes', $event)"
      />

      <div v-if="isCardOpen" class="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <CardFields
          :scope="scope"
          :fields="receptionFields"
          :answers="form.answers"
          :disabled="!canEdit"
          @change="setAnswer"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import CardFields from '@/modules/clinic/components/CardFields.vue'
import TermPicker from '@/modules/clinic/components/TermPicker.vue'
import { useVisitAutosave } from '@/modules/clinic/composables/useVisitAutosave'
import { addDays, today } from '@/modules/clinic/dates'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { useSpecialtyCardStore } from '@/modules/clinic/stores/specialtyCardStore'

const props = defineProps({
  visit: { type: Object, required: true },
  scope: { type: String, required: true },
})

const clinicAuthStore = useClinicAuthStore()
const cardStore = useSpecialtyCardStore()

const canSave = computed(() => clinicAuthStore.can('clinic.visits.update'))
// من ينهي الزيارة دون صلاحية التعديل تُرسل اختياراته مع الإنهاء
const canEdit = computed(() => canSave.value || clinicAuthStore.can('clinic.visits.complete'))

const { form, status, errorText, setField, setAnswer, flush, takeUnsaved } = useVisitAutosave(
  () => props.visit,
  canSave,
)

const specialtyId = computed(() => props.visit.doctor?.specialty_id ?? null)
const card = computed(() => cardStore.cardOf(specialtyId.value))
const doctorFields = computed(() => card.value.fields.filter((f) => f.filled_by === 'doctor'))
const receptionFields = computed(() => card.value.fields.filter((f) => f.filled_by === 'reception'))

watch(specialtyId, (id) => cardStore.ensureCard(id), { immediate: true })

const isNotesOpen = ref(false)
const isCardOpen = ref(false)
watch(
  () => props.visit.id,
  () => {
    isNotesOpen.value = false
    isCardOpen.value = false
  },
)

const statusView = computed(
  () =>
    ({
      saving: {
        label: 'جاري الحفظ...',
        class: 'text-text-muted bg-surface-ground border-surface-border',
      },
      saved: { label: 'محفوظ', class: 'text-success bg-success/10 border-success/40' },
      failed: {
        label: 'لم يُحفظ بعد، يُعاد عند عودة الاتصال',
        class: 'text-danger bg-danger/10 border-danger/40',
      },
      rejected: {
        label: errorText.value || 'تعذر الحفظ',
        class: 'text-danger bg-danger/10 border-danger/40',
      },
    })[status.value],
)

const followUpPresets = [
  { label: '3 أيام', days: 3 },
  { label: 'أسبوع', days: 7 },
  { label: 'أسبوعان', days: 14 },
  { label: 'شهر', days: 30 },
]

const toggleFollowUp = (date) =>
  setField('follow_up_date', form.value.follow_up_date === date ? '' : date)

const changeFollowUp = (date) => {
  if (!date || date >= today()) setField('follow_up_date', date)
}

defineExpose({ flush, takeUnsaved, doctorNotes: () => form.value.doctor_notes || '' })
</script>
