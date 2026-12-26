<!-- src/modules/shareholding/views/requests/components/DecisionForm.vue -->
<!-- تسجيل قرار: موافقة أو رفض أو تسوية أسهم المفصول -->
<template>
  <form
    class="space-y-4 rounded-xl border border-surface-border bg-surface-ground p-4"
    @submit.prevent="save"
  >
    <p class="text-sm font-bold text-text-primary">{{ consequence }}</p>

    <template v-if="action === 'reject'">
      <div>
        <AppTextarea id="decision-notes" v-model="form.decision_notes" label="سبب الرفض" rows="2" />
        <AppFieldError :message="errors.decision_notes" />
      </div>
    </template>

    <template v-else>
      <div v-if="asksForAmount">
        <AppCurrencyInput
          id="decision-amount"
          v-model="form.settlement_amount"
          label="كم يُرد له؟"
        />
        <AppFieldError :message="errors.settlement_amount" />
        <p class="mt-1 text-xs text-text-muted">
          دفع {{ formatCurrency(paidCapital) }}، ولا يُرد أكثر منها.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <AppInput id="decision-ref" v-model="form.decision_ref" label="رقم القرار" />
          <AppFieldError :message="errors.decision_ref" />
        </div>
        <div>
          <AppInput
            id="decision-date"
            v-model="form.decision_date"
            type="date"
            label="تاريخ القرار"
          />
          <AppFieldError :message="errors.decision_date" />
        </div>
        <div>
          <AppInput
            id="decision-effective"
            v-model="form.effective_date"
            type="date"
            label="يسري من"
          />
          <AppFieldError :message="errors.effective_date" />
        </div>
      </div>
    </template>

    <AppFieldError :message="generalError" />

    <div class="flex justify-end gap-3">
      <AppButton type="button" variant="secondary" :disabled="saving" @click="$emit('close')">
        رجوع
      </AppButton>
      <AppButton type="submit" :disabled="saving || !canSave">
        {{ saving ? 'جارٍ الحفظ...' : LABELS[action] }}
      </AppButton>
    </div>
  </form>
</template>

<script setup>
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { sharesText } from '@/modules/shareholding/shares'
import { formatCurrency } from '@/utils/formatters'
import { todayString } from '@/utils/dates'
import service from '@/modules/shareholding/services/shareholding.service'

const LABELS = { approve: 'تأكيد الموافقة', reject: 'تأكيد الرفض', settle: 'تأكيد التسوية' }

const props = defineProps({
  request: { type: Object, required: true },
  action: { type: String, required: true }, // approve | reject | settle
  paidCapital: { type: Number, required: true },
})

const emit = defineEmits(['close', 'done'])

// التنازل لا مبلغ فيه، والفصل مبلغه في قرار التسوية لا في قرار الفصل
const asksForAmount = computed(
  () => props.action === 'settle' || ['resignation', 'death'].includes(props.request.type),
)

const form = ref({
  decision_ref: '',
  decision_date: todayString(),
  effective_date: todayString(),
  settlement_amount: props.action === 'settle' ? null : props.paidCapital,
  decision_notes: '',
})
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(Object.keys(form.value))

const consequence = computed(() => {
  const r = props.request
  if (props.action === 'reject') return 'لن يتغير شيء في أسهمه.'
  if (props.action === 'settle') return 'تنتهي عضويته، وما لا يُرد له يذهب للاحتياطي.'
  if (r.type === 'transfer') {
    return `تنتقل ${sharesText(r.shares_count)} من ${r.member_name} إلى ${r.to_member_name}.`
  }
  if (r.type === 'expulsion') return 'يُوقف العضو الآن، وأسهمه تبقى حتى يصدر قرار تسويتها.'
  return 'تنتهي عضويته ويُسجَّل ما يُرد له، ثم يُصرف من هنا.'
})

const canSave = computed(() =>
  props.action === 'reject'
    ? form.value.decision_notes.trim()
    : form.value.decision_ref.trim() &&
      (!asksForAmount.value ||
        (form.value.settlement_amount !== null && form.value.settlement_amount !== '')),
)

const save = async () => {
  if (saving.value || !canSave.value) return

  clearErrors()
  saving.value = true
  try {
    const payload =
      props.action === 'reject'
        ? { decision_notes: form.value.decision_notes }
        : {
            decision_ref: form.value.decision_ref,
            decision_date: form.value.decision_date,
            effective_date: form.value.effective_date,
            ...(asksForAmount.value
              ? { settlement_amount: Number(form.value.settlement_amount) }
              : {}),
          }
    const { data } = await service.decideRequest(props.request.id, props.action, payload)
    emit('done', data.message)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
