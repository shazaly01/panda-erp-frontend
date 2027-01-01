<!-- src/modules/clinic/components/CardAnswers.vue -->
<!-- إجابات الكرت للقراءة السريعة -->
<template>
  <dl v-if="shown.length > 0" class="flex flex-wrap gap-2">
    <div
      v-for="answer in shown"
      :key="answer.field_id"
      class="rounded-xl bg-surface-ground border border-surface-border"
      :class="isCompact ? 'px-2.5 py-1.5' : 'px-3.5 py-2.5'"
    >
      <dt class="text-xs font-bold text-text-muted">{{ answer.label }}</dt>
      <dd
        class="font-extrabold text-text-primary"
        :class="isCompact ? 'text-sm' : 'text-base sm:text-lg'"
      >
        {{ answer.view.text }}
      </dd>
      <dd
        v-for="detail in answer.view.details"
        :key="detail"
        class="font-bold text-text-secondary"
        :class="isCompact ? 'text-xs' : 'text-sm'"
      >
        {{ detail }}
      </dd>
      <dd v-if="answer.view.warning" class="text-xs font-bold text-danger">
        {{ answer.view.warning }}
      </dd>
    </div>
  </dl>
</template>

<script setup>
import { computed } from 'vue'
import { describeAnswer } from '@/modules/clinic/card'

const props = defineProps({
  answers: { type: Array, default: () => [] },
  isCompact: { type: Boolean, default: false },
})

const shown = computed(() =>
  (props.answers || []).map((answer) => ({ ...answer, view: describeAnswer(answer) })),
)
</script>
