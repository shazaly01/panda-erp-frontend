<!-- src/modules/shareholding/views/requests/components/RequestFormDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    title="طلب جديد"
    size="lg"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="request-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <AppSegmented v-model="form.type" :options="TYPES" />
      <p class="text-sm text-text-muted">{{ EXPLANATIONS[form.type] }}</p>

      <p
        v-if="member"
        class="rounded-lg bg-surface-ground px-4 py-3 text-sm font-bold text-text-primary"
      >
        {{ member.name }}
      </p>
      <PartyPicker
        v-else
        v-model:id="form.member_id"
        v-model:name="names.member"
        label="المساهم"
        :types="['member']"
        :error="errors.member_id"
      />

      <template v-if="form.type === 'transfer'">
        <PartyPicker
          v-model:id="form.to_member_id"
          v-model:name="names.to"
          label="يتنازل لمن؟ (يجب أن يكون مسجلاً كمساهم)"
          :types="['member']"
          :error="errors.to_member_id"
        />
        <div>
          <AppInput
            id="request-shares"
            v-model="form.shares_count"
            type="number"
            min="1"
            step="1"
            label="كم سهماً؟"
          />
          <AppFieldError :message="errors.shares_count" />
        </div>
      </template>

      <div>
        <AppInput
          id="request-date"
          v-model="form.request_date"
          type="date"
          :label="form.type === 'death' ? 'تاريخ التبليغ' : 'تاريخ الطلب'"
        />
        <AppFieldError :message="errors.request_date" />
      </div>

      <AppTextarea id="request-reason" v-model="form.reason" label="السبب (اختياري)" rows="2" />
      <AppFieldError :message="generalError" />
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="request-form" :disabled="saving || !canSave">
        {{ saving ? 'جارٍ الحفظ...' : 'تسجيل الطلب' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import PartyPicker from '@/components/ui/PartyPicker.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { todayString } from '@/utils/dates'
import service from '@/modules/shareholding/services/shareholding.service'

const TYPES = [
  { value: 'transfer', label: 'تنازل' },
  { value: 'resignation', label: 'استقالة' },
  { value: 'death', label: 'وفاة' },
  { value: 'expulsion', label: 'فصل' },
]
const EXPLANATIONS = {
  transfer: 'ينقل أسهمه أو جزءاً منها إلى مساهم آخر.',
  resignation: 'يخرج من العضوية ويُرد له ما دفعه في أسهمه.',
  death: 'تنتهي العضوية ويُرد للورثة ما دفعه في أسهمه.',
  expulsion: 'يُوقف العضو، ثم تُسوّى أسهمه بقرار منفصل.',
}

const props = defineProps({
  member: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const form = ref({
  type: 'transfer',
  member_id: props.member?.id || null,
  to_member_id: null,
  shares_count: '',
  request_date: todayString(),
  reason: '',
})
const names = ref({ member: '', to: '' })
const saving = ref(false)

const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  ...(props.member ? [] : ['member_id']),
  'to_member_id',
  'shares_count',
  'request_date',
])

const isTransfer = computed(() => form.value.type === 'transfer')
const canSave = computed(
  () =>
    form.value.member_id &&
    (!isTransfer.value || (form.value.to_member_id && Number(form.value.shares_count) > 0)),
)

const save = async () => {
  if (saving.value || !canSave.value) return

  clearErrors()
  saving.value = true
  try {
    const { data } = await service.createRequest({
      ...form.value,
      to_member_id: isTransfer.value ? form.value.to_member_id : null,
      shares_count: isTransfer.value ? Number(form.value.shares_count) : null,
      reason: form.value.reason || null,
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
