<!-- src/modules/clinic/views/consultation/components/DoctorMiniQueue.vue -->
<template>
  <div
    class="rounded-2xl bg-surface-section border border-surface-border shadow-sm overflow-hidden flex flex-col"
    dir="rtl"
  >
    <!-- ترويسة الطابور المصغّر -->
    <div
      class="px-4 py-3 bg-surface-header/60 border-b border-surface-border flex items-center justify-between gap-2"
    >
      <div class="flex items-center gap-2 min-w-0">
        <UsersIcon class="w-4 h-4 text-primary shrink-0" />
        <h2 class="text-sm font-extrabold text-text-primary truncate">طابور العيادة</h2>
      </div>

      <span
        class="min-w-[26px] h-6 px-2 rounded-full text-xs font-mono font-black flex items-center justify-center shrink-0"
        :class="
          waitingQueue.length > 0
            ? 'bg-primary text-white shadow-xs'
            : 'bg-surface-ground text-text-muted border border-surface-border'
        "
      >
        {{ waitingQueue.length }}
      </span>
    </div>

    <!-- قائمة المنتظرين القادمين -->
    <div class="p-3 space-y-2 max-h-[540px] overflow-y-auto">
      <!-- حالة عدم اختيار وردية -->
      <div v-if="!selectedShift" class="py-10 text-center space-y-1">
        <p class="text-xs font-bold text-text-secondary">لا توجد وردية محددة</p>
        <p class="text-[11px] text-text-muted">سيظهر طابور المرضى هنا فور توفر وردية نشطة.</p>
      </div>

      <!-- حالة التحميل الأولي -->
      <div v-else-if="loading && waitingQueue.length === 0" class="space-y-2">
        <div
          v-for="n in 4"
          :key="n"
          class="h-16 rounded-xl bg-surface-card border border-surface-border dashboard-shimmer"
        ></div>
      </div>

      <!-- حالة عدم وجود منتظرين -->
      <div v-else-if="waitingQueue.length === 0" class="py-10 px-2 text-center space-y-1.5">
        <CheckCircleIcon class="w-8 h-8 text-emerald-500/70 mx-auto" />
        <p class="text-xs font-extrabold text-text-secondary">لا يوجد مرضى بانتظار الدخول حالياً</p>
        <p class="text-[11px] text-text-muted">
          أي مريض يُسجل حضوره في الاستقبال سيظهر هنا تلقائياً.
        </p>
      </div>

      <!-- بطاقات المرضى المنتظرين (بسيطة وخالية من الضجيج) -->
      <template v-else>
        <div
          v-for="(visit, index) in waitingQueue"
          :key="visit.id"
          class="rounded-xl p-2.5 bg-surface-card border border-surface-border border-r-4 transition-all"
          :class="[
            getCardAccentClass(visit),
            canPickVisit ? 'hover:border-primary/70' : '',
            callingVisitId !== null && Number(callingVisitId) === Number(visit.id)
              ? 'opacity-60 pointer-events-none'
              : '',
          ]"
        >
          <div class="flex items-start justify-between gap-2">
            <!-- رقم الدور + اسم المريض -->
            <div class="flex items-start gap-2.5 min-w-0 flex-1">
              <div
                class="min-w-[54px] px-1.5 py-1 rounded-lg border text-center font-mono text-xs font-black shrink-0"
                :class="getTicketBadgeClass(visit)"
                dir="ltr"
              >
                {{ visit.queue_number }}
              </div>

              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs sm:text-sm font-extrabold text-text-primary truncate">
                    {{ visit.patient?.full_name || `مريض #${visit.patient_id}` }}
                  </span>

                  <span
                    v-if="visit.patient?.has_medical_alerts"
                    class="w-2 h-2 rounded-full bg-rose-500 shrink-0"
                    title="يوجد تنبيه طبي / حساسية في ملف المريض"
                  ></span>
                </div>

                <!-- شارات الأولوية الصريحة (بنفسجي للمراجعة / أحمر للطوارئ) -->
                <div class="flex flex-wrap items-center gap-1">
                  <span
                    v-if="visit.status === 'ready_for_review'"
                    class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/35"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse"></span>
                    <span>أولوية مراجعة</span>
                  </span>

                  <AppBadge
                    v-if="visit.booking_source === 'emergency'"
                    variant="danger"
                    size="xs"
                    pill
                  >
                    طوارئ
                  </AppBadge>

                  <span
                    v-if="index === 0"
                    class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                  >
                    التالي
                  </span>

                  <span
                    v-if="ageLabel(visit.patient)"
                    class="text-[10px] font-semibold text-text-muted"
                  >
                    {{ ageLabel(visit.patient) }}
                  </span>
                </div>

                <p
                  v-if="visit.chief_complaint"
                  class="text-[11px] text-text-muted truncate"
                  :title="visit.chief_complaint"
                >
                  {{ visit.chief_complaint }}
                </p>
              </div>
            </div>

            <!-- زر استدعاء مباشر لهذا المريض (يظهر فقط عند خلو الغرفة) -->
            <button
              v-if="canPickVisit"
              type="button"
              :disabled="callingVisitId !== null"
              @click="$emit('call-visit', visit)"
              class="px-2 py-1 rounded-lg text-[11px] font-extrabold bg-emerald-600/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 hover:bg-emerald-600 hover:text-white transition-all cursor-pointer shrink-0 disabled:opacity-45"
              title="استدعاء هذا المريض للدخول الآن"
            >
              دخول
            </button>
          </div>
        </div>
      </template>
    </div>

    <!-- شريط سفلي مختصر: المحوّلون للمعمل والمكتملون اليوم -->
    <div
      v-if="selectedShift"
      class="border-t border-surface-border bg-surface-header/35 p-3 space-y-2"
    >
      <div class="grid grid-cols-2 gap-2">
        <!-- عداد في المعمل (قابل للفتح لعرض أسماء من في المعمل سريعاً) -->
        <button
          type="button"
          :disabled="pendingLabVisits.length === 0"
          @click="showLabList = !showLabList"
          class="px-2.5 py-2 rounded-xl border text-right transition-all flex items-center justify-between gap-1.5"
          :class="
            pendingLabVisits.length > 0
              ? 'bg-sky-500/10 border-sky-500/35 text-sky-800 dark:text-sky-300 cursor-pointer hover:bg-sky-500/15'
              : 'bg-surface-section border-surface-border text-text-muted cursor-default'
          "
        >
          <span class="inline-flex items-center gap-1 text-[11px] font-bold truncate">
            <BeakerIcon class="w-3.5 h-3.5 shrink-0" />
            <span>في المعمل</span>
          </span>
          <span class="font-mono text-xs font-black">{{ pendingLabVisits.length }}</span>
        </button>

        <!-- من انتهى اليوم: يُفتح كشفه ويُعدّل دون المساس بالدور -->
        <button
          type="button"
          :disabled="finishedVisits.length === 0"
          :aria-expanded="showFinishedList"
          class="px-2.5 py-2 rounded-xl bg-surface-section border border-surface-border flex items-center justify-between gap-1.5 text-text-secondary"
          :class="
            finishedVisits.length > 0 ? 'cursor-pointer hover:border-primary' : 'cursor-default'
          "
          @click="showFinishedList = !showFinishedList"
        >
          <span class="inline-flex items-center gap-1 text-[11px] font-bold truncate">
            <CheckCircleIcon class="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>انتهوا</span>
          </span>
          <span class="font-mono text-xs font-black text-text-primary">
            {{ finishedVisits.length }}
          </span>
        </button>
      </div>

      <div
        v-if="showFinishedList && finishedVisits.length > 0"
        class="pt-2 border-t border-surface-border/70 space-y-1.5 max-h-64 overflow-y-auto"
      >
        <button
          v-for="visit in finishedVisits"
          :key="visit.id"
          type="button"
          class="w-full min-h-11 px-2.5 py-1.5 rounded-lg bg-surface-section border border-surface-border hover:border-primary text-right cursor-pointer"
          @click="$emit('edit-finished', visit)"
        >
          <span class="block text-xs font-bold text-text-primary truncate">
            {{ visit.patient?.full_name }}
          </span>
          <span class="block text-[11px] text-text-muted truncate">
            {{ visit.diagnosis || 'دون تشخيص' }}
          </span>
        </button>
      </div>

      <!-- قائمة مصغرة قابلة للطي للمرضى الموجودين حالياً في المعمل -->
      <div
        v-if="showLabList && pendingLabVisits.length > 0"
        class="pt-2 border-t border-surface-border/70 space-y-1.5 max-h-36 overflow-y-auto"
      >
        <div
          v-for="labVisit in pendingLabVisits"
          :key="labVisit.id"
          class="px-2.5 py-1.5 rounded-lg bg-surface-section border border-sky-500/25 flex items-center justify-between gap-2 text-[11px]"
        >
          <span class="font-bold text-text-primary truncate">
            {{ labVisit.patient?.full_name }}
          </span>
          <span class="font-mono font-extrabold text-sky-700 dark:text-sky-300 shrink-0" dir="ltr">
            {{ labVisit.queue_number }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { UsersIcon, BeakerIcon, CheckCircleIcon } from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import { ageLabel } from '@/modules/clinic/card'

const props = defineProps({
  selectedShift: { type: Object, default: null },
  waitingQueue: { type: Array, default: () => [] },
  pendingLabVisits: { type: Array, default: () => [] },
  finishedVisits: { type: Array, default: () => [] },
  isRoomOccupied: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  callingVisitId: { type: [Number, String, null], default: null },
})

defineEmits(['call-visit', 'edit-finished'])

const clinicAuthStore = useClinicAuthStore()
const showLabList = ref(false)
const showFinishedList = ref(false)

watch(
  () => props.pendingLabVisits.length,
  (len) => {
    if (len === 0) showLabList.value = false
  },
)

const canPickVisit = computed(() => {
  if (!props.selectedShift || props.isRoomOccupied) return false
  if (props.selectedShift.status === 'paused' || props.selectedShift.status === 'closed') {
    return false
  }
  return clinicAuthStore.can('clinic.visits.call_next')
})

const getCardAccentClass = (visit) => {
  if (visit.booking_source === 'emergency') return 'border-r-rose-500'
  if (visit.status === 'ready_for_review') return 'border-r-purple-500'
  return 'border-r-amber-500'
}

const getTicketBadgeClass = (visit) => {
  if (visit.booking_source === 'emergency') {
    return 'bg-rose-500/12 border-rose-500/40 text-rose-700 dark:text-rose-300'
  }
  if (visit.status === 'ready_for_review') {
    return 'bg-purple-500/15 border-purple-500/40 text-purple-700 dark:text-purple-300'
  }
  return 'bg-amber-500/12 border-amber-500/35 text-amber-800 dark:text-amber-300'
}
</script>
