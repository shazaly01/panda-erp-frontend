<!-- src/modules/clinic/views/specialties/components/SpecialtyForm.vue -->
<template>
  <div
    class="-m-3 p-4 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-3 text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <!-- الصف الأول: كود التخصص + ترتيب الظهور -->
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
      <div class="sm:col-span-7">
        <AppInput
          id="specialty-code"
          type="text"
          label="كود التخصص *"
          :model-value="modelValue.code"
          @update:model-value="updateCodeField($event)"
          placeholder="مثال: CARDIO, PEDIA, GEN"
          maxlength="30"
          dir="ltr"
          required
        />
      </div>

      <div class="sm:col-span-5">
        <AppInput
          id="specialty-sort-order"
          type="number"
          label="ترتيب الظهور"
          :model-value="modelValue.sort_order"
          @update:model-value="updateSortOrderField($event)"
          placeholder="0"
          min="0"
          max="65535"
        />
      </div>
    </div>

    <!-- الصف الثاني: الاسم العربي + الاسم الإنجليزي -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <AppInput
          id="specialty-name"
          type="text"
          label="اسم التخصص (عربي) *"
          :model-value="modelValue.name"
          @update:model-value="updateField('name', $event)"
          placeholder="مثال: الباطنية، طب الأطفال، العظام..."
          maxlength="150"
          required
        />
      </div>

      <div>
        <AppInput
          id="specialty-english-name"
          type="text"
          label="اسم التخصص (إنجليزي)"
          :model-value="modelValue.english_name"
          @update:model-value="updateField('english_name', $event)"
          placeholder="مثال: Internal Medicine"
          maxlength="150"
          dir="ltr"
        />
      </div>
    </div>

    <!-- الصف الثالث: الأيقونة مع اختصارات سريعة -->
    <div class="space-y-1.5">
      <AppInput
        id="specialty-icon"
        type="text"
        label="أيقونة التخصص (اختياري)"
        :model-value="modelValue.icon"
        @update:model-value="updateField('icon', $event)"
        placeholder="مثال: stethoscope, heart-pulse, baby..."
        maxlength="100"
        dir="ltr"
      />

      <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
        <span class="text-[11px] font-semibold text-text-muted ml-1">اختيار سريع:</span>
        <button
          v-for="preset in iconPresets"
          :key="preset.value"
          type="button"
          @click="updateField('icon', preset.value)"
          class="px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer"
          :class="
            modelValue.icon === preset.value
              ? 'bg-primary/15 text-primary border-primary/50'
              : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/40'
          "
        >
          {{ preset.label }}
        </button>
      </div>
    </div>

    <!-- الصف الرابع: وصف التخصص -->
    <div class="flex flex-col space-y-1">
      <label for="specialty-description" class="text-xs font-bold text-text-secondary pr-1">
        وصف التخصص (اختياري)
      </label>
      <textarea
        id="specialty-description"
        rows="2"
        :value="modelValue.description"
        @input="updateField('description', $event.target.value)"
        placeholder="نبذة مختصرة عن نطاق العيادة والتخصص..."
        class="w-full px-3 py-2 bg-surface-card border border-surface-border rounded-lg text-xs font-semibold text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
      ></textarea>
    </div>

    <!-- الصف الخامس: حالة التفعيل -->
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
          {{ modelValue.is_active ? 'التخصص نشط (متاح للربط والحجز)' : 'التخصص موقوف' }}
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
import AppInput from '@/components/ui/AppInput.vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

const iconPresets = [
  { label: 'عام / باطنية', value: 'stethoscope' },
  { label: 'قلب', value: 'heart-pulse' },
  { label: 'أطفال', value: 'baby' },
  { label: 'عظام', value: 'bone' },
  { label: 'عيون', value: 'eye' },
  { label: 'أسنان', value: 'smile' },
  { label: 'مخ وأعصاب', value: 'brain' },
]

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}

const updateCodeField = (value) => {
  const normalized = String(value ?? '').toUpperCase()
  updateField('code', normalized)
}

const updateSortOrderField = (value) => {
  if (value === '' || value === null || value === undefined) {
    updateField('sort_order', 0)
    return
  }
  const parsed = Number(value)
  updateField('sort_order', Number.isFinite(parsed) ? Math.max(0, Math.min(65535, parsed)) : 0)
}
</script>
