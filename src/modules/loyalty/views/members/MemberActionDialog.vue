<!-- src/modules/loyalty/views/members/MemberActionDialog.vue -->
<!-- نقل العضو إلى شريحة أخرى، أو تسوية نقاطه. كلاهما بسبب مكتوب -->
<template>
  <AppDialog
    :model-value="true"
    :title="isTransfer ? 'نقل إلى شريحة' : 'تسوية النقاط'"
    size="md"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="member-action" class="space-y-4" dir="rtl" novalidate @submit.prevent="save">
      <template v-if="isTransfer">
        <p class="text-sm text-text-secondary">
          {{ member.name }} الآن في شريحة
          <strong class="text-text-primary">{{ member.segment?.name }}</strong
          >. نقاطه تنتقل معه.
        </p>
        <div>
          <AppDropdown
            id="transfer-segment"
            v-model="segmentId"
            label="الشريحة الجديدة"
            :options="otherSegments"
            :filter="false"
            :show-clear="false"
            placeholder="اختر الشريحة"
          />
          <AppFieldError :message="errors.segment_id" />
        </div>
      </template>
      <template v-else>
        <AppSegmented v-model="direction" :options="DIRECTIONS" />
        <div>
          <AppInput
            id="adjust-points"
            v-model="points"
            type="number"
            :label="direction === 'add' ? 'كم نقطة تضيف؟' : 'كم نقطة تخصم؟'"
          />
          <AppFieldError :message="errors.points" />
        </div>
        <p v-if="Number(points) > 0" class="text-sm text-text-secondary">
          يصبح رصيده
          <strong class="text-base text-points">{{ pointsText(newBalance) }}</strong>
        </p>
      </template>
      <div>
        <AppTextarea id="action-reason" v-model="reason" label="السبب" rows="2" />
        <AppFieldError :message="errors.reason" />
      </div>
      <AppFieldError :message="generalError" />
    </form>
    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="member-action" :disabled="saving || !isReady">
        {{ saving ? 'جارٍ الحفظ...' : isTransfer ? 'نقل' : 'تسجيل التسوية' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { useLoyaltyLists } from '@/modules/loyalty/composables/useLoyaltyLists'
import { pointsText } from '@/modules/loyalty/format'
import service from '@/modules/loyalty/services/loyalty.service'

const DIRECTIONS = [
  { value: 'add', label: 'إضافة نقاط' },
  { value: 'remove', label: 'خصم نقاط' },
]

const props = defineProps({
  member: { type: Object, required: true },
  action: { type: String, required: true }, // transfer | adjust
})
const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const isTransfer = props.action === 'transfer'
const { segments, loadSegments } = useLoyaltyLists()
const segmentId = ref(null)
const direction = ref('add')
const points = ref('')
const reason = ref('')
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'segment_id',
  'points',
  'reason',
])

onMounted(() => {
  if (isTransfer) loadSegments({ only_active: 1 })
})

const otherSegments = computed(() =>
  segments.value.filter((item) => item.id !== props.member.segment_id),
)
const signedPoints = computed(() =>
  direction.value === 'add' ? Number(points.value) : -Number(points.value),
)
const newBalance = computed(() => props.member.points_balance + signedPoints.value)
const isReady = computed(
  () => reason.value.trim() && (isTransfer ? segmentId.value : Number(points.value) > 0),
)

const save = async () => {
  if (saving.value || !isReady.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = isTransfer
      ? await service.transferMember(props.member.id, {
          segment_id: segmentId.value,
          reason: reason.value,
        })
      : await service.adjustPoints(props.member.id, {
          points: signedPoints.value,
          reason: reason.value,
        })
    toast.success(data.message)
    emit('saved')
    emit('close')
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
