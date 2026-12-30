<!-- src/modules/hr/views/my-requests/components/RequestCard.vue -->
<template>
  <li class="rounded-xl border border-surface-border bg-surface-section p-4">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="font-bold text-text-primary">{{ title }}</p>
        <p class="mt-1 text-sm text-text-secondary">{{ details }}</p>
      </div>
      <AppBadge :variant="status.variant" class="shrink-0">{{ status.label }}</AppBadge>
    </div>
    <p v-if="note" class="mt-2 text-sm text-text-secondary">{{ note }}</p>
    <div v-if="isPending" class="mt-3 flex gap-2">
      <AppButton size="sm" variant="outline" @click="$emit('edit')">تعديل</AppButton>
      <AppButton size="sm" variant="outline" @click="$emit('withdraw')">إلغاء الطلب</AppButton>
    </div>
  </li>
</template>

<script setup>
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'

defineProps({
  title: { type: String, required: true },
  details: { type: String, required: true },
  note: { type: String, default: null },
  // { label, variant }
  status: { type: Object, required: true },
  isPending: { type: Boolean, default: false },
})

defineEmits(['edit', 'withdraw'])
</script>
