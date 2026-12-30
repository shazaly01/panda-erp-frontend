<!-- src/modules/clinic/views/reception/components/FollowUpPrompt.vue -->
<!-- بعد حفظ الكرت والمريض ما زال أمام الموظف: موعد المراجعة بضغطة، ولا يوقف عمل الدور.
     ومن سيحجز لاحقاً يُحفظ تاريخ مراجعته ليذكّره به تطبيق المرضى -->
<template>
  <div
    class="rounded-2xl p-4 bg-success/10 border border-success/40 flex flex-col gap-3"
    :class="{ 'sm:flex-row sm:items-center sm:justify-between': !isChoosingDate }"
    dir="rtl"
  >
    <div class="min-w-0">
      <p class="text-xs font-bold text-text-muted">
        {{ isChoosingDate ? 'متى كتب الطبيب المراجعة؟' : 'حُفظ الكرت. هل كتب الطبيب مراجعة؟' }}
      </p>
      <p class="text-base font-extrabold text-text-primary truncate">
        {{ visit.patient?.full_name }}
      </p>
    </div>

    <div v-if="!isChoosingDate" class="flex flex-wrap gap-2 shrink-0">
      <button
        type="button"
        class="flex-1 h-12 px-5 rounded-xl text-base font-extrabold bg-primary text-white hover:bg-primary-dark shadow-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        @click="$emit('book', visit)"
      >
        <CalendarDaysIcon class="w-5 h-5" />
        <span>موعد المراجعة</span>
      </button>
      <button
        v-if="canPostpone"
        type="button"
        class="h-12 px-4 rounded-xl text-sm font-bold bg-surface-section text-primary border border-surface-border whitespace-nowrap cursor-pointer"
        @click="isChoosingDate = true"
      >
        سيحجز لاحقاً
      </button>
      <button
        type="button"
        class="h-12 px-4 rounded-xl text-sm font-bold bg-surface-section text-text-secondary border border-surface-border cursor-pointer"
        @click="$emit('dismiss')"
      >
        لا
      </button>
    </div>

    <template v-else>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          v-for="choice in choices"
          :key="choice.label"
          type="button"
          :disabled="saving"
          class="h-12 px-2 rounded-xl text-sm font-extrabold bg-surface-section text-text-secondary border border-surface-border hover:border-primary/60 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-55"
          @click="$emit('postpone', { visit, date: choice.date })"
        >
          {{ choice.label }}
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <label class="flex flex-1 items-center gap-2 text-sm font-bold text-text-secondary">
          <span class="whitespace-nowrap">أو يوم محدد</span>
          <input
            v-model="customDate"
            type="date"
            :min="tomorrow"
            :disabled="saving"
            dir="ltr"
            class="flex-1 min-w-36 h-12 rounded-xl px-3 bg-surface-card border border-surface-border text-sm font-mono font-bold text-text-primary text-center focus:border-primary focus:outline-none"
          />
        </label>
        <button
          type="button"
          :disabled="saving || !customDate || customDate < tomorrow"
          class="h-12 px-5 rounded-xl text-sm font-extrabold bg-primary text-white hover:bg-primary-dark cursor-pointer disabled:cursor-not-allowed disabled:opacity-55"
          @click="$emit('postpone', { visit, date: customDate })"
        >
          {{ saving ? 'جاري الحفظ...' : 'حفظ' }}
        </button>
        <button
          type="button"
          :disabled="saving"
          class="h-12 px-4 rounded-xl text-sm font-bold bg-surface-section text-text-secondary border border-surface-border cursor-pointer"
          @click="isChoosingDate = false"
        >
          رجوع
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { CalendarDaysIcon } from '@heroicons/vue/24/outline'
import { addDays, today } from '@/modules/clinic/dates'

const props = defineProps({
  visit: { type: Object, required: true },
  canPostpone: { type: Boolean, default: false },
  saving: { type: Boolean, default: false },
})

defineEmits(['book', 'postpone', 'dismiss'])

const isChoosingDate = ref(false)
const customDate = ref('')

const tomorrow = computed(() => addDays(today(), 1))

// «شهر» أربعة أسابيع كما في نافذة الموعد، فيبقى اليوم نفسه من الأسبوع
const choices = computed(() => [
  { label: 'بعد أسبوع', date: addDays(today(), 7) },
  { label: 'بعد أسبوعين', date: addDays(today(), 14) },
  { label: 'بعد 3 أسابيع', date: addDays(today(), 21) },
  { label: 'بعد شهر', date: addDays(today(), 28) },
])

// كرت مريض آخر يبدأ من السؤال الأول، بتاريخ الطبيب إن كتبه في النظام
watch(
  () => props.visit.id,
  () => {
    isChoosingDate.value = false
    customDate.value = props.visit.follow_up_date || ''
  },
  { immediate: true },
)
</script>
