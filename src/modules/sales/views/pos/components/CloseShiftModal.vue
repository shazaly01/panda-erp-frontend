<!-- src/modules/sales/views/pos/components/CloseShiftModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    title="مطابقة وإقفال الوردية"
    size="lg"
    border-color="border-amber-500"
    :loading="submitting"
    @update:model-value="handleClose"
  >
    <form v-if="shift" class="space-y-4" dir="rtl" @submit.prevent="handleSubmit">
      <!-- 1. بطاقة هوية الوردية -->
      <div
        class="rounded-xl p-3.5 bg-surface-ground/80 border border-surface-border flex flex-wrap items-center justify-between gap-3"
      >
        <div class="space-y-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-mono font-black text-sm text-primary">
              {{ shift.shift_number || `وردية #${shift.id}` }}
            </span>
            <AppBadge variant="success" size="xs" dot pill> مفتوحة </AppBadge>
            <span v-if="shift.terminal?.name" class="text-xs font-extrabold text-text-primary">
              {{ shift.terminal.name }}
            </span>
          </div>

          <div class="flex items-center gap-3 flex-wrap text-[11px] text-text-muted">
            <span
              >الكاشير:
              <strong class="text-text-secondary">{{ shift.user?.name || '---' }}</strong></span
            >
            <span
              >• المستودع:
              <strong class="text-text-secondary">{{
                shift.warehouse?.name || '---'
              }}</strong></span
            >
            <span v-if="shift.opened_at">
              • فُتحت:
              <strong class="font-mono text-text-secondary">{{
                formatDateTime(shift.opened_at)
              }}</strong>
            </span>
          </div>
        </div>

        <button
          v-if="canReconcile"
          type="button"
          :disabled="loadingReconcile || submitting"
          class="px-2.5 py-1.5 rounded-lg border border-surface-border bg-surface-card hover:border-primary text-xs font-bold text-text-secondary hover:text-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          @click="loadReconcileSummary(true)"
        >
          <ArrowPathIcon class="w-3.5 h-3.5" :class="{ 'animate-spin': loadingReconcile }" />
          <span>تحديث الأرقام</span>
        </button>
      </div>

      <!-- 2. قسم المطابقة المالية (يظهر فقط لمن يملك صلاحية sales.shifts.reconcile) -->
      <template v-if="canReconcile">
        <div
          v-if="loadingReconcile && !reconcileSummary"
          class="rounded-xl p-8 bg-surface-ground/50 border border-surface-border text-center space-y-2"
        >
          <ArrowPathIcon class="w-7 h-7 text-primary mx-auto animate-spin" />
          <p class="text-xs font-bold text-text-muted">جاري احتساب ومطابقة مبالغ الوردية...</p>
        </div>

        <template v-else-if="reconcileSummary">
          <!-- تنبيه وجود سلال معلّقة أو طاولات مفتوحة -->
          <div
            v-if="Number(reconcileSummary.draft_invoices_count) > 0"
            class="rounded-xl p-3 bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5"
          >
            <ExclamationTriangleIcon
              class="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400"
            />
            <div class="space-y-0.5">
              <div class="font-extrabold">
                تنبيه: توجد ({{ reconcileSummary.draft_invoices_count }}) سلة معلّقة أو طاولة مفتوحة
                داخل هذه الوردية
              </div>
              <p class="text-[11px] opacity-90 leading-relaxed">
                الفواتير المسودة غير المرحّلة لا تُحتسب ضمن مبيعات الوردية. يُفضّل إغلاقها أو حذفها
                قبل إقفال الوردية.
              </p>
            </div>
          </div>

          <!-- شبكة الملخص المالي -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div class="rounded-xl p-3 bg-surface-card border border-surface-border space-y-1">
              <div class="text-[11px] font-bold text-text-muted">المبيعات المؤكدة</div>
              <div class="text-base font-mono font-black text-emerald-600 dark:text-emerald-400">
                {{ formatCurrency(reconcileSummary.total_sales) }}
              </div>
            </div>

            <div class="rounded-xl p-3 bg-surface-card border border-surface-border space-y-1">
              <div class="text-[11px] font-bold text-text-muted">المرتجعات</div>
              <div class="text-base font-mono font-black text-rose-600 dark:text-rose-400">
                {{ formatCurrency(reconcileSummary.total_returns) }}
              </div>
            </div>

            <div class="rounded-xl p-3 bg-surface-card border border-surface-border space-y-1">
              <div class="text-[11px] font-bold text-text-muted">صافي النقدي</div>
              <div class="text-base font-mono font-black text-text-primary">
                {{ formatCurrency(reconcileSummary.net_cash) }}
              </div>
              <div
                v-if="Number(reconcileSummary.cash_refunds) > 0"
                class="text-[10px] font-mono text-text-muted"
              >
                استرداد: {{ formatCurrency(reconcileSummary.cash_refunds) }}
              </div>
            </div>

            <div class="rounded-xl p-3 bg-surface-card border border-surface-border space-y-1">
              <div class="text-[11px] font-bold text-text-muted">الشبكة والتحويل</div>
              <div class="text-base font-mono font-black text-blue-600 dark:text-blue-400">
                {{ formatCurrency(reconcileSummary.net_card) }}
              </div>
              <div class="text-[10px] font-mono text-text-muted truncate">
                شبكة {{ formatCurrency(reconcileSummary.card_only_sales) }} · تحويل
                {{ formatCurrency(reconcileSummary.bank_transfer_sales) }}
              </div>
            </div>
          </div>

          <p
            v-if="Number(reconcileSummary.points_sales) > 0"
            class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-points/40 bg-points/5 px-3 py-2 text-xs"
          >
            <span class="text-text-secondary">
              دفعه العملاء بنقاطهم، فلا يوجد في الدرج ولا في البنك
            </span>
            <strong class="font-mono text-base text-points">
              {{ formatCurrency(reconcileSummary.points_sales) }}
            </strong>
          </p>

          <!-- بطاقة النقد المتوقع بالدرج -->
          <div
            class="rounded-xl p-3.5 bg-primary/10 border border-primary/35 flex flex-wrap items-center justify-between gap-3"
          >
            <div class="space-y-0.5">
              <div class="text-xs font-extrabold text-primary">النقد المتوقع وجوده في الدرج</div>
              <div class="text-[11px] text-text-secondary font-mono">
                العهدة ({{ formatCurrency(shift.opening_cash) }}) + صافي النقدي ({{
                  formatCurrency(reconcileSummary.net_cash)
                }})
              </div>
            </div>

            <div class="flex items-center gap-3">
              <span class="text-2xl font-mono font-black text-primary">
                {{ formatCurrency(reconcileSummary.expected_cash) }}
              </span>
              <button
                type="button"
                :disabled="submitting"
                class="px-2.5 py-1.5 rounded-lg bg-primary/15 hover:bg-primary text-primary hover:text-white border border-primary/35 text-[11px] font-extrabold transition-colors cursor-pointer"
                title="إعادة تعبئة النقد المتوقع كقيمة فعلية"
                @click="fillExpectedCash"
              >
                إعادة المطابقة
              </button>
            </div>
          </div>
        </template>
      </template>

      <!-- وضع الجرد الأعمى عند عدم امتلاك صلاحية sales.shifts.reconcile -->
      <div
        v-else
        class="rounded-xl p-3.5 bg-surface-ground border border-surface-border text-xs text-text-secondary flex items-start gap-2.5"
      >
        <LockClosedIcon class="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div class="space-y-0.5">
          <div class="font-extrabold text-text-primary">إقفال بالجرد الأعمى</div>
          <p class="text-[11px] text-text-muted leading-relaxed">
            قم بعدّ المبلغ النقدي الفعلي الموجود في درج الكاشير وأدخله بدقة أدناه؛ سيقوم النظام
            باحتساب المطابقة والفارق تلقائياً عند الإقفال.
          </p>
        </div>
      </div>

      <!-- 3. إدخال النقد الفعلي وحساب الفارق اللحظي -->
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
        <div
          :class="canReconcile && reconcileSummary ? 'sm:col-span-7' : 'sm:col-span-12'"
          class="space-y-1.5"
        >
          <label
            for="close-shift-actual-cash"
            class="flex items-center justify-between text-xs font-extrabold text-text-secondary"
          >
            <span class="inline-flex items-center gap-1.5">
              <BanknotesIcon class="w-4 h-4 text-primary" />
              <span>النقد الفعلي المعدود بالدرج *</span>
            </span>
            <span class="text-[11px] font-medium text-text-muted">اضغط Enter للتأكيد ↵</span>
          </label>

          <input
            id="close-shift-actual-cash"
            ref="actualCashInputRef"
            v-model="actualCash"
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            dir="ltr"
            placeholder="0.00"
            required
            :disabled="submitting"
            class="w-full h-12 px-4 rounded-xl bg-surface-card border text-xl font-mono font-black text-right text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 transition-all disabled:opacity-60"
            :class="
              getFieldError('actual_cash')
                ? 'border-danger focus:border-danger focus:ring-danger/20'
                : 'border-surface-border focus:border-primary focus:ring-primary/25'
            "
          />

          <p v-if="getFieldError('actual_cash')" class="text-xs font-bold text-danger">
            {{ getFieldError('actual_cash') }}
          </p>
        </div>

        <!-- مؤشر الفارق اللحظي -->
        <div
          v-if="canReconcile && reconcileSummary"
          class="sm:col-span-5 rounded-xl p-3 border min-h-[76px] flex flex-col justify-center"
          :class="differenceBoxClasses"
        >
          <span class="text-[11px] font-bold">{{ differenceStatusLabel }}</span>
          <span class="text-xl font-mono font-black mt-0.5" dir="ltr">
            {{ liveDifference === null ? '---' : formatSignedDifference(liveDifference) }}
          </span>
        </div>
      </div>

      <!-- 4. ملاحظات الإغلاق -->
      <div class="space-y-1.5">
        <label for="close-shift-notes" class="block text-xs font-extrabold text-text-secondary">
          ملاحظات إقفال الوردية (اختياري)
        </label>
        <textarea
          id="close-shift-notes"
          v-model="notes"
          rows="2"
          maxlength="1000"
          :disabled="submitting"
          placeholder="مثال: سبب وجود عجز أو زيادة، أو ملاحظات تسليم العهدة..."
          class="w-full p-3 rounded-xl bg-surface-card border border-surface-border text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none disabled:opacity-60"
        ></textarea>
        <p v-if="getFieldError('notes')" class="text-xs font-bold text-danger">
          {{ getFieldError('notes') }}
        </p>
      </div>

      <!-- رسالة خطأ عامة -->
      <div
        v-if="generalError"
        class="rounded-xl p-3 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-500/35 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2"
      >
        <ExclamationTriangleIcon class="w-4 h-4 shrink-0" />
        <span>{{ generalError }}</span>
      </div>
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="submitting" @click="handleClose"> إلغاء </AppButton>
      <AppButton
        variant="danger"
        :disabled="!canSubmit"
        class="min-w-[180px]"
        @click="handleSubmit"
      >
        <span class="inline-flex items-center justify-center gap-2">
          <ArrowPathIcon v-if="submitting" class="w-4 h-4 animate-spin" />
          <LockClosedIcon v-else class="w-4 h-4" />
          <span>{{ submitting ? 'جاري إقفال الوردية...' : 'تأكيد إقفال الوردية ↵' }}</span>
        </span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import {
  ArrowPathIcon,
  BanknotesIcon,
  ExclamationTriangleIcon,
  LockClosedIcon,
} from '@heroicons/vue/24/outline'

import { useAuthStore } from '@/stores/authStore'
import { usePosShiftStore } from '@/modules/sales/stores/posShiftStore'
import { formatCurrency } from '@/utils/formatters'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  shift: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'closed'])

const toast = useToast()
const authStore = useAuthStore()
const posShiftStore = usePosShiftStore()

const { reconcileSummary, submitting, validationErrors } = storeToRefs(posShiftStore)

const loadingReconcile = ref(false)
const actualCash = ref('')
const notes = ref('')
const generalError = ref('')
const actualCashInputRef = ref(null)

const canReconcile = computed(() => authStore.can('sales.shifts.reconcile'))

const roundMoney = (value) => {
  const num = Number(value)
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0
}

const liveDifference = computed(() => {
  if (!canReconcile.value || !reconcileSummary.value) return null
  if (actualCash.value === '' || actualCash.value === null) return null
  const parsed = Number(actualCash.value)
  if (!Number.isFinite(parsed)) return null
  return roundMoney(parsed - Number(reconcileSummary.value.expected_cash || 0))
})

const differenceStatusLabel = computed(() => {
  if (liveDifference.value === null) return 'الفارق النقدي (بعد إدخال المعدود)'
  if (liveDifference.value === 0) return 'حالة الجرد: مطابق تماماً ✓'
  if (liveDifference.value > 0) return 'حالة الجرد: زيادة في الدرج'
  return 'حالة الجرد: عجز في الدرج'
})

const differenceBoxClasses = computed(() => {
  if (liveDifference.value === null) {
    return 'bg-surface-ground/70 border-surface-border text-text-muted'
  }
  if (liveDifference.value === 0) {
    return 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
  }
  if (liveDifference.value > 0) {
    return 'bg-blue-50 dark:bg-blue-950/35 border-blue-200 dark:border-blue-500/40 text-blue-700 dark:text-blue-300'
  }
  return 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-300'
})

const formatSignedDifference = (val) => {
  if (val > 0) return `+${formatCurrency(val)}`
  if (val < 0) return `-${formatCurrency(Math.abs(val))}`
  return formatCurrency(0)
}

const canSubmit = computed(() => {
  if (!props.shift?.id || submitting.value || loadingReconcile.value) return false
  if (actualCash.value === '' || actualCash.value === null) return false
  const parsed = Number(actualCash.value)
  return Number.isFinite(parsed) && parsed >= 0
})

const getFieldError = (field) => {
  const errs = validationErrors.value
  if (!errs || !errs[field]) return ''
  return Array.isArray(errs[field]) ? errs[field][0] : errs[field]
}

const focusActualCash = async () => {
  await nextTick()
  if (actualCashInputRef.value) {
    actualCashInputRef.value.focus()
    actualCashInputRef.value.select()
  }
}

const fillExpectedCash = () => {
  if (!reconcileSummary.value) return
  actualCash.value = String(roundMoney(reconcileSummary.value.expected_cash || 0))
  focusActualCash()
}

const loadReconcileSummary = async (autoFill = true) => {
  if (!props.shift?.id || !canReconcile.value) return
  loadingReconcile.value = true
  generalError.value = ''
  try {
    const summary = await posShiftStore.reconcileShift(props.shift.id)
    if (autoFill && summary && summary.expected_cash !== undefined) {
      actualCash.value = String(roundMoney(summary.expected_cash))
    }
  } catch (err) {
    generalError.value =
      err.response?.data?.message || posShiftStore.error || 'تعذر تحميل ملخص مطابقة الوردية.'
  } finally {
    loadingReconcile.value = false
  }
}

watch([() => props.modelValue, () => props.shift?.id], async ([isOpen, shiftId]) => {
  if (!isOpen || !shiftId) return

  actualCash.value = ''
  notes.value = props.shift?.notes || ''
  generalError.value = ''
  posShiftStore.resetValidationErrors()
  posShiftStore.clearReconcileSummary()

  if (canReconcile.value) {
    await loadReconcileSummary(true)
  }

  await focusActualCash()
})

const handleSubmit = async () => {
  if (!canSubmit.value) return

  generalError.value = ''
  posShiftStore.resetValidationErrors()

  const payload = {
    actual_cash: roundMoney(actualCash.value),
    notes: notes.value.trim() ? notes.value.trim() : null,
  }

  // تصبح الوردية الحالية فارغة فور نجاح الإقفال، فنحفظ بياناتها قبله
  const { id: shiftId, shift_number: shiftNumber } = props.shift
  const lastReconcileSnapshot = reconcileSummary.value ? { ...reconcileSummary.value } : null

  try {
    const closedShift = await posShiftStore.closeShift(shiftId, payload)
    toast.success(`تم إقفال الوردية (${closedShift?.shift_number || shiftNumber}) بنجاح.`)
    emit('closed', { shift: closedShift, reconcileData: lastReconcileSnapshot })
    emit('update:modelValue', false)
  } catch (err) {
    const message = err.response?.data?.message || posShiftStore.error || 'فشل إقفال الوردية.'
    generalError.value = message
    if (err.response?.status !== 422) {
      toast.error(message)
    }
  }
}

const handleClose = (val = false) => {
  if (submitting.value) return
  emit('update:modelValue', Boolean(val))
}

const formatDateTime = (isoString) => {
  if (!isoString) return '---'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return date.toLocaleString('ar-EG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>
