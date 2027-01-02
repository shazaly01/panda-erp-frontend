<!-- src/modules/studies/components/ConfirmDialog.vue -->
<!-- سؤال قبل إجراء لا رجعة فيه، ويبقى مفتوحاً وفيه الخطأ إذا رفضه الخادم -->
<template>
  <!-- فوق الصفحة كلها، لأن البطاقة التي تفتحه تحبس ما بداخلها -->
  <Teleport to="body">
    <div dir="rtl">
      <AppDialog
        :model-value="true"
        :title="title"
        size="md"
        :loading="busy"
        @update:model-value="$emit('close')"
      >
        <div class="space-y-2" dir="rtl">
          <p class="text-sm text-text-secondary">{{ message }}</p>
          <AppFieldError :message="problem" />
        </div>
        <template #footer>
          <AppButton variant="secondary" :disabled="busy" @click="$emit('close')">رجوع</AppButton>
          <AppButton :variant="variant" :disabled="busy" @click="confirm">
            {{ busy ? 'لحظة...' : confirmText }}
          </AppButton>
        </template>
      </AppDialog>
    </div>
  </Teleport>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import { errorMessage } from '@/composables/useFormErrors'

const props = defineProps({
  title: { type: String, required: true },
  message: { type: String, required: true },
  confirmText: { type: String, default: 'حذف' },
  variant: { type: String, default: 'danger' },
  action: { type: Function, default: null }, // () => رد الخادم وفيه message
})

const emit = defineEmits(['close', 'done'])

const toast = useToast()
const busy = ref(false)
const problem = ref('')

const confirm = async () => {
  if (busy.value) return
  if (!props.action) {
    emit('done')
    return
  }
  busy.value = true
  problem.value = ''
  try {
    const response = await props.action()
    toast.success(response.data.message)
    emit('done', response.data)
  } catch (error) {
    problem.value = errorMessage(error)
  } finally {
    busy.value = false
  }
}
</script>
