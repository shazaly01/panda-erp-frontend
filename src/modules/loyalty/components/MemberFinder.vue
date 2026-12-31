<!-- src/modules/loyalty/components/MemberFinder.vue -->
<!--
  رقم الهاتف أولاً: عضو موجود يُختار، وعميل مسجل يُضم بشريحته، ورقم جديد يُسجَّل باسمه وشريحته.
  تستخدمه شاشة الأعضاء والكاشير، فيبقى التسجيل بطريقة واحدة.
-->
<template>
  <form class="space-y-4" dir="rtl" novalidate @submit.prevent="submit">
    <div>
      <AppInput
        :id="PHONE_ID"
        v-model="phone"
        dir="ltr"
        label="رقم الهاتف"
        placeholder="0912345678"
        input-class="!h-12 text-lg tracking-wider"
      />
      <AppFieldError :message="errors.phone" />
      <p v-if="searching" class="mt-1 text-xs text-text-muted">جارٍ البحث...</p>
    </div>

    <template v-if="result && !searching">
      <div
        v-if="result.member"
        class="animate-loyalty-enter rounded-xl border border-surface-border bg-surface-ground p-4"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-lg font-bold text-text-primary">{{ result.member.name }}</p>
            <p class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <ColorName
                :name="result.member.segment?.name"
                :color="result.member.segment?.color"
              />
              <ColorName
                v-if="result.member.level"
                :name="result.member.level.name"
                :color="result.member.level.color"
              />
            </p>
          </div>
          <p class="text-left">
            <span class="block text-xs text-text-secondary">رصيده</span>
            <span class="text-lg font-bold text-points">
              {{ pointsText(result.member.points_balance) }}
            </span>
          </p>
        </div>
        <p v-if="!result.member.is_active" class="mt-2 text-sm font-bold" :class="TONES.notice">
          عضويته موقوفة: لا تشمله عروض الأعضاء ولا يكسب نقاطاً.
        </p>
      </div>

      <template v-else>
        <div v-if="result.partners.length > 0" class="animate-loyalty-enter space-y-2">
          <p class="text-sm text-text-secondary">
            {{ result.partners.length > 1 ? 'اختر صاحب الرقم:' : 'عميل مسجل وليس عضواً بعد:' }}
          </p>
          <button
            v-for="partner in result.partners"
            :key="partner.id"
            type="button"
            class="flex w-full items-center justify-between rounded-xl border px-4 py-3 text-right transition-colors"
            :class="
              partnerId === partner.id
                ? 'border-primary bg-primary/10'
                : 'border-surface-border bg-surface-section hover:border-primary/70'
            "
            :aria-pressed="partnerId === partner.id"
            @click="partnerId = partner.id"
          >
            <span class="font-bold text-text-primary">{{ partner.name }}</span>
            <span class="text-sm text-text-secondary" dir="ltr">{{ partner.phone }}</span>
          </button>
          <button
            v-if="allowGuest"
            type="button"
            class="text-sm font-bold text-text-secondary underline-offset-4 hover:text-primary hover:underline"
            @click="$emit('guest', selectedPartner)"
          >
            متابعة البيع له دون عضوية
          </button>
        </div>

        <template v-if="canEnroll">
          <div v-if="result.partners.length === 0" class="animate-loyalty-enter">
            <AppInput
              :id="NAME_ID"
              v-model="name"
              label="رقم جديد. ما اسم العميل؟"
              placeholder="اسم العميل"
            />
            <AppFieldError :message="errors.name" />
          </div>
          <div>
            <p class="mb-1.5 text-xs font-semibold text-text-muted">شريحته</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="segment in segments"
                :key="segment.id"
                type="button"
                class="rounded-lg border px-3 py-2 text-sm transition-colors"
                :class="
                  segmentId === segment.id
                    ? 'border-primary bg-primary/10'
                    : 'border-surface-border bg-surface-section hover:border-primary/70'
                "
                :aria-pressed="segmentId === segment.id"
                @click="segmentId = segment.id"
              >
                <ColorName :name="segment.name" :color="segment.color" />
              </button>
            </div>
            <p v-if="segments.length === 0" class="text-sm" :class="TONES.notice">
              لا توجد شريحة مفعّلة. أضف شريحة من إعدادات الولاء أولاً.
            </p>
            <AppFieldError :message="errors.segment_id" />
          </div>
        </template>
        <p v-else-if="result.partners.length === 0" class="text-sm text-text-secondary">
          الرقم غير مسجل، وليست لديك صلاحية إضافة عضو.
        </p>
      </template>
    </template>

    <AppFieldError :message="generalError" />
    <AppButton type="submit" class="w-full" :disabled="!canSubmit">
      {{ saving ? 'جارٍ الحفظ...' : isEnrolling ? 'تسجيل العضو' : foundLabel }}
    </AppButton>
  </form>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import ColorName from './ColorName.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { useLoyaltyLists } from '@/modules/loyalty/composables/useLoyaltyLists'
import { TONES, pointsText } from '@/modules/loyalty/format'
import service from '@/modules/loyalty/services/loyalty.service'

const PHONE_ID = 'member-phone'
const NAME_ID = 'member-name'
const MIN_DIGITS = 9

defineProps({
  foundLabel: { type: String, default: 'اختيار العضو' },
  allowGuest: { type: Boolean, default: false }, // الكاشير يبيع لعميل مسجل دون ضمه
})
const emit = defineEmits(['selected', 'enrolled', 'guest'])

const canEnroll = useAuthStore().can('loyalty.members.create')
const { segments, loadSegments } = useLoyaltyLists()
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'phone',
  'name',
  'segment_id',
])

const phone = ref('')
const name = ref('')
const segmentId = ref(null)
const partnerId = ref(null)
const result = ref(null)
const searching = ref(false)
const saving = ref(false)
let isSearchStarted = false // الطلب أُرسل للرقم الحالي
let selectWhenFound = false // ضغط Enter قبل وصول النتيجة

const digits = (text) => text.replace(/\D/g, '')
const selectedPartner = computed(() =>
  result.value?.partners.find((partner) => partner.id === partnerId.value),
)

onMounted(async () => {
  document.getElementById(PHONE_ID)?.focus()
  if (canEnroll) await loadSegments({ only_active: 1 })
  if (segments.value.length === 1) segmentId.value = segments.value[0].id
})

const search = async () => {
  const text = phone.value
  isSearchStarted = true
  searching.value = true
  try {
    const { data } = await service.lookup({ phone: text })
    // الرقم تغيّر قبل وصول الرد
    if (text !== phone.value) return
    result.value = data.data
    partnerId.value = data.data.partners[0]?.id || null
    // العضوية الموقوفة تُعرض أولاً ليعرف الكاشير حالها
    if (selectWhenFound && data.data.member?.is_active) {
      emit('selected', data.data.member)
      return
    }
    if (!data.data.member && data.data.partners.length === 0 && canEnroll) {
      searching.value = false // خانة الاسم لا تظهر أثناء البحث
      await nextTick()
      document.getElementById(NAME_ID)?.focus()
    }
  } catch (error) {
    if (text !== phone.value) return
    isSearchStarted = false
    showErrors(error, 'تعذر البحث عن الرقم.')
  } finally {
    if (text === phone.value) searching.value = false
  }
}

let timer = null
watch(phone, (value) => {
  clearTimeout(timer)
  clearErrors()
  result.value = null
  searching.value = false
  isSearchStarted = false
  selectWhenFound = false
  if (digits(value).length < MIN_DIGITS) return
  searching.value = true
  timer = setTimeout(search, 300)
})
onBeforeUnmount(() => clearTimeout(timer))

const enroll = async () => {
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.createMember({
      phone: phone.value,
      name: name.value.trim() || null,
      segment_id: segmentId.value,
      partner_id: partnerId.value,
    })
    emit('enrolled', data.data)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}

// زر واحد يعرف ما الذي سيفعله بحسب نتيجة البحث
const isEnrolling = computed(() => canEnroll && Boolean(result.value) && !result.value.member)
const action = computed(() => {
  const found = result.value
  if (!found) return null
  if (found.member) return { run: () => emit('selected', found.member) }
  if (!canEnroll || !segmentId.value) return null
  if (found.partners.length === 0 && !name.value.trim()) return null
  return { run: enroll }
})

// زر معطّل يوقف Enter في النموذج كله، فيبقى مفعّلاً قبل النتيجة ليبحث
const canSubmit = computed(
  () => !saving.value && Boolean(action.value || (!result.value && digits(phone.value))),
)

const submit = () => {
  if (!canSubmit.value) return
  if (action.value) action.value.run()
  // Enter واحدة تكفي: تبحث فوراً، ومعها الأرقام القصيرة، ثم تختار العضو عند ظهوره
  else {
    selectWhenFound = true
    clearTimeout(timer)
    if (!isSearchStarted) search()
  }
}
</script>
