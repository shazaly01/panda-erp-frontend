<!-- src/modules/accounting/views/reports/components/TreeToolbar.vue -->
<!-- شريط مستويات الشجرة والبحث المشترك بين التقارير المالية -->
<template>
  <div
    class="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 py-3"
  >
    <div class="flex flex-wrap items-center gap-2.5">
      <span class="text-xs font-black text-text-secondary">المستوى:</span>
      <div
        class="inline-flex items-center rounded-xl border border-surface-border bg-surface-ground/80 p-1 shadow-inner"
        :class="{ 'opacity-50': searching }"
      >
        <button
          v-for="lvl in levels"
          :key="lvl"
          type="button"
          @click="emit('set-level', lvl)"
          :disabled="searching"
          class="min-w-[2.25rem] rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all duration-200 cursor-pointer disabled:cursor-not-allowed"
          :class="
            level === lvl ? 'bg-primary text-white shadow-md' : 'text-text-secondary hover:text-text-primary'
          "
          :title="lvl === maxDepth ? 'عرض كل الحسابات التفصيلية' : `عرض الشجرة حتى المستوى ${lvl}`"
        >
          {{ lvl === maxDepth ? 'تفصيلي' : lvl }}
        </button>
      </div>
      <slot name="info" />
    </div>

    <div class="flex items-center gap-3">
      <slot name="hints" />
      <div class="relative w-full lg:w-72">
        <MagnifyingGlassIcon
          class="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        <input
          :value="modelValue"
          @input="emit('update:modelValue', $event.target.value)"
          type="text"
          :placeholder="placeholder"
          class="block w-full h-[38px] pr-9 pl-8 rounded-lg bg-surface-card border border-surface-border text-text-primary text-sm font-bold placeholder:text-text-muted/65 placeholder:font-normal shadow-2xs hover:border-primary/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
        />
        <button
          v-if="modelValue"
          type="button"
          @click="emit('update:modelValue', '')"
          class="absolute left-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-text-muted hover:text-primary cursor-pointer"
          title="مسح البحث"
        >
          <XMarkIcon class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/vue/24/outline'

const props = defineProps({
  levels: { type: Array, required: true },
  level: { type: Number, required: true },
  maxDepth: { type: Number, required: true },
  // نص البحث (v-model)
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'بحث بكود الحساب أو اسمه...' },
})

const emit = defineEmits(['update:modelValue', 'set-level'])

const searching = computed(() => props.modelValue.trim().length > 0)
</script>

<style scoped>
@media print {
  .no-print {
    display: none !important;
  }
}
</style>
