<!-- src/modules/guide/components/GuideLink.vue -->
<!-- رابط شرح أو دورة كاملة -->
<template>
  <RouterLink
    :to="entry.to"
    class="group flex items-center gap-3 px-4 py-3.5 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40"
    :class="
      inCard
        ? 'hover:bg-primary/10 focus:ring-inset'
        : 'rounded-xl border border-surface-border bg-surface-section hover:border-primary'
    "
  >
    <ArrowPathIcon v-if="entry.isCycle" class="h-6 w-6 shrink-0 text-primary" />
    <span class="min-w-0 flex-1">
      <span class="block font-bold text-primary-dark group-hover:underline dark:text-primary">
        {{ entry.title }}
      </span>
      <span v-if="!hideCaption" class="mt-0.5 block text-xs text-text-muted">
        {{ inCard ? `الشاشة: ${entry.screenName}` : entry.caption }}
      </span>
    </span>
    <ChevronLeftIcon class="h-5 w-5 shrink-0 text-text-muted group-hover:text-primary" />
  </RouterLink>
</template>

<script setup>
import { RouterLink } from 'vue-router'
import { ArrowPathIcon, ChevronLeftIcon } from '@heroicons/vue/24/outline'

defineProps({
  entry: { type: Object, required: true },
  // داخل بطاقة مجموعة: دون إطار خاص، ويكفي اسم الشاشة لأن المجموعة في رأس البطاقة
  inCard: { type: Boolean, default: false },
  hideCaption: { type: Boolean, default: false },
})
</script>
