<!-- src/modules/studies/views/prices/PriceSaveBar.vue -->
<!-- حفظ الأسعار المكتوبة كلها، ومعها ما يجمعها: هل هي مؤكدة، وممن، ومتى -->
<template>
  <div
    class="sticky bottom-4 z-20 rounded-xl border border-primary/40 bg-surface-section p-4 shadow-2xl"
  >
    <div class="grid grid-cols-1 items-end gap-3 md:grid-cols-[1.4fr_1.4fr_1fr_auto]">
      <div>
        <span class="mb-1.5 block text-xs font-semibold text-text-muted"> من وين السعر؟ </span>
        <AppSegmented
          :model-value="status"
          :options="SOURCES"
          @update:model-value="$emit('update:status', $event)"
        />
      </div>
      <SupplierDropdown
        v-if="canPickSupplier"
        id="prices-supplier"
        label="المورد (اختياري)"
        :model-value="supplierId"
        @update:model-value="$emit('update:supplierId', $event)"
      />
      <AppInput
        id="prices-date"
        type="date"
        label="تاريخ السعر"
        :model-value="date"
        @update:model-value="$emit('update:date', $event)"
      />
      <div class="flex gap-2">
        <AppButton variant="secondary" class="h-[42px]" :disabled="saving" @click="$emit('clear')">
          مسح
        </AppButton>
        <AppButton
          class="h-[42px] flex-1 whitespace-nowrap"
          :disabled="saving"
          @click="$emit('save')"
        >
          {{ saving ? 'جارٍ الحفظ...' : `حفظ ${pricesText(count)}` }}
        </AppButton>
      </div>
    </div>
    <p v-if="status === 'trial'" class="mt-2 text-xs text-text-muted">
      يظهر للناس وعليه كلمة «تجريبي» حتى تؤكده من مورد.
    </p>
    <AppFieldError :message="error" />
  </div>
</template>

<script setup>
import AppButton from '@/components/ui/AppButton.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import SupplierDropdown from '@/modules/purchasing/forms/SupplierDropdown.vue'
import { pricesText } from '@/modules/studies/format'

const SOURCES = [
  { value: 'confirmed', label: 'مؤكد من السوق' },
  { value: 'trial', label: 'تجريبي' },
]

defineProps({
  count: { type: Number, required: true },
  status: { type: String, required: true },
  supplierId: { type: [Number, String], default: null },
  date: { type: String, required: true },
  saving: { type: Boolean, default: false },
  error: { type: String, default: '' },
  canPickSupplier: { type: Boolean, default: false },
})

defineEmits(['update:status', 'update:supplierId', 'update:date', 'save', 'clear'])
</script>
