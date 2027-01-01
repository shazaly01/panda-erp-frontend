<!-- src/modules/clinic/views/patients/components/PatientForm.vue -->
<template>
  <div
    class="-m-3 p-4 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-3.5 text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <!-- شريط معلومات الملف عند التعديل -->
    <div
      v-if="isEditMode && fileNumber"
      class="px-3.5 py-2.5 rounded-xl bg-surface-card border border-surface-border flex flex-wrap items-center justify-between gap-2"
    >
      <div class="flex items-center gap-2">
        <span class="text-xs font-bold text-text-secondary">رقم الملف الطبي:</span>
        <AppBadge variant="primary" size="sm" class="font-mono tracking-wider">
          {{ fileNumber }}
        </AppBadge>
      </div>

      <AppBadge v-if="hasAppAccount" variant="info" size="xs" pill> مرتبط بتطبيق المرضى </AppBadge>
    </div>

    <!-- الصف الأول: الاسم الكامل + رقم الهاتف -->
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
      <div class="sm:col-span-7">
        <AppInput
          id="patient-full-name"
          type="text"
          label="اسم المريض الكامل *"
          :model-value="modelValue.full_name"
          @update:model-value="updateField('full_name', $event)"
          placeholder="الاسم الثلاثي أو الرباعي للمريض..."
          maxlength="150"
          required
        />
      </div>

      <div class="sm:col-span-5">
        <AppInput
          id="patient-phone"
          type="text"
          label="رقم الهاتف"
          :model-value="modelValue.phone"
          @update:model-value="updateField('phone', $event)"
          placeholder="مثال: 0912345678"
          maxlength="25"
          dir="ltr"
        />
      </div>
    </div>

    <!-- الصف الثاني: الجنس + تاريخ الميلاد (مع حساب العمر تلقائياً) -->
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
      <div class="sm:col-span-6 space-y-1.5">
        <label class="block text-xs font-semibold text-text-muted select-none"> الجنس * </label>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="item in genderOptions"
            :key="item.value"
            type="button"
            :aria-pressed="modelValue.gender === item.value"
            @click="updateField('gender', item.value)"
            class="h-[42px] rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer select-none"
            :class="
              modelValue.gender === item.value
                ? 'bg-primary text-white border-primary shadow-xs'
                : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50 hover:text-text-primary'
            "
          >
            <span>{{ item.label }}</span>
          </button>
        </div>
      </div>

      <div class="sm:col-span-6">
        <div class="flex items-center justify-between mb-1.5">
          <label
            for="patient-birth-date"
            class="block text-xs font-semibold text-text-muted select-none"
          >
            تاريخ الميلاد (اختياري)
          </label>
          <span v-if="calculatedAgeText" class="text-[11px] font-bold text-primary">
            العمر: {{ calculatedAgeText }}
          </span>
        </div>
        <input
          id="patient-birth-date"
          type="date"
          :max="todayDateStr"
          :value="modelValue.birth_date"
          @input="updateBirthDate($event.target.value)"
          dir="ltr"
          class="block w-full h-[42px] rounded-lg px-3 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-text-primary text-sm font-bold font-mono text-center shadow-2xs hover:border-primary/70 focus:bg-surface-section dark:focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
        />
      </div>
    </div>

    <!-- الصف الثالث: فصيلة الدم (اختيار سريع بالأزرار) -->
    <div class="space-y-1.5">
      <div class="flex items-center justify-between pr-1">
        <label class="text-xs font-semibold text-text-muted select-none">
          فصيلة الدم (اختياري)
        </label>
        <button
          v-if="modelValue.blood_type"
          type="button"
          @click="updateField('blood_type', '')"
          class="text-[11px] font-bold text-danger hover:underline cursor-pointer"
        >
          مسح الاختيار
        </button>
      </div>

      <div class="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
        <button
          v-for="bt in bloodTypeOptions"
          :key="bt"
          type="button"
          :aria-pressed="modelValue.blood_type === bt"
          @click="updateField('blood_type', modelValue.blood_type === bt ? '' : bt)"
          dir="ltr"
          class="py-2 rounded-lg border text-xs font-mono font-extrabold text-center transition-all cursor-pointer select-none"
          :class="
            modelValue.blood_type === bt
              ? 'bg-danger text-white border-danger shadow-xs'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-danger/50 hover:text-text-primary'
          "
        >
          {{ bt }}
        </button>
      </div>
    </div>

    <!-- الصف الرابع: التنبيهات الطبية الحرجة + الأمراض المزمنة -->
    <div class="p-3.5 rounded-xl bg-surface-card/85 border border-surface-border space-y-3">
      <div class="flex flex-col space-y-1">
        <div class="flex items-center justify-between pr-1">
          <label for="patient-medical-alerts" class="text-xs font-bold text-danger">
            التنبيهات الطبية والحساسية (تظهر بارزة للطبيب والاستقبال)
          </label>
          <span
            v-if="modelValue.medical_alerts?.trim()"
            class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-danger/10 text-danger border border-danger/30"
          >
            تنبيه نشط
          </span>
        </div>
        <textarea
          id="patient-medical-alerts"
          rows="2"
          :value="modelValue.medical_alerts"
          @input="updateField('medical_alerts', $event.target.value)"
          placeholder="مثال: حساسية من البنسلين، حساسية من الأسبرين، مانع تخدير..."
          class="w-full px-3 py-2 bg-surface-section border rounded-lg text-xs font-semibold text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 transition-all resize-none"
          :class="
            modelValue.medical_alerts?.trim()
              ? 'border-danger/60 focus:border-danger focus:ring-danger/20'
              : 'border-surface-border focus:border-primary focus:ring-primary/20'
          "
        ></textarea>
      </div>

      <div class="flex flex-col space-y-1">
        <label for="patient-chronic-diseases" class="text-xs font-bold text-text-secondary pr-1">
          الأمراض المزمنة والتاريخ المرضي الدائم (اختياري)
        </label>
        <textarea
          id="patient-chronic-diseases"
          rows="2"
          :value="modelValue.chronic_diseases"
          @input="updateField('chronic_diseases', $event.target.value)"
          placeholder="مثال: السكري من النوع الثاني، ارتفاع ضغط الدم، الربو..."
          class="w-full px-3 py-2 bg-surface-section border border-surface-border rounded-lg text-xs font-semibold text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
        ></textarea>
      </div>
    </div>

    <!-- الصف الخامس: صلة القرابة (تظهر مباشرة إن كان مرتبطاً بتطبيق المرضى أو في قسم إضافي) -->
    <div
      v-if="hasAppAccount || modelValue.relation_type"
      class="p-3 rounded-xl bg-info/5 border border-info/25"
    >
      <AppDropdown
        id="patient-relation-type"
        label="صلة القرابة بصاحب حساب تطبيق المرضى"
        :model-value="modelValue.relation_type"
        @update:model-value="updateField('relation_type', $event)"
        :options="relationTypeOptions"
        option-label="label"
        option-value="value"
        placeholder="اختر صلة القرابة..."
        :filter="false"
        :show-clear="true"
      />
    </div>

    <!-- قسم إضافي قابل للطي: الملاحظات الإدارية وصلة القرابة -->
    <div class="rounded-lg bg-surface-card/70 border border-surface-border overflow-hidden">
      <button
        type="button"
        @click="showMore = !showMore"
        class="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-text-secondary hover:text-primary transition-colors cursor-pointer"
      >
        <span>بيانات إضافية (ملاحظات الاستقبال وصلة القرابة)</span>
        <span class="text-[11px] font-mono">{{ showMore ? '▲ إخفاء' : '▼ عرض' }}</span>
      </button>

      <div v-show="showMore" class="p-3 pt-1 border-t border-surface-border/70 space-y-3">
        <div v-if="!hasAppAccount && !modelValue.relation_type">
          <AppDropdown
            id="patient-relation-type-extra"
            label="صلة القرابة (في حال الربط العائلي)"
            :model-value="modelValue.relation_type"
            @update:model-value="updateField('relation_type', $event)"
            :options="relationTypeOptions"
            option-label="label"
            option-value="value"
            placeholder="اختر صلة القرابة..."
            :filter="false"
            :show-clear="true"
          />
        </div>

        <div class="flex flex-col space-y-1">
          <label for="patient-notes" class="text-xs font-bold text-text-secondary pr-1">
            ملاحظات إدارية (خاصة بالطاقم الطبي والاستقبال ولا تظهر للمريض)
          </label>
          <textarea
            id="patient-notes"
            rows="2"
            :value="modelValue.notes"
            @input="updateField('notes', $event.target.value)"
            placeholder="أي ملاحظات تنظيمية خاصة بملف المريض..."
            class="w-full px-3 py-2 bg-surface-section border border-surface-border rounded-lg text-xs font-semibold text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
          ></textarea>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
  isEditMode: { type: Boolean, default: false },
  fileNumber: { type: String, default: '' },
  hasAppAccount: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const genderOptions = [
  { value: 'male', label: 'ذكر' },
  { value: 'female', label: 'أنثى' },
]

const bloodTypeOptions = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const relationTypeOptions = [
  { value: 'self', label: 'صاحب الحساب' },
  { value: 'father', label: 'الأب' },
  { value: 'mother', label: 'الأم' },
  { value: 'spouse', label: 'الزوج / الزوجة' },
  { value: 'child', label: 'ابن / ابنة' },
  { value: 'sibling', label: 'أخ / أخت' },
  { value: 'other', label: 'قريب آخر' },
]

const showMore = ref(false)

watch(
  () => props.modelValue,
  (val) => {
    if (val && Boolean(val.notes)) {
      showMore.value = true
    }
  },
  { immediate: true },
)

const todayDateStr = computed(() => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
})

const calculatedAgeText = computed(() => {
  const birthStr = props.modelValue.birth_date
  if (!birthStr || !/^\d{4}-\d{2}-\d{2}$/.test(birthStr)) return ''

  const [y, m, d] = birthStr.split('-').map(Number)
  const birthDate = new Date(y, m - 1, d)
  const today = new Date()
  if (birthDate > today) return ''

  let years = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    years -= 1
  }

  if (years >= 1) {
    return `${years} سنة`
  }

  let months =
    (today.getFullYear() - birthDate.getFullYear()) * 12 + (today.getMonth() - birthDate.getMonth())
  if (today.getDate() < birthDate.getDate()) {
    months -= 1
  }
  return months > 0 ? `${months} شهر` : 'أقل من شهر'
})

// تاريخ كُتب كما هو، لا محسوباً من العمر
const updateBirthDate = (value) =>
  emit('update:modelValue', {
    ...props.modelValue,
    birth_date: value,
    birth_date_is_approximate: false,
  })

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}
</script>
