<!-- src/modules/studies/views/studies/ScenariosTab.vue -->
<!-- ماذا يحصل في كل احتمال. الأرباح يحسبها الخادم وتظهر في المراجعة -->
<template>
  <div class="space-y-4">
    <p class="text-sm text-text-secondary">
      قل الحقيقة كاملة: القارئ يثق في الدراسة التي تريه الخسارة قبل الربح.
    </p>
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section
        v-for="scenario in SCENARIOS"
        :key="scenario.type"
        class="rounded-xl border border-surface-border border-t-4 bg-surface-section p-4"
        :class="BORDERS[scenario.tone]"
      >
        <h3 class="text-base font-bold text-text-primary">{{ scenario.label }}</h3>
        <p class="mb-3 text-xs text-text-muted">{{ scenario.hint }}</p>

        <div class="space-y-3">
          <div>
            <AppCurrencyInput
              :id="`loss-${scenario.type}`"
              v-model="rowOf(scenario).output_loss_percent"
              label="كم يضيع من الإنتاج؟"
              symbol="%"
            />
            <AppFieldError :message="rowOf(scenario).errors.output_loss_percent" />
          </div>
          <div
            v-if="scenario.type !== 'expected'"
            class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"
          >
            <ChangePercent
              :id="`sale-${scenario.type}`"
              v-model="rowOf(scenario).sale_price_percent"
              label="سعر البيع"
              :starts-down="scenario.type !== 'good'"
              :error="rowOf(scenario).errors.sale_price_percent"
            />
            <ChangePercent
              :id="`cost-${scenario.type}`"
              v-model="rowOf(scenario).cost_percent"
              label="تكلفة التشغيل"
              :starts-down="scenario.type === 'good'"
              :error="rowOf(scenario).errors.cost_percent"
            />
          </div>
          <AppInput
            :id="`scenario-note-${scenario.type}`"
            v-model="rowOf(scenario).note"
            label="ما الذي يسببه؟"
            :placeholder="NOTES[scenario.type]"
          />
          <AppFieldError :message="rowOf(scenario).errors.note" />
          <p class="rounded-lg bg-surface-ground px-3 py-2 text-xs text-text-secondary">
            {{ sentence(scenario) }}
          </p>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import ChangePercent from '@/modules/studies/components/ChangePercent.vue'
import { SCENARIOS, formatNumber } from '@/modules/studies/format'

const BORDERS = {
  success: 'border-t-success',
  info: 'border-t-info',
  warning: 'border-t-warning',
  danger: 'border-t-danger',
}
const NOTES = {
  good: 'مثال: موسم طلب عالٍ',
  expected: 'مثال: نفوق عادي وأسعار ثابتة',
  bad: 'مثال: مرض خفيف ونزول السعر',
  disaster: 'مثال: مرض قضى على القطيع',
}

const form = defineModel('form', { type: Object, required: true })
const rowOf = (scenario) => form.value.scenarios[scenario.type]

const change = (name, percent) =>
  percent > 0 ? `${name} زاد ${percent}%` : percent < 0 ? `${name} نزل ${-percent}%` : ''

const sentence = (scenario) => {
  const row = rowOf(scenario)
  if (row.output_loss_percent === '' || row.output_loss_percent === null) {
    return 'اكتب نسبة الضائع، ولو صفر.'
  }
  const sold = 100 - Number(row.output_loss_percent)
  if (!(sold >= 0 && sold <= 100)) return 'الضائع بين 0 و100%.'
  const parts = [`يُباع ${formatNumber(sold)}% من الإنتاج`]
  if (scenario.type === 'expected') parts.push('والأسعار كما هي اليوم')
  else {
    parts.push(
      change('والسعر', Number(row.sale_price_percent)),
      change('وصرف التشغيل', Number(row.cost_percent)),
    )
  }
  return `${parts.filter(Boolean).join('، ')}.`
}
</script>
