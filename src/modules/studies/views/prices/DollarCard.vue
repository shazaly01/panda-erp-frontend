<!-- src/modules/studies/views/prices/DollarCard.vue -->
<!-- سعر الدولار: الأسعار التي تتبعه تُقدَّر من جديد بعد كل تسجيل -->
<template>
  <div class="rounded-xl border border-surface-border bg-surface-section p-4">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="text-xs font-semibold text-text-muted">الدولار اليوم</p>
        <p v-if="latest" class="mt-1 text-xl font-bold text-text-primary">
          {{ formatCurrency(latest.rate) }}
          <span class="text-xs font-semibold" :class="isOld ? 'text-warning' : 'text-text-muted'">
            سُجّل {{ ageText(age) }}
          </span>
        </p>
        <p v-else class="mt-1 text-sm font-bold text-warning">
          {{ loading ? 'جارٍ التحميل...' : 'لم يُسجّل بعد. سجّله قبل أسعار البنود التي تتبعه.' }}
        </p>
        <button
          v-if="rates.length"
          type="button"
          class="mt-1 text-xs font-bold text-primary hover:underline"
          @click="isHistoryOpen = true"
        >
          السجل
        </button>
      </div>

      <form
        v-if="canManage"
        class="flex w-full items-start gap-2 sm:w-auto"
        @submit.prevent="record"
      >
        <div class="flex-1 sm:w-44">
          <AppCurrencyInput
            id="dollar-rate"
            v-model="rate"
            placeholder="سعر اليوم"
            input-class="placeholder:font-sans"
          />
          <AppFieldError :message="problem" />
        </div>
        <AppButton type="submit" size="sm" class="h-[42px]" :disabled="saving || !Number(rate)">
          {{ saving ? 'جارٍ الحفظ...' : 'سجّل' }}
        </AppButton>
      </form>
    </div>

    <AppDialog v-model="isHistoryOpen" title="سجل الدولار" size="lg">
      <div class="space-y-4" dir="rtl">
        <form
          v-if="canManage"
          class="grid grid-cols-1 items-end gap-3 sm:grid-cols-3"
          @submit.prevent="recordPast"
        >
          <AppCurrencyInput id="past-rate" v-model="past.rate" label="سعر سابق" />
          <AppInput id="past-date" v-model="past.rate_date" type="date" label="تاريخه" />
          <AppButton
            type="submit"
            variant="secondary"
            class="h-[42px]"
            :disabled="saving || !Number(past.rate) || !past.rate_date"
          >
            إضافة
          </AppButton>
        </form>
        <AppFieldError :message="pastProblem" />
        <ul class="divide-y divide-surface-border rounded-lg border border-surface-border">
          <li
            v-for="row in rates"
            :key="row.id"
            class="flex items-center justify-between gap-4 px-4 py-2.5 text-sm"
          >
            <span class="text-text-secondary">{{ formatDate(row.rate_date) }}</span>
            <span class="font-bold text-text-primary">{{ formatCurrency(row.rate) }}</span>
            <button
              v-if="canManage"
              type="button"
              class="text-xs font-bold text-danger hover:underline disabled:opacity-50"
              :disabled="saving"
              @click="deleting = row"
            >
              حذف
            </button>
          </li>
        </ul>
      </div>
    </AppDialog>

    <ConfirmDialog
      v-if="deleting"
      title="حذف سعر الدولار"
      :message="`حذف ${formatCurrency(deleting.rate)} بتاريخ ${formatDate(deleting.rate_date)}؟ الأسعار التي تتبع الدولار ستُقدَّر من جديد.`"
      :action="() => service.removeDollar(deleting.id)"
      @close="deleting = null"
      @done="finishDelete"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import ConfirmDialog from '@/modules/studies/components/ConfirmDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { todayString } from '@/utils/dates'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { ageText } from '@/modules/studies/format'
import service from '@/modules/studies/services/prices.service'

const OLD_AFTER_DAYS = 7
const DAY = 24 * 60 * 60 * 1000

defineProps({ canManage: { type: Boolean, default: false } })
const emit = defineEmits(['changed'])

const toast = useToast()
const rates = ref([])
const loading = ref(true)
const saving = ref(false)
const rate = ref(null)
const problem = ref('')
const past = reactive({ rate: null, rate_date: '' })
const pastProblem = ref('')
const isHistoryOpen = ref(false)
const deleting = ref(null)

const latest = computed(() => rates.value[0] || null)
const age = computed(() =>
  Math.round((new Date(todayString()) - new Date(latest.value.rate_date)) / DAY),
)
const isOld = computed(() => age.value > OLD_AFTER_DAYS)

const load = async () => {
  try {
    rates.value = (await service.dollarRates()).data.data
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل سعر الدولار.'))
  } finally {
    loading.value = false
  }
}
onMounted(load)

const send = async (request, onError) => {
  if (saving.value) return false
  saving.value = true
  try {
    const { data } = await request()
    toast.success(data.message)
    await load()
    emit('changed')
    return true
  } catch (error) {
    onError(errorMessage(error))
    return false
  } finally {
    saving.value = false
  }
}

const record = async () => {
  if (!Number(rate.value)) return
  problem.value = ''
  const isSaved = await send(
    () => service.recordDollar({ rate: rate.value, rate_date: todayString() }),
    (message) => (problem.value = message),
  )
  if (isSaved) rate.value = null
}

const recordPast = async () => {
  if (!Number(past.rate) || !past.rate_date) return
  pastProblem.value = ''
  const isSaved = await send(
    () => service.recordDollar({ ...past }),
    (message) => (pastProblem.value = message),
  )
  if (isSaved) Object.assign(past, { rate: null, rate_date: '' })
}

const finishDelete = async () => {
  deleting.value = null
  await load()
  emit('changed')
}
</script>
