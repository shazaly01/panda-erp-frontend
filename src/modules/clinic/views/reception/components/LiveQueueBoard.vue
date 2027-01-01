<!-- src/modules/clinic/views/reception/components/LiveQueueBoard.vue -->
<template>
  <div class="space-y-4" dir="rtl">
    <!-- =======================================================
           1. شريط حالة غرفة الكشف (المريض الموجود عند الطبيب حالياً)
           ======================================================= -->
    <div
      v-if="selectedShift && inConsultationVisit"
      class="rounded-2xl p-4 border-2 border-emerald-500/50 bg-emerald-500/10 dark:bg-emerald-950/35 shadow-sm space-y-3"
    >
      <div class="flex items-start sm:items-center gap-3 min-w-0">
        <div
          class="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-mono text-lg font-black tracking-wider shadow-sm shrink-0"
          dir="ltr"
        >
          {{ inConsultationVisit.queue_number }}
        </div>

        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300"
            >
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>داخل غرفة الطبيب الآن</span>
            </span>

            <span
              v-if="inConsultationVisit.entered_at"
              class="text-[11px] font-mono font-bold text-text-muted"
              dir="ltr"
            >
              منذ {{ extractClock(inConsultationVisit.entered_at) }}
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-base font-extrabold text-text-primary truncate">
              {{ inConsultationVisit.patient?.full_name }}
            </h3>
            <span
              v-if="inConsultationVisit.patient?.file_number"
              class="text-[11px] font-mono font-bold text-text-secondary bg-surface-section/80 px-1.5 py-0.5 rounded border border-surface-border"
              dir="ltr"
            >
              {{ inConsultationVisit.patient.file_number }}
            </span>
            <AppBadge
              v-if="inConsultationVisit.patient?.has_medical_alerts"
              variant="danger"
              size="xs"
              pill
            >
              تنبيه طبي
            </AppBadge>
          </div>

          <p
            v-if="inConsultationVisit.chief_complaint"
            class="text-xs text-text-secondary truncate"
          >
            الشكوى: {{ inConsultationVisit.chief_complaint }}
          </p>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row gap-2">
        <button
          v-if="canAdvance"
          type="button"
          :disabled="busyVisitId !== null"
          class="flex-1 min-w-0 h-14 px-5 rounded-xl text-base font-extrabold bg-primary text-white hover:bg-primary-dark shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          @click="$emit('next', inConsultationVisit)"
        >
          <ArrowRightOnRectangleIcon class="w-5 h-5 shrink-0" />
          <span class="truncate">
            {{ nextVisit ? `التالي: ${nextVisit.patient?.full_name}` : 'خرج المريض' }}
          </span>
        </button>

        <div class="flex gap-2">
          <button
            v-if="canEditCard"
            type="button"
            :disabled="busyVisitId !== null"
            class="flex-1 h-14 px-4 rounded-xl text-sm font-bold bg-surface-section text-text-secondary border border-surface-border whitespace-nowrap cursor-pointer disabled:opacity-45"
            @click="$emit('edit-card', inConsultationVisit)"
          >
            الكرت
          </button>
          <button
            v-if="canSendToLab"
            type="button"
            :disabled="busyVisitId !== null"
            class="flex-1 h-14 px-4 rounded-xl text-sm font-bold bg-surface-section text-text-secondary border border-surface-border whitespace-nowrap cursor-pointer disabled:opacity-45"
            @click="$emit('send-to-lab', inConsultationVisit)"
          >
            ذهب للفحص
          </button>
          <button
            v-if="canSkip"
            type="button"
            :disabled="busyVisitId !== null"
            class="flex-1 h-14 px-4 rounded-xl text-sm font-bold bg-surface-section text-text-secondary border border-surface-border whitespace-nowrap cursor-pointer disabled:opacity-45"
            @click="$emit('skip-late', inConsultationVisit)"
          >
            لم يدخل
          </button>
        </div>
      </div>
    </div>

    <!-- حالة الغرفة خالية -->
    <div
      v-else-if="selectedShift"
      class="rounded-2xl p-4 bg-surface-section border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
    >
      <div class="flex items-center gap-2">
        <span
          class="w-2.5 h-2.5 rounded-full"
          :class="selectedShift.status === 'paused' ? 'bg-amber-500' : 'bg-emerald-500'"
        ></span>
        <span class="font-bold text-text-secondary">
          <template v-if="selectedShift.status === 'paused'">
            الوردية متوقفة مؤقتاً — الغرفة متوقفة عن الاستدعاء حالياً
          </template>
          <template v-else-if="selectedShift.status === 'closed'"> الوردية مغلقة نهائياً </template>
          <template v-else> غرفة الكشف خالية وجاهزة لاستقبال المريض التالي </template>
        </span>
      </div>

      <button
        v-if="nextVisit && canCallNext"
        type="button"
        :disabled="busyVisitId !== null"
        class="min-w-0 h-14 px-6 rounded-xl text-base font-extrabold bg-primary text-white hover:bg-primary-dark shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
        @click="$emit('call-next', nextVisit)"
      >
        <ArrowRightOnRectangleIcon class="w-5 h-5 shrink-0" />
        <span class="truncate">أدخل: {{ nextVisit.patient?.full_name }}</span>
      </button>
    </div>

    <slot name="after-room" />

    <!-- =======================================================
           2. حاوية الطابور الحي والتبويبات الأربعة
           ======================================================= -->
    <div
      class="rounded-2xl bg-surface-section border border-surface-border shadow-sm overflow-hidden"
    >
      <!-- شريط التبويبات + بحث سريع داخل الطابور -->
      <div class="p-3 sm:p-4 bg-surface-header/45 border-b border-surface-border space-y-3">
        <!-- التبويبات الأربعة الصريحة -->
        <div class="grid grid-cols-2 xl:grid-cols-4 gap-2">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            @click="activeTab = tab.key"
            class="px-3 py-2.5 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between gap-2 select-none"
            :class="getTabButtonClass(tab)"
          >
            <div class="min-w-0">
              <span class="block text-xs font-extrabold truncate">{{ tab.label }}</span>
              <span class="block text-[10px] opacity-80 truncate">{{ tab.subtitle }}</span>
            </div>

            <span
              class="min-w-[26px] h-6 px-1.5 rounded-full text-xs font-mono font-black flex items-center justify-center shrink-0"
              :class="getTabCounterClass(tab)"
            >
              {{ tab.count }}
            </span>
          </button>
        </div>

        <!-- شريط البحث الداخلي السريع في التبويب النشط -->
        <div
          v-if="selectedShift"
          class="flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div class="relative flex-1">
            <MagnifyingGlassIcon
              class="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              v-model="queueSearch"
              type="text"
              autocomplete="off"
              placeholder="تصفية سريعة داخل القائمة برقم الدور، اسم المريض، أو رقم الهاتف..."
              class="block w-full h-11 rounded-lg pr-9 pl-8 bg-surface-section border border-surface-border text-xs font-bold text-text-primary placeholder:text-text-muted/65 placeholder:font-normal focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
            <button
              v-if="queueSearch"
              type="button"
              @click="queueSearch = ''"
              class="absolute left-2 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-danger cursor-pointer"
              title="مسح التصفية"
            >
              <XMarkIcon class="w-4 h-4" />
            </button>
          </div>

          <span
            v-if="activeTab === 'active' && !isSearchFiltering && activeWaitingQueue.length > 1"
            class="text-[11px] font-semibold text-text-muted shrink-0"
          >
            لتغيير الترتيب افتح «المزيد» في بطاقة المريض
          </span>
          <span v-else-if="isSearchFiltering" class="text-[11px] font-bold text-primary shrink-0">
            نتائج التصفية: {{ displayedVisits.length }} من {{ currentTabRawVisits.length }}
          </span>
        </div>
      </div>

      <!-- محتوى القائمة -->
      <div class="p-3 sm:p-4">
        <!-- حالة عدم اختيار وردية -->
        <div v-if="!selectedShift" class="py-14 text-center space-y-2">
          <QueueListIcon class="w-10 h-10 text-text-muted/60 mx-auto" />
          <p class="text-sm font-extrabold text-text-secondary">لم يتم تحديد وردية لعرض طابورها</p>
          <p class="text-xs text-text-muted">
            اختر إحدى الورديات المفتوحة من الشريط العلوي لعرض الطابور الحي وإدارة المرضى.
          </p>
        </div>

        <!-- حالة التحميل الأولي -->
        <div v-else-if="loading" class="space-y-3">
          <div
            v-for="n in 4"
            :key="n"
            class="h-24 rounded-xl bg-surface-card border border-surface-border dashboard-shimmer"
          ></div>
        </div>

        <!-- حالة القائمة الفارغة -->
        <div v-else-if="displayedVisits.length === 0" class="py-12 text-center space-y-2">
          <p class="text-sm font-extrabold text-text-secondary">
            {{
              isSearchFiltering ? 'لا توجد نتائج مطابقة لتصفية البحث' : currentTabEmptyState.title
            }}
          </p>
          <p class="text-xs text-text-muted">
            {{
              isSearchFiltering
                ? 'جرّب مسح نص التصفية لعرض جميع مرضى هذا التبويب.'
                : currentTabEmptyState.subtitle
            }}
          </p>
          <button
            v-if="isSearchFiltering"
            type="button"
            @click="queueSearch = ''"
            class="mt-2 px-3 py-1.5 rounded-lg text-xs font-bold bg-surface-ground border border-surface-border text-primary hover:border-primary cursor-pointer"
          >
            مسح التصفية
          </button>
        </div>

        <!-- قائمة بطاقات المرضى -->
        <div v-else class="space-y-2.5">
          <QueueVisitCard
            v-for="(visit, index) in displayedVisits"
            :key="visit.id"
            :visit="visit"
            :is-busy="busyVisitId !== null && Number(busyVisitId) === Number(visit.id)"
            :is-first="index === 0"
            :is-last="index === displayedVisits.length - 1"
            :show-reorder-controls="activeTab === 'active'"
            :reorder-disabled="isSearchFiltering"
            :is-room-occupied="Boolean(inConsultationVisit)"
            :shift-status="selectedShift?.status || 'active'"
            @review-link="$emit('review-link', $event)"
            @edit-card="$emit('edit-card', $event)"
            @follow-up="$emit('follow-up', $event)"
            @change-appointment="$emit('change-appointment', $event)"
            @check-in="$emit('check-in', $event)"
            @confirm="$emit('confirm', $event)"
            @call-next="$emit('call-next', $event)"
            @skip-late="$emit('skip-late', $event)"
            @cancel="$emit('cancel', $event)"
            @move-up="$emit('move-up', { visit: $event, index })"
            @move-down="$emit('move-down', { visit: $event, index })"
            @upload-lab-result="$emit('upload-lab-result', $event)"
            @ready-for-review="$emit('ready-for-review', $event)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  QueueListIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import QueueVisitCard from './QueueVisitCard.vue'

const props = defineProps({
  selectedShift: { type: Object, default: null },
  inConsultationVisit: { type: Object, default: null },
  activeWaitingQueue: { type: Array, default: () => [] },
  preBookedVisits: { type: Array, default: () => [] },
  pendingLabVisits: { type: Array, default: () => [] },
  lateAndCompletedVisits: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  busyVisitId: { type: [Number, String, null], default: null },
})

defineEmits([
  'next',
  'send-to-lab',
  'review-link',
  'edit-card',
  'follow-up',
  'change-appointment',
  'check-in',
  'confirm',
  'call-next',
  'skip-late',
  'cancel',
  'move-up',
  'move-down',
  'upload-lab-result',
  'ready-for-review',
])

const clinicAuthStore = useClinicAuthStore()
const canCallNext = computed(() => clinicAuthStore.can('clinic.visits.call_next'))
const canAdvance = computed(
  () => canCallNext.value && clinicAuthStore.can('clinic.visits.complete'),
)
const canSendToLab = computed(() => clinicAuthStore.can('clinic.visits.send_to_lab'))
const canEditCard = computed(() => clinicAuthStore.can('clinic.visits.update'))
const canSkip = computed(() => clinicAuthStore.can('clinic.visits.update'))

// من سيدخل الآن؛ لا أحد إذا كانت الوردية متوقفة
const nextVisit = computed(() =>
  props.selectedShift?.status === 'paused' ? null : props.activeWaitingQueue[0] || null,
)

const activeTab = ref('active') // 'active' | 'pre_booked' | 'pending_lab' | 'late_completed'
const queueSearch = ref('')

// مسح التصفية الداخلية عند تبديل الوردية
watch(
  () => props.selectedShift?.id,
  () => {
    queueSearch.value = ''
  },
)

const tabs = computed(() => [
  {
    key: 'active',
    label: 'الطابور النشط',
    subtitle: 'انتظار وأولوية مراجعة',
    count: props.activeWaitingQueue.length,
    accent: 'primary',
  },
  {
    key: 'pre_booked',
    label: 'حجوزات مسبقة',
    subtitle: 'بانتظار تسجيل الحضور',
    count: props.preBookedVisits.length,
    accent: 'info',
  },
  {
    key: 'pending_lab',
    label: 'في المعمل',
    subtitle: 'رفع نتائج وإرجاع للطبيب',
    count: props.pendingLabVisits.length,
    accent: 'lab',
  },
  {
    key: 'late_completed',
    label: 'متأخرون ومكتملون',
    subtitle: 'متابعة المؤجلين والمنتهين',
    count: props.lateAndCompletedVisits.length,
    accent: 'neutral',
  },
])

const currentTabRawVisits = computed(() => {
  switch (activeTab.value) {
    case 'pre_booked':
      return props.preBookedVisits
    case 'pending_lab':
      return props.pendingLabVisits
    case 'late_completed':
      return props.lateAndCompletedVisits
    default:
      return props.activeWaitingQueue
  }
})

const isSearchFiltering = computed(() => queueSearch.value.trim().length > 0)

const displayedVisits = computed(() => {
  const list = currentTabRawVisits.value
  const term = queueSearch.value.trim().toLowerCase()
  if (!term) return list

  return list.filter((visit) => {
    const haystacks = [
      visit.queue_number,
      visit.visit_code,
      visit.patient?.full_name,
      visit.patient?.phone,
      visit.patient?.file_number,
      visit.chief_complaint,
    ]
    return haystacks.some((val) =>
      String(val ?? '')
        .toLowerCase()
        .includes(term),
    )
  })
})

const emptyStates = {
  active: {
    title: 'لا يوجد مرضى في طابور الانتظار حالياً',
    subtitle:
      'أصدر رقم دور جديد من صندوق الحجز السريع أو سجّل حضور مريض من تبويب الحجوزات المسبقة.',
  },
  pre_booked: {
    title: 'لا توجد حجوزات مسبقة بانتظار الحضور',
    subtitle: 'ستظهر هنا مواعيد تطبيق المرضى والحجوزات المسبقة لتأكيد حضورها فور وصول المريض.',
  },
  pending_lab: {
    title: 'لا يوجد مرضى محوّلون للمعمل حالياً',
    subtitle: 'عندما يحوّل الطبيب مريضاً للفحص سيظهر هنا لرفع النتيجة وإرجاعه بأولوية للطبيب.',
  },
  late_completed: {
    title: 'لا توجد حالات متأخرة أو مكتملة بعد في هذه الوردية',
    subtitle: 'تظهر هنا الزيارات المكتملة والمرضى المؤجلون لإعادة إدراجهم فور عودتهم.',
  },
}

const currentTabEmptyState = computed(() => emptyStates[activeTab.value] || emptyStates.active)

const getTabButtonClass = (tab) => {
  const isSelected = activeTab.value === tab.key
  if (isSelected) {
    if (tab.accent === 'lab') {
      return 'bg-sky-600 text-white border-sky-600 shadow-sm'
    }
    if (tab.accent === 'info') {
      return 'bg-sky-500 text-white border-sky-500 shadow-sm'
    }
    if (tab.accent === 'neutral') {
      return 'bg-slate-700 text-white border-slate-700 dark:bg-slate-600 dark:border-slate-500 shadow-sm'
    }
    return 'bg-primary text-white border-primary shadow-sm'
  }

  if (tab.accent === 'lab' && tab.count > 0) {
    return 'bg-surface-section border-sky-500/55 text-text-primary hover:border-sky-500'
  }

  return 'bg-surface-section border-surface-border text-text-secondary hover:border-primary/60 hover:text-text-primary'
}

const getTabCounterClass = (tab) => {
  const isSelected = activeTab.value === tab.key
  if (isSelected) {
    return 'bg-white/25 text-white'
  }
  if (tab.accent === 'lab' && tab.count > 0) {
    return 'bg-sky-500 text-white shadow-xs'
  }
  if (tab.accent === 'primary' && tab.count > 0) {
    return 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
  }
  if (tab.accent === 'info' && tab.count > 0) {
    return 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
  }
  return 'bg-surface-ground text-text-muted'
}

const extractClock = (dateTimeStr) => {
  if (!dateTimeStr) return ''
  const parts = String(dateTimeStr).split(' ')
  if (parts[1]) return parts[1].slice(0, 5)
  return String(dateTimeStr).slice(11, 16)
}

const switchTab = (tabKey) => {
  activeTab.value = tabKey
}

defineExpose({
  switchTab,
})
</script>
