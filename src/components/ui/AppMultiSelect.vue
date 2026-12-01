<!-- src/components/ui/AppMultiSelect.vue -->
<template>
  <div class="relative w-full">
    <div v-if="label" class="flex items-center justify-between gap-2 mb-1">
      <label :for="id" class="block text-sm font-medium text-text-secondary">
        {{ label }}
        <span v-if="required" class="text-danger mr-0.5">*</span>
      </label>

      <button
        v-if="showClear && !disabled && selectedCount > 0"
        type="button"
        class="text-[11px] font-bold text-text-muted hover:text-danger transition-colors cursor-pointer"
        @click="clearSelection"
      >
        مسح الكل ({{ selectedCount }})
      </button>
    </div>

    <div class="relative w-full flex items-center">
      <MultiSelect
        :id="id"
        :model-value="normalizedValue"
        :options="options"
        :option-label="optionLabel"
        :option-value="optionValue"
        :placeholder="placeholder"
        :filter="filter"
        :filter-placeholder="filterPlaceholder"
        :loading="loading"
        :disabled="disabled"
        :display="display"
        :max-selected-labels="maxSelectedLabels"
        :selected-items-label="selectedItemsLabel"
        :show-toggle-all="showToggleAll"
        :empty-message="emptyMessage"
        :empty-filter-message="emptyFilterMessage"
        append-to="body"
        class="w-full"
        @update:model-value="handleUpdate"
        :pt="{
          root: ({ state }) => ({
            class: [
              'w-full inline-flex relative select-none min-h-[38px] items-center',
              'transition-all duration-200 rounded-md shadow-sm text-right',
              'bg-surface-section border hover:border-primary',
              error
                ? 'border-danger ring-1 ring-danger/20'
                : state.focused
                  ? 'border-primary ring-2 ring-primary/20 outline-none'
                  : 'border-surface-border',
              disabled
                ? 'opacity-60 cursor-not-allowed pointer-events-none bg-surface-ground'
                : 'cursor-pointer',
            ],
          }),
          labelContainer: {
            class: 'flex-1 overflow-hidden',
          },
          label: ({ props: msProps }) => ({
            class: [
              'flex flex-wrap items-center gap-1.5 w-full py-1.5 px-3 text-xs font-bold leading-normal text-right',
              !msProps.modelValue || msProps.modelValue.length === 0
                ? 'text-text-muted font-medium'
                : 'text-text-primary',
            ],
          }),
          token: {
            class: [
              'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold',
              'bg-primary/10 text-primary border border-primary/25',
              'dark:bg-primary/15 dark:text-primary-light dark:border-primary/30',
            ],
          },
          tokenLabel: {
            class: 'max-w-[180px] truncate',
          },
          removeTokenIcon: {
            class: 'w-3.5 h-3.5 cursor-pointer hover:text-danger transition-colors shrink-0',
          },
          trigger: {
            class: 'flex items-center justify-center shrink-0 w-8 pl-1.5 text-text-muted text-xs',
          },
          panel: {
            class: [
              'bg-surface-section border border-surface-border text-text-primary',
              'rounded-xl shadow-2xl mt-1 overflow-hidden z-50 text-right font-sans',
            ],
          },
          header: {
            class: [
              'flex items-center gap-2 p-2.5 border-b border-surface-border bg-surface-ground',
            ],
          },
          headerCheckboxContainer: {
            class: 'inline-flex items-center justify-center shrink-0 cursor-pointer',
          },
          headerCheckbox: ({ context }) => ({
            class: [
              'flex items-center justify-center w-4 h-4 rounded border transition-colors',
              context.selected
                ? 'bg-primary border-primary text-white'
                : 'bg-surface-section border-surface-border hover:border-primary',
            ],
          }),
          filterContainer: {
            class: 'relative flex-1',
          },
          filterInput: {
            class: [
              'w-full py-1.5 pr-3 pl-8 text-xs border border-surface-border rounded-md',
              'bg-surface-section text-text-primary placeholder:text-text-muted',
              'focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary',
              'text-right font-sans font-medium',
            ],
          },
          filterIcon: {
            class: 'absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted',
          },
          closeButton: {
            class: [
              'inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0',
              'text-text-muted hover:text-text-primary hover:bg-surface-section transition-colors cursor-pointer',
            ],
          },
          closeIcon: {
            class: 'w-3.5 h-3.5',
          },
          wrapper: {
            class: 'max-h-60 overflow-y-auto custom-scrollbar bg-surface-section',
          },
          list: {
            class: 'p-1 space-y-0.5 relative z-10',
          },
          item: ({ context }) => ({
            class: [
              'flex items-center gap-2.5 p-2 text-xs font-bold rounded-lg cursor-pointer transition-colors duration-150 text-right',
              !context.focused && !context.selected
                ? 'text-text-primary hover:bg-surface-ground'
                : '',
              context.focused && !context.selected ? 'bg-surface-ground text-text-primary' : '',
              context.selected ? 'bg-primary/10 text-primary font-extrabold' : '',
            ],
          }),
          checkboxContainer: {
            class: 'inline-flex items-center justify-center shrink-0',
          },
          checkbox: ({ context }) => ({
            class: [
              'flex items-center justify-center w-4 h-4 rounded border transition-colors',
              context.selected
                ? 'bg-primary border-primary text-white'
                : 'bg-surface-section border-surface-border',
            ],
          }),
          checkboxIcon: {
            class: 'w-3 h-3 text-white',
          },
          emptyMessage: {
            class: 'p-3 text-center text-xs text-text-muted',
          },
        }"
      >
        <template v-if="$slots.option" #option="slotProps">
          <slot name="option" :option="slotProps.option" />
        </template>
      </MultiSelect>
    </div>

    <p v-if="error" class="mt-1 text-xs font-medium text-danger">
      {{ error }}
    </p>
    <p v-else-if="hint" class="mt-1 text-[11px] text-text-muted">
      {{ hint }}
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import MultiSelect from 'primevue/multiselect'

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, default: '' },
  modelValue: { type: Array, default: () => [] },
  options: { type: Array, default: () => [] },
  optionLabel: { type: [String, Function], default: 'name' },
  optionValue: { type: [String, Function], default: 'id' },
  placeholder: { type: String, default: 'اختر...' },
  filterPlaceholder: { type: String, default: 'بحث...' },
  loading: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  filter: { type: Boolean, default: true },
  display: { type: String, default: 'chip' },
  maxSelectedLabels: { type: Number, default: 4 },
  selectedItemsLabel: { type: String, default: 'تم تحديد {0} عنصر' },
  showToggleAll: { type: Boolean, default: true },
  showClear: { type: Boolean, default: true },
  emptyMessage: { type: String, default: 'لا توجد خيارات متاحة' },
  emptyFilterMessage: { type: String, default: 'لا توجد نتائج مطابقة للبحث' },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const normalizedValue = computed(() => (Array.isArray(props.modelValue) ? props.modelValue : []))
const selectedCount = computed(() => normalizedValue.value.length)

const handleUpdate = (val) => {
  emit('update:modelValue', Array.isArray(val) ? val : [])
}

const clearSelection = () => {
  emit('update:modelValue', [])
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: rgb(var(--color-surface-border));
  border-radius: 20px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background-color: rgb(var(--color-text-muted));
}
</style>
