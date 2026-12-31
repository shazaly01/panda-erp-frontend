<!-- src/modules/loyalty/components/DetailsFold.vue -->
<!-- إعدادات نادرة تُفتح عند الحاجة -->
<template>
  <div class="rounded-xl border border-surface-border">
    <button
      type="button"
      class="flex w-full items-center justify-between gap-3 px-4 py-3 text-right"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      <span>
        <span class="block text-sm font-bold text-text-primary">{{ title }}</span>
        <span v-if="hint" class="block text-xs text-text-muted">{{ hint }}</span>
      </span>
      <ChevronDownIcon
        class="h-5 w-5 shrink-0 text-text-muted transition-transform motion-reduce:transition-none"
        :class="{ 'rotate-180': isOpen }"
      />
    </button>
    <div v-if="isOpen" class="space-y-4 border-t border-surface-border p-4">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { ChevronDownIcon } from '@heroicons/vue/24/outline'

const props = defineProps({
  title: { type: String, required: true },
  hint: { type: String, default: '' },
  open: { type: Boolean, default: false },
})

const isOpen = ref(props.open)
// خطأ أو قيمة محفوظة بالداخل يفتحها، ولا يغلق ما فتحه المستخدم
watch(
  () => props.open,
  (open) => {
    if (open) isOpen.value = true
  },
)
</script>
