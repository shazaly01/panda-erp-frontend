<!-- src/modules/shareholding/views/distribution/components/StepCard.vue -->
<!-- خطوة مرقمة: تمت، أو هي الحالية، أو تنتظر ما قبلها -->
<template>
  <section
    class="rounded-xl border bg-surface-section p-5"
    :class="state === 'current' ? 'border-primary' : 'border-surface-border'"
    :aria-current="state === 'current' ? 'step' : undefined"
  >
    <div class="flex items-center gap-3">
      <span
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold"
        :class="{
          'bg-success/15 text-success': state === 'done',
          'bg-primary text-white': state === 'current',
          'bg-surface-ground text-text-muted': state === 'waiting',
        }"
      >
        {{ state === 'done' ? '✓' : number }}
      </span>
      <h2
        class="text-base font-bold"
        :class="state === 'waiting' ? 'text-text-muted' : 'text-text-primary'"
      >
        {{ title }}
      </h2>
      <span v-if="note" class="mr-auto text-sm font-semibold text-text-muted">{{ note }}</span>
    </div>
    <div v-if="state !== 'waiting' && $slots.default" class="mt-4 space-y-4">
      <slot />
    </div>
  </section>
</template>

<script setup>
defineProps({
  number: { type: Number, required: true },
  title: { type: String, required: true },
  state: { type: String, required: true }, // done | current | waiting
  note: { type: String, default: '' },
})
</script>
