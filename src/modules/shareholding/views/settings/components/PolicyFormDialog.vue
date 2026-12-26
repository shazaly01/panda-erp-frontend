<!-- src/modules/shareholding/views/settings/components/PolicyFormDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    title="نسب توزيع الأرباح"
    size="2xl"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <p v-if="!form.name" class="py-10 text-center text-text-muted">
      {{ loadError || 'جارٍ التحميل...' }}
    </p>
    <form v-else id="policy-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <AppSegmented
        v-if="!policy && templates.length > 1"
        v-model="templateKey"
        :options="templates.map((item) => ({ value: item.key, label: item.name }))"
      />

      <div class="space-y-2">
        <div v-for="(line, index) in lines" :key="line.key">
          <div class="flex items-end gap-2">
            <AppInput
              :id="`policy-name-${index}`"
              v-model="line.name"
              class="flex-1"
              :label="index === 0 ? 'البند' : ''"
            />
            <AppInput
              :id="`policy-percent-${index}`"
              v-model="line.percent"
              class="w-24"
              type="number"
              min="0"
              max="100"
              step="0.01"
              :label="index === 0 ? 'النسبة %' : ''"
            />
            <button
              type="button"
              class="h-[42px] px-2 text-xs font-bold text-danger hover:underline"
              @click="lines.splice(index, 1)"
            >
              إزالة
            </button>
          </div>
          <AppFieldError
            :message="
              errors[`lines.${index}.name`] ||
              errors[`lines.${index}.percent`] ||
              errors[`lines.${index}.account_id`]
            "
          />
        </div>
        <button
          type="button"
          class="text-sm font-bold text-primary hover:underline"
          @click="addLine"
        >
          + بند جديد
        </button>
      </div>

      <p
        class="rounded-lg bg-surface-ground px-4 py-3 text-base font-bold"
        :class="remainder < 0 ? 'text-danger' : 'text-text-primary'"
      >
        {{ remainder < 0 ? 'مجموع البنود أكبر من 100%' : `الباقي: ${remainder}%` }}
      </p>

      <div>
        <AppInput
          id="policy-members"
          v-model="form.members_percent"
          type="number"
          min="0"
          max="100"
          step="0.01"
          label="كم من هذا الباقي يُوزع على المساهمين؟ %"
        />
        <AppFieldError :message="errors.members_percent" />
        <p v-if="Number(form.members_percent) < 100" class="mt-1 text-xs text-text-muted">
          ما لا يُوزع يذهب للاحتياطي العام.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <AppInput id="policy-ref" v-model="form.decision_ref" label="رقم القرار" />
          <AppFieldError :message="errors.decision_ref" />
        </div>
        <div>
          <AppInput
            id="policy-from"
            v-model="form.effective_from"
            type="date"
            label="تسري من تاريخ"
          />
          <AppFieldError :message="errors.effective_from" />
        </div>
      </div>
      <p class="text-xs text-text-muted">
        تُطبق على كل سنة مالية تنتهي بعد هذا التاريخ. فإذا أردتها لسنة انتهت فاكتب تاريخاً قبل
        نهايتها.
      </p>
      <AppFieldError :message="generalError" />
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="policy-form" :disabled="saving || !canSave">
        {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { todayString } from '@/utils/dates'
import service from '@/modules/shareholding/services/shareholding.service'

const props = defineProps({
  // النسب الحالية تُعرض للتعديل، وتُحفظ كقرار جديد
  policy: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const templates = ref([])
const templateKey = ref(null)
const lines = ref([])
const form = ref({
  name: '',
  members_percent: 100,
  decision_ref: '',
  effective_from: todayString(),
})
const saving = ref(false)
const loadError = ref('')
let nextKey = 0

const lineFields = Array.from({ length: 30 }, (_, i) =>
  ['name', 'percent', 'account_id'].map((field) => `lines.${i}.${field}`),
).flat()
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'members_percent',
  'decision_ref',
  'effective_from',
  ...lineFields,
])

const startFrom = (source) => {
  form.value.name = source.name
  form.value.members_percent = source.members_percent
  lines.value = source.lines.map(({ name, type, percent, account_id }) => ({
    key: nextKey++,
    name,
    type,
    percent,
    account_id,
  }))
}

watch(templateKey, (key) => startFrom(templates.value.find((item) => item.key === key)))

onMounted(async () => {
  if (props.policy) {
    startFrom(props.policy)
    return
  }
  try {
    const { data } = await service.policyTemplates()
    templates.value = data.data
    templateKey.value = data.data[0]?.key || null
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل النسب الجاهزة.')
  }
})

// حساب البند الجديد يُنشأ تلقائياً عند الحفظ
const addLine = () =>
  lines.value.push({ key: nextKey++, name: '', type: 'fund', percent: '', account_id: null })

const remainder = computed(() => {
  const cents = lines.value.reduce((sum, line) => sum + Math.round(Number(line.percent) * 100), 0)
  return (10000 - cents) / 100
})

const canSave = computed(
  () =>
    form.value.name &&
    remainder.value >= 0 &&
    form.value.decision_ref.trim() &&
    lines.value.every((line) => line.name.trim() && Number(line.percent) > 0),
)

const save = async () => {
  if (saving.value || !canSave.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.createPolicy({
      ...form.value,
      members_percent: Number(form.value.members_percent) || 0,
      lines: lines.value.map(({ name, type, percent, account_id }) => ({
        name,
        type,
        percent: Number(percent),
        account_id,
      })),
    })
    toast.success(data.message)
    emit('saved')
    emit('close')
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
