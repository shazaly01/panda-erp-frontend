<!-- src/modules/studies/components/LeaveConfirm.vue -->
<template>
  <ConfirmDialog
    v-if="guard.isAsking.value"
    title="تغييرات لم تُحفظ"
    :message="message"
    confirm-text="اخرج دون حفظ"
    @done="guard.answer(true)"
    @close="guard.answer(false)"
  />
</template>

<script setup>
import ConfirmDialog from './ConfirmDialog.vue'

defineProps({
  guard: { type: Object, required: true }, // ناتج useLeaveGuard
  message: { type: String, required: true },
})
</script>
