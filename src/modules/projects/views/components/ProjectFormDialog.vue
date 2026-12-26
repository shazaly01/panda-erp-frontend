<!-- src/modules/projects/views/components/ProjectFormDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    :title="project ? 'تعديل المشروع' : 'مشروع جديد'"
    size="2xl"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="project-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <div v-if="!isLinking">
        <AppInput id="project-name" v-model="form.name" label="اسم المشروع" />
        <AppFieldError :message="errors.name" />
        <button
          v-if="!project && authStore.can('cost_center.view')"
          type="button"
          class="mt-1 text-xs font-bold text-primary hover:underline"
          @click="startLinking"
        >
          له مركز تكلفة في الحسابات من قبل؟ اختره
        </button>
      </div>
      <div v-else>
        <AppDropdown
          id="project-center"
          v-model="form.cost_center_id"
          label="مركز التكلفة الموجود"
          :options="centers"
          option-label="label"
          placeholder="اختر مركز التكلفة"
        />
        <AppFieldError :message="errors.cost_center_id" />
        <button
          type="button"
          class="mt-1 text-xs font-bold text-primary hover:underline"
          @click="stopLinking"
        >
          رجوع لكتابة اسم جديد
        </button>
      </div>

      <AppSegmented v-if="project" v-model="form.status" :options="STATUSES" />

      <div>
        <span class="mb-1.5 block text-xs font-semibold text-text-muted">من يموّل المشروع؟</span>
        <AppSegmented
          :model-value="form.funding_type"
          :options="FUNDING_TYPES"
          @update:model-value="chooseFunding"
        />
      </div>

      <div>
        <AppInput
          id="project-percent"
          v-model="form.supervisors_percent"
          type="number"
          min="0"
          max="100"
          step="0.01"
          label="نصيب المشرفين من الربح %"
        />
        <AppFieldError :message="errors.supervisors_percent" />
      </div>

      <div class="space-y-2">
        <span class="block text-xs font-semibold text-text-muted">
          المشرفون{{ form.supervisors.length > 1 ? ' وحصة كل واحد من نصيبهم' : '' }}
        </span>
        <div
          v-for="(supervisor, index) in form.supervisors"
          :key="`${supervisor.party_type}-${supervisor.party_id}`"
          class="flex items-center gap-3 rounded-lg border border-surface-border bg-surface-ground px-3 py-2"
        >
          <span class="flex-1 text-sm font-bold text-text-primary">{{ supervisor.name }}</span>
          <div v-if="form.supervisors.length > 1" class="flex w-28 items-center gap-1">
            <AppInput
              :id="`supervisor-share-${index}`"
              v-model="supervisor.share_percent"
              type="number"
              min="0"
              max="100"
              step="0.01"
            />
            <span class="text-sm text-text-muted">%</span>
          </div>
          <button
            type="button"
            class="text-xs font-bold text-danger hover:underline"
            @click="removeSupervisor(index)"
          >
            إزالة
          </button>
        </div>
        <AccountPartySearchGrid
          :allowed-types="['member', 'employee', 'partner']"
          placeholder="أضف مشرفاً: ابحث باسم المساهم أو الموظف"
          @select="addSupervisor"
        />
        <AppFieldError :message="errors.supervisors" />
      </div>

      <button
        v-if="!showMore"
        type="button"
        class="text-sm font-bold text-primary hover:underline"
        @click="showMore = true"
      >
        + بيانات إضافية (التواريخ، خسارة سابقة)
      </button>
      <template v-else>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <AppInput id="project-start" v-model="form.start_date" type="date" label="البداية" />
            <AppFieldError :message="errors.start_date" />
          </div>
          <div>
            <AppInput id="project-end" v-model="form.end_date" type="date" label="النهاية" />
            <AppFieldError :message="errors.end_date" />
          </div>
        </div>
        <div>
          <AppCurrencyInput
            id="project-loss"
            v-model="form.opening_loss"
            label="خسارة سابقة قبل استخدام النظام"
          />
          <AppFieldError :message="errors.opening_loss" />
          <p class="mt-1 text-xs text-text-muted">تُغطى من أرباحه أولاً قبل نصيب المشرفين.</p>
        </div>
        <AppTextarea id="project-notes" v-model="form.notes" label="ملاحظات" rows="2" />
      </template>

      <AppFieldError :message="generalError" />
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="project-form" :disabled="saving || !canSave">
        {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AccountPartySearchGrid from '@/components/ui/AccountPartySearchGrid.vue'
import costCenterService from '@/modules/accounting/services/costCenter.service'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import service from '@/modules/projects/services/project.service'

const FUNDING_TYPES = [
  { value: 'internal', label: 'المنشأة نفسها' },
  { value: 'external', label: 'جهة خارجية' },
]
// النسبة المقترحة حسب التمويل، وتُعدّل لكل مشروع
const SUGGESTED_PERCENT = { internal: 30, external: 50 }
const STATUSES = [
  { value: 'planned', label: 'قيد التجهيز' },
  { value: 'active', label: 'نشط' },
  { value: 'closed', label: 'منتهٍ' },
]

const props = defineProps({
  project: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const authStore = useAuthStore()
const toast = useToast()

const form = ref({
  name: props.project?.name || '',
  cost_center_id: null,
  status: props.project?.status || 'active',
  funding_type: props.project?.funding_type || 'internal',
  supervisors_percent: props.project?.supervisors_percent ?? SUGGESTED_PERCENT.internal,
  supervisors: (props.project?.supervisors || []).map((item) => ({ ...item })),
  start_date: props.project?.start_date || '',
  end_date: props.project?.end_date || '',
  opening_loss: props.project?.opening_loss || 0,
  notes: props.project?.notes || '',
})
const showMore = ref(Boolean(props.project))
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(Object.keys(form.value))

// ربط المشروع بمركز تكلفة سبق استخدامه في الحسابات
const isLinking = ref(false)
const centers = ref([])

const flatten = (nodes, level = 0) =>
  nodes.flatMap((node) => [
    { id: node.id, label: `${'— '.repeat(level)}${node.name}` },
    ...flatten(node.children || [], level + 1),
  ])

const startLinking = async () => {
  try {
    const { data } = await costCenterService.get()
    centers.value = flatten(data.data)
    isLinking.value = true
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل مراكز التكلفة.'))
  }
}
const stopLinking = () => {
  isLinking.value = false
  form.value.cost_center_id = null
}

const chooseFunding = (type) => {
  // لا نغيّر نسبة كتبها المستخدم بنفسه
  if (Number(form.value.supervisors_percent) === SUGGESTED_PERCENT[form.value.funding_type]) {
    form.value.supervisors_percent = SUGGESTED_PERCENT[type]
  }
  form.value.funding_type = type
}

// الحصص بالتساوي، والكسر الباقي للأول حتى يكون المجموع 100 تماماً
const splitEqually = () => {
  const list = form.value.supervisors
  if (list.length === 0) return
  const each = Math.floor(10000 / list.length)
  list.forEach((item, index) => {
    item.share_percent = (index === 0 ? 10000 - each * (list.length - 1) : each) / 100
  })
}

const addSupervisor = (party) => {
  const type = ['member', 'employee'].includes(party.type_key) ? party.type_key : 'partner'
  const id = Number(party.party_id)
  const exists = form.value.supervisors.some(
    (item) => item.party_type === type && item.party_id === id,
  )
  if (exists) return
  form.value.supervisors.push({ party_type: type, party_id: id, name: party.name })
  splitEqually()
}
const removeSupervisor = (index) => {
  form.value.supervisors.splice(index, 1)
  splitEqually()
}

const canSave = computed(() =>
  isLinking.value ? Boolean(form.value.cost_center_id) : Boolean(form.value.name.trim()),
)

const save = async () => {
  if (saving.value || !canSave.value) return

  clearErrors()
  saving.value = true
  try {
    const payload = {
      status: form.value.status,
      funding_type: form.value.funding_type,
      supervisors_percent: Number(form.value.supervisors_percent) || 0,
      opening_loss: Number(form.value.opening_loss) || 0,
      start_date: form.value.start_date || null,
      end_date: form.value.end_date || null,
      notes: form.value.notes || null,
      supervisors: form.value.supervisors.map((item) => ({
        party_type: item.party_type,
        party_id: item.party_id,
        share_percent: Number(item.share_percent) || 0,
      })),
      ...(isLinking.value
        ? { cost_center_id: form.value.cost_center_id }
        : { name: form.value.name }),
    }
    const { data } = props.project
      ? await service.update(props.project.id, payload)
      : await service.create(payload)
    toast.success(data.message)
    emit('saved', data.data)
    emit('close')
  } catch (error) {
    showErrors(error)
    showMore.value = true
  } finally {
    saving.value = false
  }
}
</script>
