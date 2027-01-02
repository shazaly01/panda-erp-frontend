<!-- src/modules/studies/views/studies/StartProjectDialog.vue -->
<!-- الدراسة تصير مشروعاً في موديول المشاريع، ومعه موازنة لأول دورة -->
<template>
  <!-- فوق الصفحة كلها، لأن البطاقة التي تفتحه تحبس ما بداخلها -->
  <Teleport to="body">
    <div dir="rtl">
      <AppDialog
        :model-value="true"
        title="ابدأ مشروعاً من هذه الدراسة"
        size="xl"
        :loading="saving"
        @update:model-value="$emit('close')"
      >
        <form id="start-project-form" class="space-y-4" dir="rtl" @submit.prevent="save">
          <div>
            <AppInput id="start-name" v-model="form.name" label="اسم المشروع" />
            <AppFieldError :message="errors.name" />
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <AppDropdown
                id="start-size"
                v-model="form.size_id"
                label="الحجم"
                :options="sizes"
                :filter="false"
                :show-clear="false"
                placeholder="اختر الحجم"
              />
              <AppFieldError :message="errors.size_id" />
            </div>
            <div>
              <AppDropdown
                id="start-region"
                v-model="form.region_id"
                label="الولاية"
                :options="regions"
                :filter="false"
                :show-clear="false"
                placeholder="اختر الولاية"
              />
              <AppFieldError :message="errors.region_id" />
            </div>
            <div>
              <AppInput
                id="start-date"
                v-model="form.start_date"
                type="date"
                label="تاريخ البداية"
              />
              <AppFieldError :message="errors.start_date" />
            </div>
            <div>
              <AppInput
                id="start-percent"
                v-model="form.supervisors_percent"
                type="number"
                label="نصيب المشرفين من الربح % (اختياري)"
              />
              <AppFieldError :message="errors.supervisors_percent" />
            </div>
          </div>
          <div>
            <span class="mb-1.5 block text-xs font-semibold text-text-muted"
              >من يموّل المشروع؟</span
            >
            <AppSegmented v-model="form.funding_type" :options="FUNDING_TYPES" />
          </div>
          <p class="text-xs text-text-muted">
            تُحفظ أرقام اليوم مع المشروع، فتقارن بعدها الواقع بالدراسة ولو تغيرت الأسعار.
          </p>
          <AppFieldError :message="generalError" />
        </form>
        <template #footer>
          <AppButton variant="secondary" :disabled="saving" @click="$emit('close')"
            >إلغاء</AppButton
          >
          <AppButton type="submit" form="start-project-form" :disabled="saving || !canSave">
            {{ saving ? 'جارٍ الإنشاء...' : 'ابدأ المشروع' }}
          </AppButton>
        </template>
      </AppDialog>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { todayString } from '@/utils/dates'
import service from '@/modules/studies/services/studies.service'

const FUNDING_TYPES = [
  { value: 'internal', label: 'من المنشأة' },
  { value: 'external', label: 'تمويل خارجي' },
]

const props = defineProps({
  study: { type: Object, required: true },
  sizes: { type: Array, required: true },
  regions: { type: Array, required: true }, // ما اكتملت أرقام الدراسة فيه
  sizeId: { type: Number, default: null },
  regionId: { type: Number, default: null },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'name',
  'size_id',
  'region_id',
  'start_date',
  'supervisors_percent',
])

const form = reactive({
  name: props.study.name,
  size_id: props.sizeId ?? props.sizes[0]?.id ?? null,
  region_id: props.regionId,
  start_date: todayString(),
  funding_type: 'internal',
  supervisors_percent: '',
})

const canSave = computed(() =>
  Boolean(form.name.trim() && form.size_id && form.region_id && form.start_date),
)

const save = async () => {
  if (saving.value || !canSave.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.startProject(props.study.id, {
      ...form,
      supervisors_percent: Number(form.supervisors_percent) || 0,
    })
    toast.success(data.message)
    emit('saved', data.data)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
