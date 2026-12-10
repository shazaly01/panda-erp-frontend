<!-- src/modules/clinic/views/centers/components/MedicalCenterForm.vue -->
<template>
  <div
    class="-m-3 p-4 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-3 text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <!-- الصف الأول: كود المركز + نوع المنشأة الطبية -->
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
      <div class="sm:col-span-5">
        <AppInput
          id="center-code"
          type="text"
          label="كود المركز *"
          :model-value="modelValue.code"
          @update:model-value="updateCodeField($event)"
          placeholder="مثال: MC-01, MAIN"
          maxlength="30"
          dir="ltr"
          required
        />
      </div>

      <div class="sm:col-span-7">
        <AppDropdown
          id="center-type"
          label="نوع المنشأة الطبية"
          :model-value="modelValue.type"
          @update:model-value="updateField('type', $event)"
          :options="centerTypeOptions"
          option-label="label"
          option-value="value"
          placeholder="اختر نوع المنشأة..."
          :filter="false"
          :show-clear="true"
        />
      </div>
    </div>

    <!-- الصف الثاني: الاسم العربي + الاسم الإنجليزي -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <AppInput
          id="center-name"
          type="text"
          label="اسم المركز الصحي (عربي) *"
          :model-value="modelValue.name"
          @update:model-value="updateField('name', $event)"
          placeholder="مثال: مركز الشفاء الطبي التخصصي"
          maxlength="150"
          required
        />
      </div>

      <div>
        <AppInput
          id="center-english-name"
          type="text"
          label="اسم المركز (إنجليزي)"
          :model-value="modelValue.english_name"
          @update:model-value="updateField('english_name', $event)"
          placeholder="مثال: Al-Shifa Medical Center"
          maxlength="150"
          dir="ltr"
        />
      </div>
    </div>

    <!-- الصف الثالث: الهاتف + البريد الإلكتروني -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <AppInput
          id="center-phone"
          type="text"
          label="رقم الهاتف"
          :model-value="modelValue.phone"
          @update:model-value="updateField('phone', $event)"
          placeholder="مثال: 0912345678"
          maxlength="25"
          dir="ltr"
        />
      </div>

      <div>
        <AppInput
          id="center-email"
          type="email"
          label="البريد الإلكتروني"
          :model-value="modelValue.email"
          @update:model-value="updateField('email', $event)"
          placeholder="clinic@example.com"
          maxlength="150"
          dir="ltr"
        />
      </div>
    </div>

    <!-- الصف الرابع: المدينة + العنوان التفصيلي -->
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
      <div class="sm:col-span-4">
        <AppInput
          id="center-city"
          type="text"
          label="المدينة / المنطقة"
          :model-value="modelValue.city"
          @update:model-value="updateField('city', $event)"
          placeholder="مثال: أمدرمان، الخرطوم..."
          maxlength="100"
        />
      </div>

      <div class="sm:col-span-8">
        <AppInput
          id="center-address"
          type="text"
          label="العنوان التفصيلي"
          :model-value="modelValue.address"
          @update:model-value="updateField('address', $event)"
          placeholder="الحي، الشارع، أو أقرب معلم بارز..."
          maxlength="255"
        />
      </div>
    </div>

    <!-- قسم إضافي قابل للطي: الإحداثيات الجغرافية والملاحظات -->
    <div class="rounded-lg bg-surface-card/70 border border-surface-border overflow-hidden">
      <button
        type="button"
        @click="showAdvanced = !showAdvanced"
        class="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-text-secondary hover:text-primary transition-colors cursor-pointer"
      >
        <span>بيانات إضافية (الموقع الجغرافي على الخريطة والملاحظات)</span>
        <span class="text-[11px] font-mono">{{ showAdvanced ? '▲ إخفاء' : '▼ عرض' }}</span>
      </button>

      <div v-show="showAdvanced" class="p-3 pt-1 border-t border-surface-border/70 space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <AppInput
              id="center-latitude"
              type="number"
              label="خط العرض (Latitude)"
              :model-value="modelValue.latitude"
              @update:model-value="updateField('latitude', $event)"
              placeholder="مثال: 15.6445"
              step="any"
              min="-90"
              max="90"
              dir="ltr"
            />
          </div>

          <div>
            <AppInput
              id="center-longitude"
              type="number"
              label="خط الطول (Longitude)"
              :model-value="modelValue.longitude"
              @update:model-value="updateField('longitude', $event)"
              placeholder="مثال: 32.4777"
              step="any"
              min="-180"
              max="180"
              dir="ltr"
            />
          </div>
        </div>

        <div class="flex flex-col space-y-1">
          <label for="center-notes" class="text-xs font-bold text-text-secondary pr-1">
            ملاحظات إدارية
          </label>
          <textarea
            id="center-notes"
            rows="2"
            :value="modelValue.notes"
            @input="updateField('notes', $event.target.value)"
            placeholder="أي ملاحظات تشغيلية خاصة بهذا المركز الصحي..."
            class="w-full px-3 py-2 bg-surface-section border border-surface-border rounded-lg text-xs font-semibold text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
          ></textarea>
        </div>
      </div>
    </div>

    <!-- الصف الأخير: حالة التفعيل -->
    <div
      class="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-card border border-surface-border"
    >
      <label class="relative inline-flex items-center cursor-pointer select-none">
        <input
          type="checkbox"
          :checked="modelValue.is_active"
          @change="updateField('is_active', $event.target.checked)"
          class="sr-only peer"
        />
        <div
          class="w-10 h-5 bg-surface-border peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/25 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-surface-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"
        ></div>
        <span class="ms-2.5 text-xs font-bold text-text-primary">
          {{
            modelValue.is_active ? 'المركز الصحي نشط (متاح للورديات والحجز)' : 'المركز الصحي موقوف'
          }}
        </span>
      </label>

      <span
        class="text-[10px] font-bold px-2 py-0.5 rounded-full border"
        :class="
          modelValue.is_active
            ? 'bg-success/10 text-success border-success/30'
            : 'bg-danger/10 text-danger border-danger/30'
        "
      >
        {{ modelValue.is_active ? 'مفعّل' : 'معطّل' }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

const centerTypeOptions = [
  { label: 'مركز طبي (Medical Center)', value: 'medical_center' },
  { label: 'مجمع عيادات (Polyclinic)', value: 'polyclinic' },
  { label: 'عيادة خاصة (Clinic)', value: 'clinic' },
  { label: 'مستشفى (Hospital)', value: 'hospital' },
]

const showAdvanced = ref(false)

watch(
  () => props.modelValue,
  (val) => {
    if (
      val &&
      ((val.latitude !== null && val.latitude !== '') ||
        (val.longitude !== null && val.longitude !== '') ||
        Boolean(val.notes))
    ) {
      showAdvanced.value = true
    }
  },
  { immediate: true },
)

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}

const updateCodeField = (value) => {
  updateField('code', String(value ?? '').toUpperCase())
}
</script>
