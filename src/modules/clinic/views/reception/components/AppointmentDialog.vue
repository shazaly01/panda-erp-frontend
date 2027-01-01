<!-- src/modules/clinic/views/reception/components/AppointmentDialog.vue -->
<!-- نافذة الموعد الواحدة: حجز ليوم قادم، أو موعد مراجعة، أو تغيير موعد قائم. تُفتح عبر open() -->
<template>
  <AppDialog
    :model-value="isOpen"
    :title="title"
    size="xl"
    :loading="saving"
    @update:model-value="isOpen = false"
  >
    <div class="space-y-4" dir="rtl">
      <UpcomingAppointments v-if="!visit && patient" :patient-id="patient.id" readonly />

      <p v-if="visit" class="text-sm font-bold text-text-secondary">
        الموعد الحالي: {{ formatDay(visit.visit_date) }}
        <template v-if="visit.shift?.shift_label">({{ visit.shift.shift_label }})</template>
      </p>

      <label class="block space-y-1.5">
        <span class="text-xs font-bold text-text-secondary">الطبيب</span>
        <span class="flex items-center gap-3">
          <DoctorAvatar v-if="selectedDoctor" :doctor="selectedDoctor" class="w-12 h-12" />
          <select
            v-model="doctorId"
            :disabled="saving"
            class="block w-full h-12 rounded-xl px-3 bg-surface-card border border-surface-border text-sm font-bold text-text-primary focus:border-primary focus:outline-none"
          >
            <option v-if="doctorId === null" :value="null" disabled>اختر الطبيب</option>
            <option v-for="doctor in doctors" :key="doctor.id" :value="doctor.id">
              {{ doctor.full_name
              }}{{ doctor.specialty?.name ? ` (${doctor.specialty.name})` : '' }}
            </option>
          </select>
        </span>
      </label>

      <div v-if="doctorId !== null" class="space-y-1.5">
        <p class="text-xs font-bold text-text-secondary">متى؟</p>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            v-for="choice in timeChoices"
            :key="choice.label"
            type="button"
            :disabled="saving"
            class="h-12 px-2 rounded-xl text-sm font-extrabold border cursor-pointer"
            :class="
              fromDate === choice.date
                ? 'bg-primary text-white border-primary'
                : 'bg-surface-section text-text-secondary border-surface-border'
            "
            @click="chooseTime(choice.date)"
          >
            {{ choice.label }}
          </button>
        </div>
      </div>

      <p v-if="loadingSlots" class="py-6 text-center text-sm font-bold text-text-muted">
        جاري البحث عن الأيام المتاحة...
      </p>

      <div v-else-if="slotsError" class="p-3 rounded-xl bg-danger/10 space-y-2">
        <p class="text-sm font-bold text-danger">{{ slotsError }}</p>
        <AppButton variant="secondary" @click="loadSlots">أعد المحاولة</AppButton>
      </div>

      <p
        v-else-if="doctorId !== null && slots.length === 0"
        class="p-4 rounded-xl bg-warning/10 border border-warning/40 text-sm font-bold text-text-primary"
      >
        لا يوجد جدول دوام لهذا الطبيب في هذا المركز. يُضاف من «جداول دوام الأطباء».
      </p>

      <template v-else-if="fromDate !== null">
        <p
          v-if="availableCount === 0"
          class="p-4 rounded-xl bg-warning/10 border border-warning/40 text-sm font-bold text-text-primary"
        >
          لا يوجد يوم متاح من هذا التاريخ. اختر مدة أقرب أو طبيباً آخر.
        </p>

        <div v-else class="space-y-2" role="radiogroup" aria-label="الأيام المتاحة">
          <button
            v-for="slot in shownSlots"
            :key="slotKey(slot)"
            type="button"
            role="radio"
            :aria-checked="isSelected(slot)"
            :disabled="saving || slot.status !== 'available'"
            class="w-full min-h-14 px-4 py-2.5 rounded-xl border-2 text-right flex items-center justify-between gap-3 cursor-pointer disabled:cursor-not-allowed"
            :class="
              isSelected(slot)
                ? 'border-primary bg-primary/10'
                : 'border-surface-border bg-surface-section disabled:opacity-55'
            "
            @click="selectedSlot = slot"
          >
            <span class="min-w-0">
              <span class="block text-base font-extrabold text-text-primary">
                {{ formatDay(slot.date) }}
              </span>
              <span class="block text-xs font-bold text-text-muted">
                {{ slot.label }}
                <span class="font-mono" dir="ltr">{{ slot.start_time }}-{{ slot.end_time }}</span>
              </span>
            </span>
            <span class="text-sm font-bold text-text-secondary shrink-0">
              <template v-if="slot.status === 'full'">مكتمل</template>
              <template v-else>
                يحضر حوالي
                <span class="font-mono font-extrabold" dir="ltr">{{
                  slot.expected_entry_time
                }}</span>
              </template>
            </span>
          </button>

          <button
            v-if="slotsFromDate.length > shownSlots.length"
            type="button"
            class="w-full h-11 rounded-xl text-sm font-bold text-primary cursor-pointer"
            @click="shownCount += PAGE_SIZE"
          >
            أيام أخرى
          </button>
        </div>
      </template>

      <p v-if="errorText" class="p-3 rounded-xl text-sm font-bold bg-danger/10 text-danger">
        {{ errorText }}
      </p>
    </div>

    <template #footer>
      <AppButton size="lg" class="w-full" :disabled="!selectedSlot || saving" @click="save">
        {{ saveLabel }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import doctorService from '@/modules/clinic/services/doctor.service'
import visitService from '@/modules/clinic/services/visit.service'
import { addDays, formatDay, today } from '@/modules/clinic/dates'
import DoctorAvatar from '@/modules/clinic/components/DoctorAvatar.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import UpcomingAppointments from './UpcomingAppointments.vue'

const PAGE_SIZE = 4

const emit = defineEmits(['saved'])
const toast = useToast()

const isOpen = ref(false)
const patient = ref(null)
const visit = ref(null) // الموعد المراد تغييره، وفارغ عند الحجز الجديد
const centerId = ref(null)
const chiefComplaint = ref(null)
const cardAnswers = ref(null) // إجابات الكرت وتخصصها: { specialtyId, answers }
const isFollowUp = ref(false)
const doctorDate = ref(null) // تاريخ المراجعة إذا كتبه الطبيب في النظام

const doctors = ref([])
const doctorId = ref(null)
const selectedDoctor = computed(() =>
  doctors.value.find((item) => Number(item.id) === Number(doctorId.value)),
)
const slots = ref([])
const loadingSlots = ref(false)
const slotsError = ref('')

const fromDate = ref(null)
const selectedSlot = ref(null)
const shownCount = ref(PAGE_SIZE)

const saving = ref(false)
const errorText = ref('')
const mayHaveArrived = ref(false) // أُرسل الحجز وضاع رده، فنبحث عنه قبل إرساله ثانية

const title = computed(() => {
  const name = patient.value?.full_name || ''
  if (visit.value) return `تغيير موعد ${name}`
  return isFollowUp.value ? `موعد مراجعة ${name}` : `موعد ${name}`
})

// «شهر» أربعة أسابيع، فيبقى اليوم نفسه من الأسبوع
const timeChoices = computed(() => {
  const choices = [
    { label: 'بعد أسبوع', date: addDays(today(), 7) },
    { label: 'بعد أسبوعين', date: addDays(today(), 14) },
    { label: 'بعد شهر', date: addDays(today(), 28) },
  ]
  return doctorDate.value
    ? [{ label: 'حسب الطبيب', date: doctorDate.value }, ...choices]
    : [{ label: 'أقرب موعد', date: today() }, ...choices]
})

const slotKey = (slot) => `${slot.date}-${slot.schedule_id}`
const isSelected = (slot) =>
  selectedSlot.value !== null && slotKey(selectedSlot.value) === slotKey(slot)

const isCurrentAppointment = (slot) =>
  visit.value !== null &&
  slot.date === visit.value.visit_date &&
  Number(doctorId.value) === Number(visit.value.doctor_id) &&
  Number(slot.schedule_id) === Number(visit.value.shift?.schedule_id)

const slotsFromDate = computed(() =>
  slots.value.filter(
    (slot) =>
      slot.status !== 'closed' && slot.date >= fromDate.value && !isCurrentAppointment(slot),
  ),
)
const availableCount = computed(
  () => slotsFromDate.value.filter((slot) => slot.status === 'available').length,
)

// تكفي القائمة دائماً للوصول إلى أول يوم متاح، حتى إن سبقته أيام مكتملة
const shownSlots = computed(() => {
  const firstAvailable = slotsFromDate.value.findIndex((slot) => slot.status === 'available')
  return slotsFromDate.value.slice(0, Math.max(shownCount.value, firstAvailable + 1))
})

const saveLabel = computed(() => {
  if (saving.value) return 'جاري الحفظ...'
  if (!selectedSlot.value) return 'اختر اليوم'
  return `${errorText.value ? 'أعد المحاولة' : 'تأكيد'}: ${formatDay(selectedSlot.value.date)}`
})

const chooseTime = (date) => {
  fromDate.value = date
  shownCount.value = PAGE_SIZE
  errorText.value = ''
  selectedSlot.value = slotsFromDate.value.find((slot) => slot.status === 'available') || null
}

const loadSlots = async () => {
  const requestedDoctor = doctorId.value
  slots.value = []
  selectedSlot.value = null
  slotsError.value = ''
  if (requestedDoctor === null) return

  loadingSlots.value = true
  try {
    const response = await doctorService.availability(requestedDoctor, centerId.value)
    if (requestedDoctor !== doctorId.value) return
    slots.value = response.data?.data ?? []
    if (fromDate.value !== null) chooseTime(fromDate.value)
  } catch (err) {
    if (requestedDoctor !== doctorId.value) return
    slotsError.value = err.response?.data?.message || 'تعذر تحميل الأيام المتاحة، تحقق من الإنترنت.'
  } finally {
    if (requestedDoctor === doctorId.value) loadingSlots.value = false
  }
}

const loadDoctors = async () => {
  try {
    const response = await doctorService.get({
      all: 1,
      is_active: 1,
      medical_center_id: centerId.value,
    })
    doctors.value = response.data?.data ?? []
    if (doctorId.value === null && doctors.value.length === 1) doctorId.value = doctors.value[0].id
  } catch (err) {
    slotsError.value = err.response?.data?.message || 'تعذر تحميل قائمة الأطباء.'
  }
}

watch(doctorId, loadSlots)
watch(selectedSlot, () => {
  mayHaveArrived.value = false
})

// انقطاع أو خطأ من الخادم أو وسيط الشبكة (5xx): قد يكون الموعد حُفظ وضاع رده
const isResultUnknown = (err) => !err?.response || err.response.status >= 500

const readError = (err) => {
  if (isResultUnknown(err)) return 'لم يصل رد من الخادم، تحقق من الإنترنت ثم أعد المحاولة.'
  const firstField = Object.values(err.response.data?.errors || {})[0]
  return firstField?.[0] || err.response.data?.message || 'تعذر حفظ الموعد.'
}

const findSaved = async (slot) => {
  const response = await visitService.get({
    patient_id: patient.value.id,
    doctor_id: doctorId.value,
    visit_date: slot.date,
    status: 'booked',
    all: 1,
  })
  return (response.data?.data ?? []).find(
    (item) => Number(item.shift?.schedule_id) === Number(slot.schedule_id),
  )
}

// أسئلة الكرت تخص تخصصها، فلا تُرسل إذا اختير طبيب تخصص آخر
const answersForDoctor = () => {
  const doctor = selectedDoctor.value
  return cardAnswers.value && doctor?.specialty_id === cardAnswers.value.specialtyId
    ? cardAnswers.value.answers
    : []
}

const send = async (slot) => {
  const target = {
    doctor_id: Number(doctorId.value),
    visit_date: slot.date,
    schedule_id: Number(slot.schedule_id),
  }

  if (visit.value) return visitService.move(visit.value.id, target)

  if (mayHaveArrived.value) {
    const saved = await findSaved(slot)
    if (saved) return { data: { data: saved } }
  }

  return visitService.create({
    ...target,
    medical_center_id: Number(centerId.value),
    patient_id: Number(patient.value.id),
    booking_source: 'reception',
    chief_complaint: chiefComplaint.value,
    answers: answersForDoctor(),
  })
}

const save = async () => {
  const slot = selectedSlot.value
  if (!slot || saving.value) return

  saving.value = true
  errorText.value = ''
  try {
    const response = await send(slot)
    toast.success(
      `موعد ${patient.value.full_name}: ${formatDay(slot.date)}، يحضر حوالي ${slot.expected_entry_time}.`,
      { timeout: 8000 },
    )
    isOpen.value = false
    emit('saved', response.data?.data ?? null)
  } catch (err) {
    errorText.value = readError(err)
    if (isResultUnknown(err)) {
      mayHaveArrived.value = true
    } else if (err.response.status === 422) {
      // امتلأ اليوم أو أُغلق بعد فتح النافذة: نعرض الأيام كما هي الآن
      const message = errorText.value
      await loadSlots()
      errorText.value = message
    }
  } finally {
    saving.value = false
  }
}

const open = (options) => {
  patient.value = options.patient
  visit.value = options.visit || null
  centerId.value = options.centerId
  chiefComplaint.value = options.chiefComplaint || null
  cardAnswers.value = options.answers?.length
    ? { specialtyId: options.specialtyId, answers: options.answers }
    : null
  isFollowUp.value = Boolean(options.isFollowUp)
  doctorDate.value = options.doctorDate && options.doctorDate >= today() ? options.doctorDate : null

  slots.value = []
  slotsError.value = ''
  errorText.value = ''
  mayHaveArrived.value = false
  selectedSlot.value = null
  shownCount.value = PAGE_SIZE

  // مدة المراجعة مكتوبة في الكرت، فلا نقترح غيرها حتى لا تُؤكَّد بالخطأ
  fromDate.value = isFollowUp.value ? doctorDate.value : today()

  isOpen.value = true
  loadDoctors()

  const nextDoctor = options.doctorId ? Number(options.doctorId) : null
  if (doctorId.value === nextDoctor) loadSlots()
  else doctorId.value = nextDoctor
}

defineExpose({ open })
</script>
