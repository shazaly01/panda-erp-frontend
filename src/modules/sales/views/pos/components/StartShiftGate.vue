<!-- src/modules/sales/views/pos/components/StartShiftGate.vue -->
<template>
  <!-- 1. حالة الفحص الأولي السريع للوردية -->
  <div
    v-if="isInitializing"
    class="min-h-screen w-full bg-surface-ground flex flex-col items-center justify-center p-6"
    dir="rtl"
  >
    <div
      class="bg-surface-section border border-surface-border rounded-2xl p-7 max-w-xs w-full text-center space-y-3 shadow-sm"
    >
      <div
        class="w-12 h-12 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center"
      >
        <ArrowPathIcon class="w-6 h-6 animate-spin" />
      </div>
      <div>
        <h2 class="text-sm font-extrabold text-text-primary">جاري فتح شاشة البيع...</h2>
        <p class="text-xs text-text-muted mt-1">التحقق من الوردية الحالية</p>
      </div>
    </div>
  </div>

  <!-- 2. وجود وردية مفتوحة: الدخول الفوري لشاشة البيع -->
  <slot v-else-if="hasOpenShift" :shift="currentShift" :terminal="activeTerminal" />

  <!-- 3. عدم وجود وردية مفتوحة: نافذة فتح وردية خفيفة ومباشرة -->
  <div
    v-else
    class="min-h-screen w-full bg-surface-ground flex items-center justify-center p-4"
    dir="rtl"
  >
    <!-- حالة تحميل النقاط -->
    <div
      v-if="loadingTerminals && availableTerminals.length === 0"
      class="bg-surface-section rounded-2xl border border-surface-border p-8 max-w-sm w-full text-center space-y-3 shadow-sm"
    >
      <ArrowPathIcon class="w-7 h-7 text-primary mx-auto animate-spin" />
      <p class="text-xs font-bold text-text-secondary">جاري تجهيز شاشة البيع...</p>
    </div>

    <!-- حالة عدم وجود أي نقطة بيع مفعّلة في النظام -->
    <div
      v-else-if="availableTerminals.length === 0"
      class="bg-surface-section rounded-2xl border border-surface-border p-6 sm:p-8 max-w-md w-full text-center space-y-4 shadow-md"
    >
      <div
        class="w-12 h-12 mx-auto rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center"
      >
        <ExclamationTriangleIcon class="w-6 h-6" />
      </div>

      <div class="space-y-1.5">
        <h2 class="text-base font-extrabold text-text-primary">
          لا توجد شاشة بيع مهيأة لحسابك حالياً
        </h2>
        <p class="text-xs text-text-muted leading-relaxed">
          يرجى تفعيل نقطة بيع (سوبرماركت أو مطعم) من إعدادات نقاط البيع أو تعيينها في ملف المستخدم.
        </p>
      </div>

      <div class="flex items-center justify-center gap-2.5 pt-2 flex-wrap">
        <AppButton :disabled="loadingTerminals" @click="loadAvailableTerminals"> تحديث </AppButton>

        <AppButton
          v-if="authStore.can('sales.terminals.view')"
          variant="secondary"
          @click="goToTerminalsSettings"
        >
          إعدادات نقاط البيع
        </AppButton>

        <AppButton variant="secondary" @click="goBackToDashboard"> خروج </AppButton>
      </div>
    </div>

    <!-- نافذة فتح الوردية المركّزة -->
    <form
      v-else
      class="w-full bg-surface-section rounded-2xl border border-surface-border shadow-xl overflow-hidden"
      :class="needsTerminalChoice ? 'max-w-2xl' : 'max-w-md'"
      @submit.prevent="handleOpenShift"
    >
      <!-- رأس النافذة -->
      <div
        class="px-5 py-4 bg-surface-header border-b border-surface-border flex items-center justify-between gap-3"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-sm"
          >
            <Squares2X2Icon v-if="selectedTerminal?.ui_mode === 'touch_menu'" class="w-5 h-5" />
            <QrCodeIcon v-else class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <h1 class="text-base font-extrabold text-text-primary truncate">فتح وردية جديدة</h1>
            <p class="text-xs text-text-muted truncate">
              الكاشير: <strong class="text-text-secondary">{{ currentUserName }}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          :disabled="submitting"
          class="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-surface-border bg-surface-card hover:border-danger/50 hover:text-danger text-text-secondary inline-flex items-center gap-1 transition-colors cursor-pointer"
          @click="goBackToDashboard"
        >
          <HomeIcon class="w-3.5 h-3.5" />
          <span>خروج</span>
        </button>
      </div>

      <!-- جسم النافذة -->
      <div class="p-5 space-y-4">
        <!-- أ. شارة الشاشة المحددة تلقائياً من ملف المستخدم أو النقطة الوحيدة -->
        <div
          v-if="!needsTerminalChoice && selectedTerminal"
          class="rounded-xl p-3.5 bg-primary/5 border border-primary/30 flex items-center justify-between gap-3"
        >
          <div class="min-w-0">
            <div class="text-xs text-text-muted">شاشة البيع المحددة:</div>
            <div class="text-sm font-extrabold text-text-primary truncate mt-0.5">
              {{ selectedTerminal.name }}
            </div>
            <div class="text-[11px] text-text-muted mt-0.5">
              المستودع: {{ selectedTerminal.warehouse?.name || '---' }}
            </div>
          </div>

          <AppBadge
            :variant="selectedTerminal.ui_mode === 'touch_menu' ? 'primary' : 'info'"
            size="sm"
            pill
          >
            {{
              selectedTerminal.ui_mode === 'touch_menu' ? 'مطعم / منيو لمس' : 'سوبرماركت / باركود'
            }}
          </AppBadge>
        </div>

        <!-- ب. اختيار النشاط في حال لم يُحدد للمستخدم نقطة افتراضية وتعددت النقاط -->
        <div v-else class="space-y-2.5">
          <div class="flex items-center justify-between">
            <label class="text-xs font-extrabold text-text-secondary">
              اختر شاشة البيع (النشاط) *
            </label>
            <span class="text-[11px] text-text-muted">
              يمكنك تثبيتها تلقائياً من شاشة المستخدمين
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TerminalSelectionCard
              v-for="terminal in availableTerminals"
              :key="terminal.id"
              :terminal="terminal"
              :is-selected="selectedTerminalId === terminal.id"
              @select="selectTerminal"
            />
          </div>

          <p v-if="getFieldError('pos_terminal_id')" class="text-xs font-bold text-danger">
            {{ getFieldError('pos_terminal_id') }}
          </p>
        </div>

        <!-- ج. العهدة الافتتاحية -->
        <div class="space-y-1.5">
          <label
            for="shift-opening-cash"
            class="flex items-center justify-between text-xs font-extrabold text-text-secondary"
          >
            <span class="inline-flex items-center gap-1.5">
              <BanknotesIcon class="w-4 h-4 text-primary" />
              <span>العهدة الافتتاحية بالدرج *</span>
            </span>
            <span class="text-[11px] font-medium text-text-muted">اضغط Enter للبدء فوراً</span>
          </label>

          <input
            id="shift-opening-cash"
            ref="openingCashInputRef"
            v-model="openingCash"
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            dir="ltr"
            placeholder="0.00"
            :disabled="submitting"
            required
            class="block w-full rounded-xl py-3 px-4 text-xl font-extrabold font-mono text-right bg-surface-card border text-text-primary placeholder:text-text-muted transition-all focus:outline-none focus:ring-2 disabled:opacity-60"
            :class="
              getFieldError('opening_cash')
                ? 'border-danger focus:border-danger focus:ring-danger/20'
                : 'border-surface-border focus:border-primary focus:ring-primary/25'
            "
          />

          <p v-if="getFieldError('opening_cash')" class="text-xs font-bold text-danger">
            {{ getFieldError('opening_cash') }}
          </p>
        </div>

        <!-- د. ملاحظات اختيارية -->
        <div class="space-y-1.5">
          <label for="shift-opening-notes" class="block text-xs font-bold text-text-secondary">
            ملاحظات (اختياري)
          </label>
          <input
            id="shift-opening-notes"
            v-model="notes"
            type="text"
            maxlength="1000"
            :disabled="submitting"
            placeholder="مثال: وردية مسائية..."
            class="block w-full rounded-xl h-10 px-3.5 text-xs bg-surface-card border border-surface-border text-text-primary placeholder:text-text-muted transition-all focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
          <p v-if="getFieldError('notes')" class="text-xs font-bold text-danger">
            {{ getFieldError('notes') }}
          </p>
        </div>

        <!-- رسالة خطأ عامة -->
        <div
          v-if="generalError"
          class="rounded-xl p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2"
        >
          <ExclamationTriangleIcon class="w-4 h-4 shrink-0" />
          <span>{{ generalError }}</span>
        </div>
      </div>

      <!-- تذييل النافذة -->
      <div
        class="px-5 py-3.5 bg-surface-ground/60 border-t border-surface-border flex items-center justify-end gap-2.5"
      >
        <AppButton type="submit" :disabled="!canSubmit" class="w-full justify-center py-2.5">
          <span class="inline-flex items-center justify-center gap-2">
            <ArrowPathIcon v-if="submitting" class="w-4 h-4 animate-spin" />
            <PlayIcon v-else class="w-4 h-4" />
            <span>{{ submitting ? 'جاري فتح الوردية...' : 'فتح الوردية وبدء البيع' }}</span>
          </span>
        </AppButton>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import {
  ArrowPathIcon,
  BanknotesIcon,
  ExclamationTriangleIcon,
  HomeIcon,
  PlayIcon,
  QrCodeIcon,
  Squares2X2Icon,
} from '@heroicons/vue/24/outline'

import { useAuthStore } from '@/stores/authStore'
import { usePosShiftStore } from '@/modules/sales/stores/posShiftStore'
import { usePosTerminalStore } from '@/modules/sales/stores/posTerminalStore'

import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import TerminalSelectionCard from './TerminalSelectionCard.vue'

const emit = defineEmits(['shift-ready'])

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const posShiftStore = usePosShiftStore()
const posTerminalStore = usePosTerminalStore()

const { currentShift, hasOpenShift, activeTerminal, submitting, validationErrors } =
  storeToRefs(posShiftStore)
const {
  availableTerminals,
  defaultTerminalId,
  loading: loadingTerminals,
} = storeToRefs(posTerminalStore)

// -- حالة النافذة والنموذج --
const isInitializing = ref(true)
const selectedTerminalId = ref(null)
const isAutoResolved = ref(false)
const openingCash = ref('0')
const notes = ref('')
const generalError = ref('')
const openingCashInputRef = ref(null)

// -- خصائص محسوبة --
const currentUserName = computed(
  () => authStore.user?.full_name || authStore.user?.name || authStore.user?.username || 'الكاشير',
)

const selectedTerminal = computed(
  () => (availableTerminals.value || []).find((t) => t.id === selectedTerminalId.value) || null,
)

const needsTerminalChoice = computed(
  () => availableTerminals.value.length > 1 && !isAutoResolved.value,
)

const canSubmit = computed(() => {
  if (submitting.value || loadingTerminals.value) return false
  if (!selectedTerminal.value) return false
  if (openingCash.value === '' || openingCash.value === null) return false
  const parsed = Number(openingCash.value)
  return !Number.isNaN(parsed) && parsed >= 0
})

// -- دوال مساعدة --
const focusOpeningCash = async () => {
  await nextTick()
  if (openingCashInputRef.value) {
    openingCashInputRef.value.focus()
    openingCashInputRef.value.select()
  }
}

const getFieldError = (field) => {
  const errs = validationErrors.value
  if (!errs || !errs[field]) return ''
  return Array.isArray(errs[field]) ? errs[field][0] : errs[field]
}

const selectTerminal = (terminal) => {
  if (!terminal) return
  selectedTerminalId.value = terminal.id
  generalError.value = ''
  posShiftStore.resetValidationErrors()
  focusOpeningCash()
}

// -- جلب نقاط البيع وتحديد الشاشة تلقائياً من ملف المستخدم أو النقطة الوحيدة --
const loadAvailableTerminals = async () => {
  generalError.value = ''
  isAutoResolved.value = false

  try {
    const list = await posTerminalStore.fetchAvailableTerminals()
    const preferredId = defaultTerminalId.value || authStore.user?.default_pos_terminal_id || null

    if (preferredId) {
      const matched = list.find((t) => Number(t.id) === Number(preferredId))
      if (matched) {
        selectedTerminalId.value = matched.id
        isAutoResolved.value = true
        await focusOpeningCash()
        return
      }
    }

    if (list.length === 1) {
      selectedTerminalId.value = list[0].id
      isAutoResolved.value = true
      await focusOpeningCash()
      return
    }

    if (selectedTerminalId.value && !list.some((t) => t.id === selectedTerminalId.value)) {
      selectedTerminalId.value = null
    }
  } catch (err) {
    toast.error(posTerminalStore.error || 'تعذر تحميل شاشات البيع المتاحة.')
  }
}

// -- الفحص الأولي عند دخول شاشة الكاشير --
const initializeGate = async () => {
  isInitializing.value = true
  generalError.value = ''
  posShiftStore.resetValidationErrors()

  try {
    const openShift = await posShiftStore.fetchCurrentShift()

    if (openShift && openShift.status === 'open') {
      emit('shift-ready', openShift)
      return
    }

    await loadAvailableTerminals()
  } catch (err) {
    toast.error(posShiftStore.error || 'تعذر التحقق من حالة الوردية الحالية.')
    await loadAvailableTerminals()
  } finally {
    isInitializing.value = false
    if (!hasOpenShift.value && selectedTerminal.value) {
      await focusOpeningCash()
    }
  }
}

// -- إرسال طلب فتح الوردية --
const handleOpenShift = async () => {
  if (!canSubmit.value) return

  generalError.value = ''
  posShiftStore.resetValidationErrors()

  const payload = {
    pos_terminal_id: selectedTerminal.value.id,
    opening_cash: Number(openingCash.value),
    notes: notes.value.trim() ? notes.value.trim() : null,
  }

  try {
    const openedShift = await posShiftStore.openShift(payload)
    toast.success(`تم فتح الوردية بنجاح (${selectedTerminal.value.name})`)
    openingCash.value = '0'
    notes.value = ''
    emit('shift-ready', openedShift)
  } catch (err) {
    const message = err.response?.data?.message || posShiftStore.error || 'تعذر فتح الوردية.'
    generalError.value = message

    if (err.response?.status !== 422) {
      toast.error(message)
    }
  }
}

// عند إغلاق الوردية من داخل شاشة الكاشير دون خروج، نعيد تجهيز النافذة
watch(hasOpenShift, async (isOpen, wasOpen) => {
  if (!isOpen && wasOpen) {
    selectedTerminalId.value = null
    openingCash.value = '0'
    notes.value = ''
    generalError.value = ''
    await loadAvailableTerminals()
  }
})

// -- التنقل --
const goToTerminalsSettings = () => {
  router.push({ name: 'sales.terminals.index' })
}

const goBackToDashboard = () => {
  if (window.opener) {
    window.close()
  } else {
    router.push({ name: 'sales.invoices.index' })
  }
}

onMounted(() => {
  initializeGate()
})

defineExpose({
  refreshGate: initializeGate,
})
</script>
