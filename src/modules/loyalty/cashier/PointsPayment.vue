<!-- src/modules/loyalty/cashier/PointsPayment.vue -->
<!-- الدفع بنقاط العضو داخل نافذة التحصيل، وموافقة المشرف عليه بنفس المكان -->
<template>
  <section
    class="space-y-3 rounded-2xl border border-points/40 bg-points/5 p-4"
    aria-label="الدفع بالنقاط"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p>
        <span class="block text-xs text-text-secondary">رصيد {{ member.name }}</span>
        <span class="text-lg font-bold text-points">{{ pointsText(member.points_balance) }}</span>
        <span class="mr-2 text-sm text-text-secondary">
          تساوي {{ formatCurrency(member.points_value) }}
        </span>
      </p>

      <button
        v-if="points.can_redeem && loyalty.pointsAmount === 0"
        type="button"
        :disabled="disabled"
        class="rounded-xl border border-points px-4 py-2 text-sm font-bold text-points transition-colors hover:bg-points/10 disabled:opacity-50"
        @click="useMaximum"
      >
        ادفع بالنقاط حتى {{ formatCurrency(points.max_amount) }}
      </button>
    </div>

    <p v-if="!points.can_redeem" class="text-sm text-text-secondary">
      لا يُدفع من هذه الفاتورة بالنقاط: أقل مبلغ {{ formatCurrency(points.min_amount) }}، والمتاح له
      {{ formatCurrency(points.max_amount) }}.
    </p>

    <div v-if="loyalty.pointsAmount > 0" class="animate-loyalty-enter space-y-3">
      <div class="flex flex-wrap items-end gap-3">
        <div class="min-w-[140px] flex-1 space-y-1.5">
          <label for="points-amount" class="block text-xs font-bold text-text-secondary">
            المدفوع بالنقاط
          </label>
          <input
            id="points-amount"
            ref="amountInput"
            v-model="amount"
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            dir="ltr"
            :disabled="disabled"
            class="h-11 w-full rounded-xl border border-surface-border bg-surface-card px-3 text-right text-lg font-bold text-points outline-none focus:border-points"
            @input="onAmountInput"
            @blur="amount = loyalty.pointsAmount"
          />
        </div>
        <button
          v-if="loyalty.pointsAmount < points.max_amount"
          type="button"
          :disabled="disabled"
          class="h-11 px-2 text-sm font-bold text-text-secondary underline-offset-4 hover:underline"
          @click="useMaximum"
        >
          الأقصى {{ formatCurrency(points.max_amount) }}
        </button>
        <button
          type="button"
          :disabled="disabled"
          class="h-11 px-2 text-sm font-bold text-text-secondary underline-offset-4 hover:text-danger hover:underline"
          @click="loyalty.setPointsAmount(0)"
        >
          إلغاء النقاط
        </button>
      </div>

      <p class="text-sm text-text-secondary">
        تُخصم
        <strong class="text-points">{{ pointsText(needed) }}</strong>
        ويبقى له
        <strong class="text-text-primary">{{ pointsText(member.points_balance - needed) }}</strong>
      </p>

      <p
        v-if="loyalty.pointsAmount < points.min_amount"
        class="text-sm font-bold"
        :class="TONES.notice"
      >
        {{ loyalty.pointsProblem }}
      </p>

      <!-- الموافقة: المشرف يختار اسمه ويكتب رمزه -->
      <div
        v-else-if="loyalty.needsApproval"
        class="animate-loyalty-enter space-y-3 border-t border-points/30 pt-3"
      >
        <p class="text-sm font-bold text-text-primary">
          يلزم موافقة مشرف على {{ formatCurrency(loyalty.pointsAmount) }}
        </p>
        <p v-if="approvers && approvers.length === 0" class="text-sm" :class="TONES.notice">
          لا يوجد مستخدم آخر له صلاحية الموافقة على الدفع بالنقاط.
        </p>
        <div v-else-if="approvers" class="flex flex-wrap gap-2">
          <button
            v-for="person in approvers"
            :key="person.id"
            type="button"
            :disabled="!person.has_pin || disabled"
            :aria-pressed="supervisorId === person.id"
            class="rounded-lg border px-3 py-2 text-sm font-bold text-text-primary transition-colors disabled:opacity-60"
            :class="
              supervisorId === person.id
                ? 'border-points bg-points/10'
                : 'border-surface-border bg-surface-card enabled:hover:border-points/70'
            "
            @click="chooseSupervisor(person.id)"
          >
            {{ person.name }}
            <span v-if="!person.has_pin" class="block text-xs font-normal text-text-muted">
              لم يضع رمزه بعد
            </span>
          </button>
        </div>
        <p v-else-if="!generalError" class="text-sm text-text-secondary" role="status">
          جارٍ جلب المشرفين...
        </p>
        <p v-if="hasMissingPin" class="text-xs text-text-secondary">
          يضع المشرف رمزه من: المبيعات ← ولاء العملاء ← رمز الموافقة.
        </p>
        <AppFieldError :message="errors.supervisor_id" />

        <div v-if="supervisorId" class="flex items-start gap-2">
          <div class="flex-1">
            <input
              ref="pinInput"
              v-model="pin"
              type="password"
              inputmode="numeric"
              maxlength="8"
              dir="ltr"
              autocomplete="one-time-code"
              aria-label="رمز المشرف"
              placeholder="رمز المشرف"
              :disabled="disabled || approving"
              class="h-11 w-full rounded-xl border border-surface-border bg-surface-card px-3 text-center text-lg font-bold tracking-widest text-text-primary outline-none focus:border-points"
              @keydown.enter.prevent.stop="approve"
            />
            <AppFieldError :message="errors.pin || generalError" />
          </div>
          <button
            type="button"
            :disabled="!canApprove"
            class="h-11 rounded-xl border border-points px-5 text-sm font-bold text-points transition-colors hover:bg-points/10 disabled:opacity-50"
            @click="approve"
          >
            {{ approving ? 'جارٍ التحقق...' : 'موافقة' }}
          </button>
        </div>
        <AppFieldError v-else :message="generalError" />
      </div>

      <p
        v-else-if="points.approval_required && loyalty.isApproved"
        class="animate-loyalty-seal flex w-fit items-center gap-2 text-sm font-bold"
        :class="TONES.saving"
      >
        <CheckBadgeIcon class="h-6 w-6" />
        وافق {{ loyalty.approval.supervisorName }}
        <span class="text-xs font-normal text-text-secondary"> صالحة {{ timeLeft }} </span>
      </p>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { CheckBadgeIcon } from '@heroicons/vue/24/solid'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { TONES, pointsText } from '@/modules/loyalty/format'
import service from '@/modules/loyalty/services/loyalty.service'
import { formatCurrency } from '@/utils/formatters'

const props = defineProps({
  loyalty: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const { errors, generalError, clearErrors, showErrors } = useFormErrors(['pin', 'supervisor_id'])

const member = computed(() => props.loyalty.member)
const points = computed(() => props.loyalty.points)
const needed = computed(() => props.loyalty.pointsAmount / points.value.point_value)

// =========================================================
// المبلغ
// =========================================================
const amount = ref(props.loyalty.pointsAmount)
const amountInput = ref(null)

watch(
  () => props.loyalty.pointsAmount,
  (value) => {
    if (Number(amount.value) !== value) amount.value = value
  },
)

const useMaximum = async () => {
  props.loyalty.setPointsAmount(points.value.max_amount)
  await nextTick()
  amountInput.value?.focus()
  amountInput.value?.select()
}

const onAmountInput = () => {
  // الحقل الفارغ أثناء الكتابة لا يغلق النقاط
  if (!(Number(amount.value) > 0)) return
  props.loyalty.setPointsAmount(amount.value)
  if (Number(amount.value) > props.loyalty.pointsAmount) amount.value = props.loyalty.pointsAmount
}

// =========================================================
// الموافقة
// =========================================================
const approvers = ref(null)
const supervisorId = ref(null)
const pin = ref('')
const pinInput = ref(null)
const approving = ref(false)

const hasMissingPin = computed(() => (approvers.value || []).some((person) => !person.has_pin))
const canApprove = computed(
  () =>
    supervisorId.value &&
    pin.value.length >= 4 &&
    !approving.value &&
    !props.disabled &&
    !props.loyalty.isUpdating,
)

const timeLeft = computed(() => {
  const seconds = props.loyalty.approvalSeconds
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
})

const loadApprovers = async () => {
  try {
    const { data } = await service.approvers()
    approvers.value = data.data
    const ready = approvers.value.filter((person) => person.has_pin)
    if (ready.length === 1) supervisorId.value = ready[0].id
  } catch (error) {
    showErrors(error, 'تعذر جلب المشرفين.')
  }
}

watch(
  () => props.loyalty.needsApproval,
  (needs) => {
    if (needs) loadApprovers()
  },
  { immediate: true },
)

const chooseSupervisor = async (id) => {
  supervisorId.value = id
  pin.value = ''
  clearErrors()
  await nextTick()
  pinInput.value?.focus()
}

const approve = async () => {
  if (!canApprove.value) return
  clearErrors()
  approving.value = true
  try {
    const supervisor = approvers.value.find((person) => person.id === supervisorId.value)
    await props.loyalty.approve(supervisor, pin.value)
  } catch (error) {
    showErrors(error, 'تعذرت الموافقة.')
    await nextTick()
    pinInput.value?.focus()
  } finally {
    approving.value = false
    pin.value = ''
  }
}
</script>
