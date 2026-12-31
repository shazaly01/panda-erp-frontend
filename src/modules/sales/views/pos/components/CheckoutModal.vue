<!-- src/modules/sales/views/pos/components/CheckoutModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    title="تحصيل وإغلاق الفاتورة"
    size="lg"
    border-color="border-primary"
    :loading="isSubmitting"
    @update:model-value="handleClose"
  >
    <form class="space-y-5" dir="rtl" @submit.prevent="submitCheckout">
      <!-- 1. ملخص الإجمالي المطلوب وبيانات الطلب -->
      <div
        class="rounded-2xl p-4 bg-primary/10 border border-primary/35 flex flex-wrap items-center justify-between gap-3"
      >
        <div class="space-y-1">
          <div class="text-xs font-bold text-primary">الإجمالي المستحق للتحصيل</div>
          <div class="flex items-center gap-2 flex-wrap text-[11px] text-text-secondary">
            <span
              >عدد البنود:
              <strong class="font-mono text-text-primary">{{ itemsCount }}</strong></span
            >
            <span v-if="tableLabel"
              >• طاولة: <strong class="text-text-primary">{{ tableLabel }}</strong></span
            >
            <span v-if="customerLabel"
              >• العميل: <strong class="text-text-primary">{{ customerLabel }}</strong></span
            >
          </div>
        </div>

        <div
          v-if="isCalculating"
          class="text-xl font-black text-primary animate-pulse"
          role="status"
        >
          {{ CALCULATING }}
        </div>
        <div v-else class="text-3xl font-mono font-black text-primary tracking-tight">
          {{ formatCurrency(grandTotal) }}
        </div>

        <!-- ما يبقى للتحصيل بعد النقاط -->
        <div
          v-if="pointsAmount > 0"
          class="animate-loyalty-enter flex w-full flex-wrap items-center justify-between gap-2 border-t border-primary/25 pt-3 text-sm"
        >
          <span class="text-text-secondary">
            بالنقاط
            <strong class="font-mono text-points">− {{ formatCurrency(pointsAmount) }}</strong>
          </span>
          <span class="text-text-secondary">
            يبقى للتحصيل
            <strong class="font-mono text-xl text-primary">{{ formatCurrency(payable) }}</strong>
          </span>
        </div>
      </div>

      <PointsPayment
        v-if="loyalty?.isEnabled && loyalty.points && loyalty.member.points_balance > 0"
        :loyalty="loyalty"
        :disabled="isSubmitting"
      />

      <!-- 2. اختيار طريقة التحصيل بضغطة واحدة -->
      <div v-if="!isPaidByPoints" class="space-y-2">
        <div class="flex items-center justify-between">
          <label class="text-xs font-extrabold text-text-secondary">طريقة الدفع</label>
          <span class="text-[11px] text-text-muted">اضغط Enter للتأكيد الفوري</span>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            v-for="mode in paymentModes"
            :key="mode.value"
            type="button"
            :aria-pressed="selectedMode === mode.value"
            :disabled="isSubmitting"
            class="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer disabled:opacity-50"
            :class="
              selectedMode === mode.value
                ? 'border-primary bg-primary text-white shadow-sm'
                : 'border-surface-border bg-surface-card text-text-secondary hover:border-primary/60 hover:text-text-primary'
            "
            @click="selectMode(mode.value)"
          >
            <component :is="mode.icon" class="w-5 h-5" />
            <span>{{ mode.label }}</span>
          </button>
        </div>

        <!-- خيار البيع الآجل (على الحساب) -->
        <div class="flex justify-end pt-0.5">
          <button
            type="button"
            :disabled="isSubmitting"
            class="text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
            :class="
              selectedMode === 'credit'
                ? 'text-amber-600 dark:text-amber-400 underline'
                : 'text-text-muted hover:text-primary'
            "
            @click="selectMode('credit')"
          >
            <ClockIcon class="w-3.5 h-3.5" />
            <span>{{
              selectedMode === 'credit'
                ? 'محدد: تسجيل كامل المبلغ آجل على حساب العميل'
                : 'تسجيل آجل على حساب العميل'
            }}</span>
          </button>
        </div>
      </div>

      <!-- 3. تفاصيل الدفع النقدي الكامل (حقل المستلم + فئات سريعة + الباقي للعميل) -->
      <p
        v-if="isPaidByPoints"
        class="animate-loyalty-enter text-center text-sm font-bold text-points"
      >
        تُدفع الفاتورة كلها بالنقاط، ولا يُحصَّل من العميل شيء.
      </p>
      <div
        v-else-if="selectedMode === 'cash'"
        class="rounded-2xl border border-surface-border bg-surface-ground/60 p-4 space-y-4"
      >
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div class="space-y-1.5">
            <label for="pos-cash-received" class="block text-xs font-bold text-text-secondary">
              المبلغ المستلم نقداً من العميل
            </label>
            <input
              id="pos-cash-received"
              ref="cashReceivedInputRef"
              v-model.number="cashReceived"
              type="number"
              min="0"
              step="0.01"
              inputmode="decimal"
              dir="ltr"
              :disabled="isSubmitting"
              class="w-full h-12 px-4 rounded-xl bg-surface-card border border-surface-border text-xl font-mono font-black text-right text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25"
              @input="isCashTyped = $event.target.value !== ''"
            />
          </div>

          <!-- عرض الباقي للعميل أو المبلغ الناقص -->
          <div
            v-if="isTotalPending"
            class="rounded-xl p-3 border border-surface-border bg-surface-card flex flex-col justify-center min-h-[74px]"
          >
            <span class="text-[11px] font-bold text-text-secondary">الباقي للعميل (الصرف):</span>
            <span class="text-sm font-bold text-text-muted mt-0.5">يظهر بعد حساب الإجمالي</span>
          </div>
          <div
            v-else
            class="rounded-xl p-3 border flex flex-col justify-center min-h-[74px]"
            :class="
              cashShortfall > 0
                ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-500/35'
                : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-500/35'
            "
          >
            <template v-if="cashShortfall > 0">
              <span class="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                المبلغ المستلم أقل من الإجمالي بمقدار:
              </span>
              <span class="text-xl font-mono font-black text-rose-700 dark:text-rose-300 mt-0.5">
                {{ formatCurrency(cashShortfall) }}
              </span>
            </template>
            <template v-else>
              <span class="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                الباقي للعميل (الصرف):
              </span>
              <span
                class="text-2xl font-mono font-black text-emerald-700 dark:text-emerald-300 mt-0.5"
              >
                {{ formatCurrency(changeDue) }}
              </span>
            </template>
          </div>
        </div>

        <!-- أزرار فئات نقدية سريعة -->
        <div class="space-y-1.5">
          <span class="text-[11px] font-bold text-text-muted">اختيار سريع للمبلغ المستلم:</span>
          <div
            class="flex flex-wrap items-center gap-2"
            :class="{ 'min-h-[68px]': isTotalPending }"
          >
            <button
              v-for="preset in quickCashPresets"
              :key="preset.label"
              type="button"
              :disabled="isSubmitting"
              class="px-3 py-1.5 rounded-lg border border-surface-border bg-surface-card hover:border-primary hover:text-primary text-xs font-mono font-extrabold text-text-primary transition-colors cursor-pointer"
              @click="selectPreset(preset.value)"
            >
              {{ preset.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- 4. تفاصيل البطاقة / التحويل البنكي الكامل -->
      <div
        v-else-if="selectedMode === 'card' || selectedMode === 'bank_transfer'"
        class="rounded-2xl border border-surface-border bg-surface-ground/60 p-4 space-y-3"
      >
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-text-secondary">
            {{
              selectedMode === 'card'
                ? 'المبلغ المحصّل عبر البطاقة / الشبكة:'
                : 'المبلغ المحوّل بنكياً:'
            }}
          </span>
          <span class="font-mono font-black text-base text-primary">{{ payableText }}</span>
        </div>

        <div class="space-y-1.5">
          <label for="pos-tx-ref" class="block text-xs font-bold text-text-secondary">
            رقم المرجع / الإيصال البنكي (اختياري)
          </label>
          <input
            id="pos-tx-ref"
            ref="txRefInputRef"
            v-model="transactionReference"
            type="text"
            maxlength="100"
            dir="ltr"
            :disabled="isSubmitting"
            placeholder="مثال: TRX-948271 أو آخر 4 أرقام للعملية..."
            class="w-full h-10 px-3.5 rounded-xl bg-surface-card border border-surface-border text-sm font-mono text-right text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      <!-- 5. تفاصيل الدفع المقسّم (نقدي + بطاقة أو تحويل بنكي) -->
      <div
        v-else-if="selectedMode === 'split'"
        class="rounded-2xl border border-surface-border bg-surface-ground/60 p-4 space-y-4"
      >
        <!-- اختيار القناة البنكية الثانية -->
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="text-xs font-bold text-text-secondary">نوع الجزء البنكي:</span>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              :disabled="isSubmitting"
              class="px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
              :class="
                splitBankMethod === 'card'
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-surface-border bg-surface-card text-text-secondary'
              "
              @click="splitBankMethod = 'card'"
            >
              بطاقة / شبكة
            </button>
            <button
              type="button"
              :disabled="isSubmitting"
              class="px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
              :class="
                splitBankMethod === 'bank_transfer'
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-surface-border bg-surface-card text-text-secondary'
              "
              @click="splitBankMethod = 'bank_transfer'"
            >
              تحويل بنكي
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <!-- الجزء النقدي -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label for="pos-split-cash" class="text-xs font-bold text-text-secondary">
                المبلغ النقدي
              </label>
              <button
                type="button"
                class="text-[11px] font-bold text-primary hover:underline cursor-pointer disabled:opacity-50"
                :disabled="isTotalPending"
                @click="fillRemainingToCash"
              >
                تعبئة المتبقي
              </button>
            </div>
            <input
              id="pos-split-cash"
              ref="splitCashInputRef"
              v-model.number="splitCashAmount"
              type="number"
              min="0"
              step="0.01"
              inputmode="decimal"
              dir="ltr"
              :disabled="isSubmitting"
              class="w-full h-11 px-3 rounded-xl bg-surface-card border border-surface-border text-base font-mono font-black text-right text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              @input="onSplitCashInput"
            />
          </div>

          <!-- الجزء البنكي -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label for="pos-split-bank" class="text-xs font-bold text-text-secondary">
                {{ splitBankMethod === 'card' ? 'مبلغ البطاقة / الشبكة' : 'مبلغ التحويل البنكي' }}
              </label>
              <button
                type="button"
                class="text-[11px] font-bold text-primary hover:underline cursor-pointer disabled:opacity-50"
                :disabled="isTotalPending"
                @click="fillRemainingToBank"
              >
                تعبئة المتبقي
              </button>
            </div>
            <input
              id="pos-split-bank"
              v-model.number="splitBankAmount"
              type="number"
              min="0"
              step="0.01"
              inputmode="decimal"
              dir="ltr"
              :disabled="isSubmitting"
              class="w-full h-11 px-3 rounded-xl bg-surface-card border border-surface-border text-base font-mono font-black text-right text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <!-- رقم المرجع البنكي للجزء البنكي -->
        <div class="space-y-1.5">
          <label for="pos-split-ref" class="block text-xs font-bold text-text-secondary">
            رقم المرجع البنكي (اختياري)
          </label>
          <input
            id="pos-split-ref"
            v-model="transactionReference"
            type="text"
            maxlength="100"
            dir="ltr"
            :disabled="isSubmitting"
            placeholder="رقم عملية الشبكة أو التحويل..."
            class="w-full h-10 px-3.5 rounded-xl bg-surface-card border border-surface-border text-xs font-mono text-right text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
          />
        </div>

        <!-- شريط مطابقة التقسيم -->
        <div
          v-if="!isTotalPending"
          class="rounded-xl px-3.5 py-2.5 border text-xs flex flex-wrap items-center justify-between gap-2"
          :class="
            splitExceedsTotal
              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-300'
              : splitRemaining > 0
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-500/40 text-amber-800 dark:text-amber-300'
                : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
          "
        >
          <span>
            مجموع المدفوع:
            <strong class="font-mono font-black">{{ formatCurrency(splitTotalPaid) }}</strong>
          </span>
          <span v-if="splitExceedsTotal" class="font-bold">
            تجاوز الإجمالي بمقدار {{ formatCurrency(splitTotalPaid - payable) }}
          </span>
          <span v-else-if="splitRemaining > 0" class="font-bold">
            المتبقي آجل على العميل: {{ formatCurrency(splitRemaining) }}
          </span>
          <span v-else class="font-bold">مطابق تماماً للإجمالي ✓</span>
        </div>
      </div>

      <!-- 6. تفاصيل الدفع الآجل الكامل -->
      <div
        v-else-if="selectedMode === 'credit'"
        class="rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/25 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-1"
      >
        <div class="font-extrabold">سيتم ترحيل الفاتورة بدون دفعة نقدية (آجل بالكامل)</div>
        <p class="leading-relaxed opacity-90">
          سيُقيّد المبلغ الكامل (<strong class="font-mono">{{ payableText }}</strong
          >) على حساب العميل: <strong>{{ customerLabel || 'العميل الافتراضي' }}</strong
          >.
        </p>
      </div>

      <p
        v-if="loyalty?.quoteError"
        class="text-sm font-bold text-amber-800 dark:text-amber-300"
        role="alert"
      >
        {{ loyalty.quoteError }}
        <button
          type="button"
          class="mr-2 text-primary underline underline-offset-4"
          @click="loyalty.requote()"
        >
          إعادة المحاولة
        </button>
      </p>
      <p v-else-if="earnText" class="text-sm text-text-secondary">{{ earnText }}</p>

      <!-- رسالة خطأ فورية إن وجدت -->
      <div
        v-if="validationErrorMessage"
        class="rounded-xl px-3.5 py-2.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/35 text-xs font-bold text-rose-700 dark:text-rose-300"
      >
        {{ validationErrorMessage }}
      </div>
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="isSubmitting" @click="handleClose">
        إلغاء (Esc)
      </AppButton>
      <AppButton :disabled="!canConfirm" class="min-w-[180px]" @click="submitCheckout">
        <span class="inline-flex items-center justify-center gap-2">
          <ArrowPathIcon v-if="isSubmitting" class="w-4 h-4 animate-spin" />
          <CheckCircleIcon v-else class="w-4 h-4" />
          <span v-if="isCalculating">{{ CALCULATING }}</span>
          <span v-else>{{
            isSubmitting ? 'جاري الترحيل...' : 'تأكيد التحصيل وإصدار الفاتورة ↵'
          }}</span>
        </span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import {
  ArrowPathIcon,
  ArrowsRightLeftIcon,
  BanknotesIcon,
  BuildingLibraryIcon,
  CheckCircleIcon,
  ClockIcon,
  CreditCardIcon,
} from '@heroicons/vue/24/outline'
import { formatCurrency } from '@/utils/formatters'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import PointsPayment from '@/modules/loyalty/cashier/PointsPayment.vue'
import { pointsText } from '@/modules/loyalty/format'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  grandTotal: { type: Number, required: true },
  itemsCount: { type: Number, default: 0 },
  tableLabel: { type: String, default: '' },
  customerLabel: { type: String, default: '' },
  isSubmitting: { type: Boolean, default: false },
  loyalty: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'confirm'])

const roundMoney = (val) => {
  const num = Number(val)
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0
}

// -- الدفع بالنقاط يسبق بقية الطرق، وهي تحصّل ما يبقى بعده --
const pointsAmount = computed(() => props.loyalty?.pointsAmount || 0)
const payable = computed(() => roundMoney(Math.max(0, props.grandTotal - pointsAmount.value)))
const isPaidByPoints = computed(() => pointsAmount.value > 0 && payable.value <= 0)

const paymentModes = [
  { value: 'cash', label: 'نقدي كامل', icon: BanknotesIcon },
  { value: 'card', label: 'بطاقة / شبكة', icon: CreditCardIcon },
  { value: 'bank_transfer', label: 'تحويل بنكي', icon: BuildingLibraryIcon },
  { value: 'split', label: 'دفع مقسّم', icon: ArrowsRightLeftIcon },
]

const selectedMode = ref('cash')
const cashReceived = ref(0)
const transactionReference = ref('')
const splitBankMethod = ref('card')
const splitCashAmount = ref(0)
const splitBankAmount = ref(0)
const isCashTyped = ref(false) // ما سلّمه العميل فعلاً، فلا يغيّره تغيّر الإجمالي

// -- النافذة تفتح قبل اكتمال حساب العروض. لا نعرض رقماً قد يتغير حتى يصل --
const CALCULATING = 'جارٍ حساب الإجمالي...'
const isTotalPending = ref(false)
const isCalculating = computed(() => isTotalPending.value && !props.loyalty?.quoteError)
const payableText = computed(() =>
  isTotalPending.value ? 'يظهر بعد حساب الإجمالي' : formatCurrency(payable.value),
)

const cashReceivedInputRef = ref(null)
const txRefInputRef = ref(null)
const splitCashInputRef = ref(null)

// تهيئة القيم عند فتح النافذة
watch(
  () => props.modelValue,
  async (isOpen) => {
    if (!isOpen) return
    selectedMode.value = 'cash'
    isTotalPending.value = Boolean(props.loyalty?.isUpdating)
    isCashTyped.value = false
    transactionReference.value = ''
    splitBankMethod.value = 'card'
    splitCashAmount.value = 0
    fillAmounts()

    await nextTick()
    if (cashReceivedInputRef.value) {
      cashReceivedInputRef.value.focus()
      cashReceivedInputRef.value.select()
    }
  },
)

// المبالغ من الإجمالي الحالي، ويبقى ما كتبه الكاشير بيده
const fillAmounts = () => {
  const total = isTotalPending.value ? '' : roundMoney(payable.value)
  if (!isCashTyped.value) cashReceived.value = total
  splitBankAmount.value =
    total === '' ? '' : roundMoney(Math.max(0, total - (Number(splitCashAmount.value) || 0)))
}

// وصل الإجمالي أو تغيّر والنافذة مفتوحة (عروض أو نقاط)
const refillAmounts = async () => {
  if (!props.modelValue) return
  fillAmounts()
  await nextTick()
  // القيمة الجاهزة محددة، فيستبدلها أول رقم يكتبه الكاشير
  const input = cashReceivedInputRef.value
  if (!isCashTyped.value && input && document.activeElement === input) input.select()
}

watch(payable, refillAmounts)
watch(
  () => props.loyalty?.isUpdating,
  (isUpdating) => {
    if (isUpdating || !isTotalPending.value) return
    isTotalPending.value = false
    refillAmounts()
  },
)

const selectPreset = (amount) => {
  cashReceived.value = amount
  isCashTyped.value = true
}

const selectMode = async (mode) => {
  selectedMode.value = mode

  if (mode === 'cash') {
    isCashTyped.value = false
    fillAmounts()
    await nextTick()
    cashReceivedInputRef.value?.focus()
    cashReceivedInputRef.value?.select()
  } else if (mode === 'card' || mode === 'bank_transfer') {
    await nextTick()
    txRefInputRef.value?.focus()
  } else if (mode === 'split') {
    splitCashAmount.value = 0
    fillAmounts()
    await nextTick()
    splitCashInputRef.value?.focus()
    splitCashInputRef.value?.select()
  }
}

// -- حسابات الدفع النقدي الكامل --
const cashShortfall = computed(() => {
  const received = roundMoney(cashReceived.value)
  const total = roundMoney(payable.value)
  return received < total ? roundMoney(total - received) : 0
})

const changeDue = computed(() => {
  const received = roundMoney(cashReceived.value)
  const total = roundMoney(payable.value)
  return received > total ? roundMoney(received - total) : 0
})

// توليد أزرار فئات نقدية ذكية تناسب قيمة الفاتورة
const quickCashPresets = computed(() => {
  const total = roundMoney(payable.value)
  if (total <= 0 || isTotalPending.value) return []

  const candidates = new Set([total])
  const steps =
    total < 100
      ? [10, 50, 100]
      : total < 1000
        ? [100, 500, 1000]
        : total < 10000
          ? [500, 1000, 5000, 10000]
          : [1000, 5000, 10000, 50000]

  for (const step of steps) {
    const roundedUp = Math.ceil(total / step) * step
    if (roundedUp > total) {
      candidates.add(roundedUp)
    } else {
      candidates.add(total + step)
    }
  }

  return Array.from(candidates)
    .sort((a, b) => a - b)
    .slice(0, 5)
    .map((val, idx) => ({
      value: val,
      label: idx === 0 ? `المبلغ تماماً (${formatCurrency(val)})` : formatCurrency(val),
    }))
})

// -- حسابات الدفع المقسّم --
const splitTotalPaid = computed(() =>
  roundMoney((Number(splitCashAmount.value) || 0) + (Number(splitBankAmount.value) || 0)),
)

const splitExceedsTotal = computed(
  () => roundMoney(splitTotalPaid.value - roundMoney(payable.value)) > 0,
)

const splitRemaining = computed(() =>
  roundMoney(Math.max(0, roundMoney(payable.value) - splitTotalPaid.value)),
)

const onSplitCashInput = () => {
  if (isTotalPending.value) return
  const cash = Math.max(0, roundMoney(splitCashAmount.value))
  const total = roundMoney(payable.value)
  if (cash <= total) {
    splitBankAmount.value = roundMoney(total - cash)
  }
}

const fillRemainingToCash = () => {
  const bank = Math.max(0, roundMoney(splitBankAmount.value))
  splitCashAmount.value = roundMoney(Math.max(0, roundMoney(payable.value) - bank))
}

const fillRemainingToBank = () => {
  const cash = Math.max(0, roundMoney(splitCashAmount.value))
  splitBankAmount.value = roundMoney(Math.max(0, roundMoney(payable.value) - cash))
}

// -- التحقق قبل التأكيد --
const validationErrorMessage = computed(() => {
  if (isPaidByPoints.value || isTotalPending.value) return ''
  if (selectedMode.value === 'cash' && cashShortfall.value > 0) {
    return 'المبلغ المستلم نقداً أقل من إجمالي الفاتورة. اختر "دفع مقسّم" أو "آجل" للسداد الجزئي.'
  }
  if (selectedMode.value === 'split') {
    if (splitExceedsTotal.value) {
      return 'مجموع المبلغ النقدي والبنكي يتجاوز إجمالي الفاتورة.'
    }
    if (splitTotalPaid.value <= 0) {
      return 'أدخل مبلغاً واحداً على الأقل في الدفع المقسّم.'
    }
  }
  return ''
})

const canConfirm = computed(() => {
  if (props.isSubmitting) return false
  if (roundMoney(payable.value) < 0) return false
  if (isTotalPending.value) return false
  if (props.loyalty?.isUpdating || props.loyalty?.pointsProblem) return false
  return validationErrorMessage.value === ''
})

// كم يكسب من هذه الفاتورة بطريقة الدفع المختارة
const earnText = computed(() => {
  const points = props.loyalty?.points
  if (!points) return ''
  const isUnpaid =
    !isPaidByPoints.value &&
    (selectedMode.value === 'credit' ||
      (selectedMode.value === 'split' && splitRemaining.value > 0))
  if (isUnpaid && !points.earns_on_credit) {
    return 'لا يكسب نقاطاً: الفاتورة غير مسددة بالكامل.'
  }
  return points.will_earn > 0 ? `يكسب من هذه الفاتورة ${pointsText(points.will_earn)}.` : ''
})

const buildPaymentsPayload = () => {
  const total = roundMoney(payable.value)
  const refText = transactionReference.value.trim() || null

  if (selectedMode.value === 'credit' || total <= 0) {
    return []
  }

  if (selectedMode.value === 'cash') {
    return [
      {
        payment_method: 'cash',
        amount: total,
      },
    ]
  }

  if (selectedMode.value === 'card' || selectedMode.value === 'bank_transfer') {
    return [
      {
        payment_method: selectedMode.value,
        amount: total,
        transaction_reference: refText,
      },
    ]
  }

  // وضع الدفع المقسّم
  const payments = []
  const cashPart = roundMoney(splitCashAmount.value)
  const bankPart = roundMoney(splitBankAmount.value)

  if (cashPart > 0) {
    payments.push({
      payment_method: 'cash',
      amount: cashPart,
    })
  }

  if (bankPart > 0) {
    payments.push({
      payment_method: splitBankMethod.value,
      amount: bankPart,
      transaction_reference: refText,
    })
  }

  return payments
}

const submitCheckout = () => {
  if (!canConfirm.value) return
  emit('confirm', [...(props.loyalty?.pointsPayment() || []), ...buildPaymentsPayload()])
}

const handleClose = () => {
  if (props.isSubmitting) return
  emit('update:modelValue', false)
}

const handleEscape = (event) => {
  if (event.key === 'Escape' && props.modelValue) handleClose()
}

onMounted(() => window.addEventListener('keydown', handleEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', handleEscape))
</script>
