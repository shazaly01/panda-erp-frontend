<!-- src/modules/studies/views/studies/RisksTab.vue -->
<template>
  <div class="space-y-4">
    <div v-if="!form.risks.length" class="py-10 text-center">
      <p class="text-sm font-bold text-text-secondary">ما الذي خسّر ناساً دخلوا هذا المشروع؟</p>
      <p class="mt-1 text-xs text-text-muted">
        اسأل من جرّبه، واكتب الخطر ومعه كيف يتفاداه المبتدئ.
      </p>
      <AppButton class="mt-4" @click="add">أضف أول خطر</AppButton>
    </div>
    <template v-else>
      <div
        v-for="(risk, index) in form.risks"
        :key="risk.key"
        class="rounded-xl border border-surface-border bg-surface-section p-4"
      >
        <div class="flex items-start gap-3">
          <div class="flex-1">
            <AppInput
              :id="`risk-${risk.key}`"
              v-model="risk.title"
              :label="`الخطر ${index + 1}`"
              placeholder="مثال: نفوق الكتاكيت في الأسبوع الأول"
            />
            <AppFieldError :message="risk.errors.title" />
          </div>
          <button
            type="button"
            class="mt-7 p-1.5 text-text-muted hover:text-danger"
            aria-label="احذف الخطر"
            @click="remove(risk)"
          >
            <TrashIcon class="h-5 w-5" />
          </button>
        </div>
        <div class="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <AppTextarea
              :id="`risk-impact-${risk.key}`"
              v-model="risk.impact"
              label="ماذا يحصل لو وقع؟"
              rows="3"
            />
            <AppFieldError :message="risk.errors.impact" />
          </div>
          <div>
            <AppTextarea
              :id="`risk-prevention-${risk.key}`"
              v-model="risk.prevention"
              label="كيف يتفاداه؟"
              rows="3"
            />
            <AppFieldError :message="risk.errors.prevention" />
          </div>
        </div>
      </div>
      <AppButton variant="secondary" :disabled="form.risks.length >= 30" @click="add">
        + خطر
      </AppButton>
    </template>
  </div>
</template>

<script setup>
import { nextTick } from 'vue'
import { TrashIcon } from '@heroicons/vue/24/outline'
import AppButton from '@/components/ui/AppButton.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import { newRisk } from '@/modules/studies/studyForm'

const form = defineModel('form', { type: Object, required: true })

const add = async () => {
  const risk = newRisk()
  form.value.risks.push(risk)
  await nextTick()
  document.getElementById(`risk-${risk.key}`)?.focus()
}

const remove = (risk) => {
  form.value.risks = form.value.risks.filter((item) => item.key !== risk.key)
}
</script>
