<!-- src/modules/sales/views/pos/components/StartShiftGate.vue -->
<template>
  <!-- 1. حالة الفحص الأولي للوردية الحالية -->
  <div
    v-if="isInitializing"
    class="min-h-screen w-full bg-surface-ground flex flex-col items-center justify-center p-6"
  >
    <div class="dashboard-luminous-card rounded-2xl p-8 max-w-sm w-full text-center space-y-4">
      <div
        class="w-14 h-14 mx-auto rounded-2xl dashboard-icon-gem flex items-center justify-center"
      >
        <ComputerDesktopIcon class="w-7 h-7 animate-pulse" />
      </div>
      <div>
        <h2 class="text-base font-extrabold text-text-primary">جاري تهيئة نقطة البيع...</h2>
        <p class="text-xs text-text-muted mt-1">
          يتم التحقق من الوردية النشطة وصلاحيات نقاط البيع المتاحة.
        </p>
      </div>
    </div>
  </div>

  <!-- 2. وجود وردية مفتوحة: الدخول المباشر لشاشة البيع -->
  <slot v-else-if="hasOpenShift" :shift="currentShift" :terminal="activeTerminal" />

  <!-- 3. عدم وجود وردية مفتوحة: بوابة فتح الوردية -->
  <div
    v-else
    class="min-h-screen w-full bg-surface-ground flex flex-col items-center justify-center p-4 sm:p-6"
  >
    <div class="w-full max-w-4xl space-y-5">
      <!-- الترويسة الزجاجية العلوية -->
      <div class="dashboard-luminous-hero p-5 sm:p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-center gap-4">
            <div
              class="w-13 h-13 p-3 rounded-2xl dashboard-icon-gem flex items-center justify-center shrink-0"
            >
              <ComputerDesktopIcon class="w-7 h-7" />
            </div>
            <div>
              <h1 class="text-xl sm:text-2xl font-extrabold text-text-primary">
                بدء وردية نقطة البيع
              </h1>
              <p class="text-xs sm:text-sm text-text-secondary mt-0.5">
                أهلاً بك يا
                <strong class="text-text-primary">{{ currentUserName }}</strong>
                —
                <span v-if="isSingleAutoSelected">
                  تم تحديد نقطة البيع تلقائياً، أدخل العهدة الافتتاحية واضغط Enter للبدء فوراً.
                </span>
                <span v-else>
                  اختر نقطة البيع المتاحة وأدخل العهدة الافتتاحية في الدرج لبدء البيع.
                </span>
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <AppButton
              variant="secondary"
              :disabled="loadingTerminals || submitting"
              @click="loadAvailableTerminals"
            >
              <span class="inline-flex items-center gap-1.5">
                <ArrowPathIcon class="w-4 h-4" :class="{ 'animate-spin': loadingTerminals }" />
                <span>تحديث</span>
              </span>
            </AppButton>

            <AppButton
              v-if="authStore.can('sales.terminals.view')"
              variant="secondary"
              :disabled="submitting"
              @click="goToTerminalsSettings"
            >
              <span class="inline-flex items-center gap-1.5">
                <Cog6ToothIcon class="w-4 h-4" />
                <span>إعدادات النقاط</span>
              </span>
            </AppButton>

            <AppButton variant="secondary" :disabled="submitting" @click="goBackToDashboard">
              <span class="inline-flex items-center gap-1.5">
                <HomeIcon class="w-4 h-4" />
                <span>خروج</span>
              </span>
            </AppButton>
          </div>
        </div>
      </div>

      <!-- حالة تحميل النقاط المتاحة -->
      <div
        v-if="loadingTerminals && availableTerminals.length === 0"
        class="bg-surface-section rounded-2xl border border-surface-border p-10 text-center space-y-3"
      >
        <ArrowPathIcon class="w-8 h-8 text-primary mx-auto animate-spin" />
        <p class="text-sm font-bold text-text-secondary">جاري تحميل نقاط البيع المتاحة...</p>
      </div>

      <!-- حالة عدم وجود أي نقطة بيع متاحة أو انشغال جميع النقاط -->
      <div
        v-else-if="availableTerminals.length === 0 || freeTerminals.length === 0"
        class="bg-surface-section rounded-2xl border border-surface-border p-6 sm:p-8 space-y-6"
      >
        <div class="flex flex-col items-center text-center max-w-lg mx-auto space-y-3">
          <div
            class="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center"
          >
            <ExclamationTriangleIcon class="w-7 h-7" />
          </div>

          <h2 class="text-lg font-extrabold text-text-primary">
            {{
              availableTerminals.length === 0
                ? 'لا توجد نقاط بيع متاحة لحسابك حالياً'
                : 'جميع نقاط البيع المصرّح لك بها مشغولة حالياً'
            }}
          </h2>

          <p class="text-sm text-text-muted leading-relaxed">
            {{
              availableTerminals.length === 0
                ? 'تأكد من تفعيل نقطة بيع واحدة على الأقل وإتاحة صلاحية التشغيل لحسابك من شاشة إعدادات نقاط البيع.'
                : 'توجد ورديات مفتوحة حالياً على كافة النقاط المتاحة لك. انتظر إغلاق إحدى الورديات ثم اضغط تحديث.'
            }}
          </p>

          <div class="flex items-center justify-center gap-3 pt-2 flex-wrap">
            <AppButton :disabled="loadingTerminals" @click="loadAvailableTerminals">
              <span class="inline-flex items-center gap-1.5">
                <ArrowPathIcon class="w-4 h-4" :class="{ 'animate-spin': loadingTerminals }" />
                <span>إعادة الفحص</span>
              </span>
            </AppButton>

            <AppButton
              v-if="authStore.can('sales.terminals.view')"
              variant="secondary"
              @click="goToTerminalsSettings"
            >
              الانتقال لإعدادات نقاط البيع
            </AppButton>
          </div>
        </div>

        <!-- عرض النقاط المشغولة لمعرفة الكاشير الشاغل لكل نقطة -->
        <div v-if="availableTerminals.length > 0" class="pt-4 border-t border-surface-border">
          <div class="text-xs font-bold text-text-muted mb-3">حالة النقاط حالياً:</div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <TerminalSelectionCard
              v-for="terminal in availableTerminals"
              :key="terminal.id"
              :terminal="terminal"
              :is-selected="false"
            />
          </div>
        </div>
      </div>

      <!-- حالة توفر نقطة أو أكثر: نموذج فتح الوردية -->
      <form v-else class="space-y-5" @submit.prevent="handleOpenShift">
        <!-- أ. عرض النقاط: بطاقة ملخصة إن كانت نقطة واحدة وحيدة، أو شبكة بطاقات عند التعدد -->
        <div
          v-if="availableTerminals.length === 1 && selectedTerminal"
          class="bg-surface-section rounded-2xl border border-primary/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
        >
          <div class="flex items-center gap-3.5 min-w-0">
            <div
              class="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-sm"
            >
              <Squares2X2Icon v-if="selectedTerminal.ui_mode === 'touch_menu'" class="w-6 h-6" />
              <QrCodeIcon v-else class="w-6 h-6" />
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-base font-extrabold text-text-primary">
                  {{ selectedTerminal.name }}
                </span>
                <span
                  v-if="selectedTerminal.code"
                  class="text-xs font-mono font-bold px-2 py-0.5 rounded bg-surface-ground border border-surface-border text-text-secondary"
                  dir="ltr"
                >
                  {{ selectedTerminal.code }}
                </span>
                <AppBadge variant="success" size="xs" dot pill> محددة تلقائياً </AppBadge>
              </div>

              <div class="mt-1 flex items-center gap-3 text-xs text-text-muted flex-wrap">
                <span>المستودع: {{ selectedTerminal.warehouse?.name || '---' }}</span>
                <span v-if="selectedTerminal.cost_center?.name">
                  • مركز التكلفة: {{ selectedTerminal.cost_center.name }}
                </span>
              </div>
            </div>
          </div>

          <AppBadge
            :variant="selectedTerminal.ui_mode === 'touch_menu' ? 'primary' : 'info'"
            size="md"
            pill
          >
            {{
              selectedTerminal.ui_mode === 'touch_menu' ? 'مطعم / منيو لمس' : 'سوبرماركت / باركود'
            }}
          </AppBadge>
        </div>

        <div
          v-else
          class="bg-surface-section rounded-2xl border border-surface-border p-4 sm:p-5 space-y-3"
        >
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-sm font-extrabold text-text-primary">
              اختر نقطة البيع ({{ freeTerminals.length }} متاحة من {{ availableTerminals.length }})
            </h2>
            <span class="text-xs text-text-muted"> النقاط المقفولة عليها وردية مفتوحة حالياً </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <TerminalSelectionCard
              v-for="terminal in availableTerminals"
              :key="terminal.id"
              :terminal="terminal"
              :is-selected="selectedTerminalId === terminal.id"
              @select="selectTerminal"
            />
          </div>

          <p v-if="getFieldError('pos_terminal_id')" class="text-xs font-bold text-danger pt-1">
            {{ getFieldError('pos_terminal_id') }}
          </p>
        </div>

        <!-- ب. بطاقة العهدة الافتتاحية وزر البدء -->
        <div
          class="bg-surface-section rounded-2xl border border-surface-border p-5 sm:p-6 space-y-5 shadow-sm"
        >
          <div class="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <!-- حقل العهدة الافتتاحية -->
            <div class="md:col-span-6 space-y-2">
              <label
                for="shift-opening-cash"
                class="flex items-center justify-between text-sm font-bold text-text-secondary"
              >
                <span class="inline-flex items-center gap-1.5">
                  <BanknotesIcon class="w-4 h-4 text-primary" />
                  <span>العهدة الافتتاحية بالدرج (النقدية الموجودة) *</span>
                </span>
                <span class="text-[11px] font-medium text-text-muted">اضغط Enter للبدء</span>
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
                class="block w-full rounded-xl py-3.5 px-4 text-xl font-extrabold font-mono text-right bg-surface-card border text-text-primary placeholder:text-text-muted transition-all focus:outline-none focus:ring-2 disabled:opacity-60"
                :class="
                  getFieldError('opening_cash')
                    ? 'border-danger focus:border-danger focus:ring-danger/20'
                    : 'border-surface-border focus:border-primary focus:ring-primary/25'
                "
              />

              <p v-if="getFieldError('opening_cash')" class="text-xs font-bold text-danger">
                {{ getFieldError('opening_cash') }}
              </p>
              <p v-else class="text-[11px] text-text-muted">
                أدخل المبلغ النقدي الموجود فعلياً في درج الكاشير عند بداية الوردية (يمكن تركه 0).
              </p>
            </div>

            <!-- ملاحظات اختيارية -->
            <div class="md:col-span-6 space-y-2">
              <label for="shift-opening-notes" class="block text-sm font-bold text-text-secondary">
                ملاحظات فتح الوردية (اختياري)
              </label>
              <textarea
                id="shift-opening-notes"
                v-model="notes"
                rows="2"
                maxlength="1000"
                :disabled="submitting"
                placeholder="مثال: وردية الصباح، استلام الدرج بفئة صرف..."
                class="block w-full rounded-xl py-2.5 px-3.5 text-sm bg-surface-card border border-surface-border text-text-primary placeholder:text-text-muted transition-all focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60 resize-none"
              ></textarea>
              <p v-if="getFieldError('notes')" class="text-xs font-bold text-danger">
                {{ getFieldError('notes') }}
              </p>
            </div>
          </div>

          <!-- رسالة خطأ عامة إن وُجدت -->
          <div
            v-if="generalError"
            class="rounded-xl p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2"
          >
            <ExclamationTriangleIcon class="w-4 h-4 shrink-0" />
            <span>{{ generalError }}</span>
          </div>

          <!-- شريط التأكيد -->
          <div
            class="pt-4 border-t border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div class="text-xs text-text-muted">
              <template v-if="selectedTerminal">
                النقطة المختارة:
                <strong class="text-text-primary">{{ selectedTerminal.name }}</strong>
              </template>
              <template v-else> يرجى اختيار نقطة بيع متاحة أعلاه للمتابعة. </template>
            </div>

            <AppButton type="submit" :disabled="!canSubmit" class="w-full sm:w-auto min-w-[200px]">
              <span class="inline-flex items-center justify-center gap-2">
                <ArrowPathIcon v-if="submitting" class="w-4 h-4 animate-spin" />
                <PlayIcon v-else class="w-4 h-4" />
                <span>{{ submitting ? 'جاري فتح الوردية...' : 'بدء الوردية والدخول للبيع' }}</span>
              </span>
            </AppButton>
          </div>
        </div>
      </form>
    </div>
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
  Cog6ToothIcon,
  ComputerDesktopIcon,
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
const { availableTerminals, loading: loadingTerminals } = storeToRefs(posTerminalStore)

// -- حالة البوابة والنموذج --
const isInitializing = ref(true)
const selectedTerminalId = ref(null)
const openingCash = ref('0')
const notes = ref('')
const generalError = ref('')
const openingCashInputRef = ref(null)

// -- خصائص محسوبة --
const currentUserName = computed(
  () => authStore.user?.full_name || authStore.user?.name || authStore.user?.username || 'الكاشير',
)

const freeTerminals = computed(() =>
  (availableTerminals.value || []).filter((terminal) => !terminal.is_occupied),
)

const selectedTerminal = computed(
  () => freeTerminals.value.find((t) => t.id === selectedTerminalId.value) || null,
)

const isSingleAutoSelected = computed(
  () => freeTerminals.value.length === 1 && Boolean(selectedTerminal.value),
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
  if (!terminal || terminal.is_occupied) return
  selectedTerminalId.value = terminal.id
  generalError.value = ''
  posShiftStore.resetValidationErrors()
  focusOpeningCash()
}

// -- جلب نقاط البيع المتاحة والتحديد التلقائي للنقطة الواحدة --
const loadAvailableTerminals = async () => {
  generalError.value = ''
  try {
    await posTerminalStore.fetchAvailableTerminals()

    const availableFree = freeTerminals.value

    if (availableFree.length === 1) {
      // حالة النقطة الواحدة المتاحة: تحديد تلقائي وتركيز فوري على العهدة الافتتاحية
      selectedTerminalId.value = availableFree[0].id
      await focusOpeningCash()
    } else if (
      selectedTerminalId.value &&
      !availableFree.some((t) => t.id === selectedTerminalId.value)
    ) {
      selectedTerminalId.value = null
    }
  } catch (err) {
    toast.error(posTerminalStore.error || 'تعذر تحميل نقاط البيع المتاحة.')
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
    if (!hasOpenShift.value && isSingleAutoSelected.value) {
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
    toast.success(`تم فتح الوردية بنجاح على نقطة البيع: ${selectedTerminal.value.name}`)
    openingCash.value = '0'
    notes.value = ''
    emit('shift-ready', openedShift)
  } catch (err) {
    const message = err.response?.data?.message || posShiftStore.error || 'تعذر فتح الوردية.'
    generalError.value = message

    if (err.response?.status !== 422) {
      toast.error(message)
    }

    // تحديث قائمة النقاط فوراً في حال سبق كاشير آخر بفتح نفس النقطة لحظياً
    await loadAvailableTerminals()
  }
}

// عند إغلاق الوردية من داخل شاشة الكاشير، نعيد تحميل النقاط المتاحة تلقائياً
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
  router.push({ name: 'sales.dashboard' })
}

onMounted(() => {
  initializeGate()
})

defineExpose({
  refreshGate: initializeGate,
})
</script>
