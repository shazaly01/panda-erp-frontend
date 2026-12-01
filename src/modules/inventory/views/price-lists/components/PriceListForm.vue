<!-- src/modules/inventory/views/price-lists/components/PriceListForm.vue -->
<template>
  <div
    class="-m-3 p-3.5 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-2.5 text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <!-- 1. اسم قائمة الأسعار -->
    <div>
      <AppInput
        id="price-list-name"
        type="text"
        label="اسم قائمة الأسعار *"
        :model-value="modelValue.name"
        @update:model-value="updateField('name', $event)"
        placeholder="مثال: أسعار التجزئة، عملاء الجملة، فئة A..."
        required
      />
    </div>

    <!-- 2. رمز القائمة -->
    <div>
      <AppInput
        id="price-list-code"
        type="text"
        label="رمز القائمة (اختياري)"
        :model-value="modelValue.code"
        @update:model-value="updateField('code', $event)"
        placeholder="مثال: PL-01"
      />
    </div>

    <!-- 3. العملة -->
    <div>
      <AppDropdown
        id="price-list-currency"
        label="العملة *"
        :model-value="modelValue.currency_id"
        @update:model-value="updateField('currency_id', $event)"
        :options="currencies"
        option-label="name"
        option-value="id"
        placeholder="اختر العملة..."
        filter-placeholder="ابحث باسم العملة أو الرمز..."
        :loading="loadingCurrencies"
        :show-clear="false"
        required
      >
        <template #option="{ option }">
          <div class="flex items-center justify-between w-full gap-2">
            <span>{{ option.name }}</span>
            <span
              v-if="option.symbol || option.code"
              class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-header text-text-secondary border border-surface-border"
            >
              {{ option.symbol || option.code }}
            </span>
          </div>
        </template>
      </AppDropdown>
    </div>

    <!-- 4. تعيين كقائمة افتراضية -->
    <div
      class="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-card border border-surface-border"
    >
      <label class="relative inline-flex items-center cursor-pointer select-none">
        <input
          type="checkbox"
          :checked="modelValue.is_default"
          @change="updateField('is_default', $event.target.checked)"
          class="sr-only peer"
        />
        <div
          class="w-10 h-5 bg-surface-border peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/25 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-surface-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"
        ></div>
        <span class="ms-2.5 text-xs font-bold text-text-primary">
          تعيين كقائمة أسعار افتراضية للنظام
        </span>
      </label>

      <span
        class="text-[10px] font-bold px-2 py-0.5 rounded-full border"
        :class="
          modelValue.is_default
            ? 'bg-primary/10 text-primary border-primary/30'
            : 'bg-surface-header text-text-muted border-surface-border'
        "
      >
        {{ modelValue.is_default ? 'افتراضية' : 'عادية' }}
      </span>
    </div>

    <!-- 5. حالة التفعيل -->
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
            modelValue.is_active ? 'قائمة الأسعار نشطة (متاحة للاستخدام)' : 'قائمة الأسعار موقوفة'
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
        {{ modelValue.is_active ? 'مفعّلة' : 'معطّلة' }}
      </span>
    </div>
  </div>
</template>

<script setup>
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
  currencies: { type: Array, default: () => [] },
  loadingCurrencies: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}
</script>
