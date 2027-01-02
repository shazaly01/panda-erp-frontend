<!-- src/modules/studies/views/studies/StepsTab.vue -->
<!-- الخطة التي يمشي عليها صاحب المشروع يوماً بيوم -->
<template>
  <div class="space-y-4">
    <div v-if="!form.steps.length" class="py-10 text-center">
      <p class="text-sm font-bold text-text-secondary">ما أول شيء يعمله من يبدأ هذا المشروع؟</p>
      <p class="mt-1 text-xs text-text-muted">
        مثال: تجهيز العنبر، ثم شراء الكتاكيت، ثم التحصين، ثم البيع.
      </p>
      <AppButton class="mt-4" @click="add">أضف أول خطوة</AppButton>
    </div>

    <template v-else>
      <div
        v-if="form.steps.length > 1"
        class="rounded-xl border border-surface-border bg-surface-section p-4"
      >
        <StepsTimeline :steps="form.steps" />
      </div>

      <div
        v-for="(step, index) in form.steps"
        :key="step.key"
        :data-step="step.key"
        class="rounded-xl border border-surface-border bg-surface-section p-4"
      >
        <div class="mb-3 flex items-center justify-between gap-3">
          <span class="text-sm font-bold text-text-primary">الخطوة {{ index + 1 }}</span>
          <div class="flex items-center gap-1">
            <button
              type="button"
              class="rounded-lg p-1.5 text-text-muted hover:bg-surface-ground hover:text-primary disabled:opacity-30"
              :disabled="index === 0"
              aria-label="قدّم الخطوة"
              @click="move(index, -1)"
            >
              <ChevronUpIcon class="h-5 w-5" />
            </button>
            <button
              type="button"
              class="rounded-lg p-1.5 text-text-muted hover:bg-surface-ground hover:text-primary disabled:opacity-30"
              :disabled="index === form.steps.length - 1"
              aria-label="أخّر الخطوة"
              @click="move(index, 1)"
            >
              <ChevronDownIcon class="h-5 w-5" />
            </button>
            <button
              type="button"
              class="rounded-lg p-1.5 text-text-muted hover:bg-surface-ground hover:text-danger"
              aria-label="احذف الخطوة"
              @click="remove(step)"
            >
              <TrashIcon class="h-5 w-5" />
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 lg:grid-cols-[1.3fr_1.5fr_0.6fr_0.6fr]">
          <div>
            <AppInput :id="`step-title-${step.key}`" v-model="step.title" label="العنوان" />
            <AppFieldError :message="step.errors.title" />
          </div>
          <div>
            <span class="mb-1.5 block text-xs font-semibold text-text-muted">المرحلة</span>
            <AppSegmented v-model="step.phase" :options="PHASES" />
          </div>
          <div>
            <AppInput
              :id="`step-start-${step.key}`"
              v-model="step.start_day"
              type="number"
              label="تبدأ يوم"
            />
            <AppFieldError :message="step.errors.start_day" />
          </div>
          <div>
            <AppInput
              :id="`step-days-${step.key}`"
              v-model="step.duration_days"
              type="number"
              label="كم يوم؟"
            />
            <AppFieldError :message="step.errors.duration_days" />
          </div>
        </div>
        <AppTextarea
          :id="`step-details-${step.key}`"
          v-model="step.details"
          class="mt-3"
          label="كيف يعملها؟ (اختياري)"
          rows="2"
        />
        <p v-if="itemsOf(step)" class="mt-2 text-xs text-text-muted">
          يُصرف فيها على: {{ itemsOf(step) }}
        </p>
      </div>

      <AppButton variant="secondary" :disabled="form.steps.length >= 60" @click="add">
        + خطوة
      </AppButton>
    </template>
  </div>
</template>

<script setup>
import { nextTick } from 'vue'
import { ChevronDownIcon, ChevronUpIcon, TrashIcon } from '@heroicons/vue/24/outline'
import AppButton from '@/components/ui/AppButton.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import StepsTimeline from '@/modules/studies/components/StepsTimeline.vue'
import { PHASES } from '@/modules/studies/format'
import { newStep } from '@/modules/studies/studyForm'

const form = defineModel('form', { type: Object, required: true })

const itemsOf = (step) =>
  form.value.items
    .filter((item) => item.stepKey === step.key)
    .map((item) => item.name)
    .join('، ')

const add = async () => {
  const step = newStep(form.value.steps.at(-1))
  form.value.steps.push(step)
  await nextTick()
  document.getElementById(`step-title-${step.key}`)?.focus()
}

const move = (index, by) => {
  const [step] = form.value.steps.splice(index, 1)
  form.value.steps.splice(index + by, 0, step)
}

const remove = (step) => {
  form.value.steps = form.value.steps.filter((item) => item.key !== step.key)
  form.value.items.forEach((item) => {
    if (item.stepKey === step.key) item.stepKey = null
  })
}
</script>
