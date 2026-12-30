<!-- src/modules/guide/components/GuideText.vue -->
<!-- نص الشرح: ما بين «» اسم زر أو خانة في الشاشة، فيُعرض بارزاً دون البرتقالي لأنه لا يُضغط هنا -->
<template>
  <span>
    <template v-for="(part, index) in parts" :key="index">
      <strong
        v-if="part.startsWith('«')"
        class="inline-block rounded-md border border-surface-border bg-surface-ground px-1.5 font-bold leading-7 text-text-primary"
        >{{ part.slice(1, -1) }}</strong
      >
      <template v-else>{{ part }}</template>
    </template>
  </span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  text: { type: String, required: true },
})

const parts = computed(() => props.text.split(/(«[^»]+»)/).filter(Boolean))
</script>
