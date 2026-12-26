<!-- src/modules/clinic/views/patients/components/LinkReviewDialog.vue -->
<!-- هل الملف القديم لصاحب حساب التطبيق؟ تُفتح لمريض عند وصوله، أو لطلب من القائمة -->
<template>
  <AppDialog
    :model-value="isOpen"
    title="هل هذا ملفه القديم؟"
    size="2xl"
    :loading="saving"
    @update:model-value="isOpen = false"
  >
    <p v-if="loading" class="py-8 text-center text-sm font-bold text-text-muted">جاري التحميل...</p>

    <p v-else-if="!request" class="py-4 text-sm font-bold text-text-secondary" dir="rtl">
      {{ errorText || 'لا يوجد طلب ربط لهذا المريض، ربما راجعه موظف آخر.' }}
    </p>

    <div v-else class="space-y-4" dir="rtl">
      <div class="grid grid-cols-2 gap-3">
        <div
          v-for="side in sides"
          :key="side.title"
          class="p-3.5 rounded-xl bg-surface-card border border-surface-border min-w-0"
        >
          <p class="text-xs font-bold text-text-muted">{{ side.title }}</p>
          <p class="text-base font-extrabold text-text-primary break-words">{{ side.name }}</p>
          <p v-for="line in side.lines" :key="line" class="text-sm text-text-secondary mt-1">
            {{ line }}
          </p>
        </div>
      </div>

      <div class="space-y-2" role="radiogroup" aria-label="القرار">
        <button
          v-for="option in options"
          :key="option.value"
          type="button"
          role="radio"
          :aria-checked="answer === option.value"
          :disabled="saving || Boolean(option.blockedBy)"
          class="w-full min-h-14 px-4 py-2.5 rounded-xl border-2 text-right cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          :class="
            answer === option.value
              ? 'border-primary bg-primary/10'
              : 'border-surface-border bg-surface-section'
          "
          @click="chooseAnswer(option.value)"
        >
          <span class="block text-base font-extrabold text-text-primary">{{ option.label }}</span>
          <span v-if="option.blockedBy" class="block text-xs font-bold text-text-muted">
            {{ option.blockedBy }}
          </span>
        </button>
      </div>

      <div v-if="answer === 'family'" class="space-y-2">
        <p class="text-sm font-bold text-text-secondary">
          صاحب الملف «{{ request.patient?.full_name }}» هو لصاحب الحساب:
        </p>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="item in relations"
            :key="item.value"
            type="button"
            :disabled="saving"
            class="h-12 px-2 rounded-xl border text-sm font-extrabold cursor-pointer"
            :class="
              relation === item.value
                ? 'bg-primary text-white border-primary'
                : 'bg-surface-section text-text-secondary border-surface-border'
            "
            @click="relation = item.value"
          >
            {{ item.label }}
          </button>
        </div>
      </div>

      <p
        v-if="isLinking"
        class="p-3 rounded-xl bg-warning/10 border border-warning/40 text-sm font-bold text-text-primary"
      >
        بعد الربط سيرى صاحب هذا الهاتف زيارات هذا الملف ونتائجه. تأكد من المريض أولاً.
      </p>
      <p v-if="errorText" class="p-3 rounded-xl text-sm font-bold bg-danger/10 text-danger">
        {{ errorText }}
      </p>
    </div>

    <template #footer>
      <AppButton size="lg" variant="secondary" :disabled="saving" @click="isOpen = false">
        لاحقاً
      </AppButton>
      <AppButton v-if="request" size="lg" :disabled="!canSave || saving" @click="save">
        {{ saveLabel }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useToast } from 'vue-toastification'
import patientLinkService from '@/modules/clinic/services/patientLink.service'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'

const emit = defineEmits(['resolved'])
const toast = useToast()

const relations = [
  { value: 'mother', label: 'الأم' },
  { value: 'father', label: 'الأب' },
  { value: 'spouse', label: 'الزوج / الزوجة' },
  { value: 'child', label: 'ابن / ابنة' },
  { value: 'sibling', label: 'أخ / أخت' },
  { value: 'other', label: 'قريب آخر' },
]

const isOpen = ref(false)
const loading = ref(false)
const saving = ref(false)
const errorText = ref('')
const request = ref(null)
const waiting = ref([]) // بقية ملفات الرقم نفسه، تُعرض بعد هذا الطلب
const answer = ref(null) // 'self' | 'family' | 'none'
const relation = ref(null)

const describe = (person) =>
  [
    person?.gender_label,
    person?.age !== null && person?.age !== undefined ? `${person.age} سنة` : 'العمر غير مسجل',
  ]
    .filter(Boolean)
    .join('، ')

const sides = computed(() => {
  const { account, patient } = request.value
  return [
    {
      title: 'حساب التطبيق',
      name: account?.full_name,
      lines: [describe(account?.profile), `الهاتف ${patient?.phone || account?.phone || ''}`],
    },
    {
      title: 'الملف القديم في العيادة',
      name: patient?.full_name,
      lines: [
        describe(patient),
        `ملف ${patient?.file_number}، زيارات: ${patient?.visits_count ?? 0}`,
      ],
    },
  ]
})

const selfBlockedBy = computed(() => {
  const profile = request.value?.account?.profile
  if (!profile) return ''
  if (!profile.is_from_app) return 'الحساب مرتبط مسبقاً بملف لصاحبه'
  return profile.gender !== request.value.patient?.gender ? 'الجنس مختلف بين الملفين' : ''
})

const options = computed(() => {
  const list = [
    { value: 'self', label: 'نعم، ملفه', blockedBy: selfBlockedBy.value },
    { value: 'family', label: 'لأحد أفراد أسرته' },
  ]
  return request.value?.status === 'pending' ? [...list, { value: 'none', label: 'ليس له' }] : list
})

const isLinking = computed(() => answer.value === 'self' || answer.value === 'family')
const canSave = computed(
  () => answer.value !== null && (answer.value !== 'family' || relation.value !== null),
)
const saveLabel = computed(() => {
  if (saving.value) return 'جاري الحفظ...'
  return answer.value === 'none' ? 'تأكيد: ليس له' : 'اربط الملف'
})

const chooseAnswer = (value) => {
  answer.value = value
  errorText.value = ''
}

const show = (item) => {
  request.value = item
  answer.value = null
  relation.value = null
  errorText.value = ''
}

const readError = (err) => {
  if (!err?.response) return 'لم يصل رد من الخادم، تحقق من الإنترنت ثم أعد المحاولة.'
  const firstField = Object.values(err.response.data?.errors || {})[0]
  return firstField?.[0] || err.response.data?.message || 'تعذر حفظ القرار.'
}

const save = async () => {
  if (!canSave.value || saving.value) return
  saving.value = true
  errorText.value = ''
  try {
    if (answer.value === 'none') {
      await patientLinkService.reject(request.value.id)
      toast.info('حُفظ القرار: الملف ليس له.')
    } else {
      await patientLinkService.approve(
        request.value.id,
        answer.value === 'self' ? 'self' : relation.value,
      )
      toast.success(`رُبط ملف (${request.value.patient?.full_name}) بحساب التطبيق.`)
    }

    emit('resolved')
    if (waiting.value.length > 0) show(waiting.value.shift())
    else isOpen.value = false
  } catch (err) {
    errorText.value = readError(err)
  } finally {
    saving.value = false
  }
}

const openForPatient = async (patientId) => {
  show(null)
  waiting.value = []
  isOpen.value = true
  loading.value = true
  try {
    const response = await patientLinkService.get({ for_patient_id: patientId, per_page: 20 })
    const [first, ...rest] = response.data?.data ?? []
    show(first || null)
    waiting.value = rest
  } catch (err) {
    errorText.value = readError(err)
  } finally {
    loading.value = false
  }
}

const openRequest = (item) => {
  show(item)
  waiting.value = []
  isOpen.value = true
}

defineExpose({ openForPatient, openRequest })
</script>
