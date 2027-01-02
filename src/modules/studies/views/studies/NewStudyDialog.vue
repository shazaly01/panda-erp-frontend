<!-- src/modules/studies/views/studies/NewStudyDialog.vue -->
<!-- الاسم وحده يكفي للبداية، والباقي يُكتب خطوة خطوة في صفحة الدراسة -->
<template>
  <AppDialog
    :model-value="true"
    title="دراسة جديدة"
    size="md"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="new-study-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <div>
        <AppInput
          id="study-name"
          v-model="name"
          label="اسم المشروع"
          placeholder="مثال: تربية دجاج لاحم"
        />
        <AppFieldError :message="errors.name" />
      </div>
      <p class="text-xs text-text-muted">
        تُحفظ مسودة لا يراها أحد حتى تنشرها، وتقدر توقف وترجع تكملها في أي وقت.
      </p>
      <AppFieldError :message="generalError" />
    </form>
    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="new-study-form" :disabled="saving || !name.trim()">
        {{ saving ? 'جارٍ الحفظ...' : 'ابدأ الكتابة' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { nextTick, onMounted, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import service from '@/modules/studies/services/studies.service'

const emit = defineEmits(['close', 'saved'])

const name = ref('')
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(['name'])

onMounted(async () => {
  await nextTick()
  document.getElementById('study-name')?.focus()
})

const save = async () => {
  if (saving.value || !name.value.trim()) return
  clearErrors()
  saving.value = true
  try {
    emit('saved', (await service.create({ name: name.value.trim() })).data.data)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
