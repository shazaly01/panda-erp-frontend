<template>
  <p v-if="message" class="mt-1 text-xs font-bold text-danger" role="alert">{{ message }}</p>
</template>

<script setup>
defineProps({
  message: { type: String, default: '' },
})
</script>
