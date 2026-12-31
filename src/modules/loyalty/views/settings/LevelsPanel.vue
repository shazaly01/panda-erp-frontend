<!-- src/modules/loyalty/views/settings/LevelsPanel.vue -->
<template>
  <div class="space-y-5">
    <AppCard v-if="basis">
      <h2 class="text-lg font-bold text-text-primary">كيف يصل العضو إلى المستوى؟</h2>
      <form class="mt-4 space-y-4" novalidate @submit.prevent="saveBasis">
        <fieldset :disabled="!canEdit" class="space-y-4">
          <AppSegmented v-model="basis.level_basis" :options="BASES" />
          <div class="sm:w-1/2">
            <AppInput
              id="level-period"
              v-model="basis.level_period_months"
              type="number"
              label="تُحسب عن آخر (شهر)"
              placeholder="اتركه فارغاً: منذ التسجيل"
            />
            <AppFieldError :message="errors.level_period_months" />
          </div>
        </fieldset>
        <AppFieldError :message="generalError" />
        <AppButton v-if="canEdit && isBasisChanged" type="submit" size="sm" :disabled="saving">
          {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
        </AppButton>
      </form>
    </AppCard>

    <AppCard>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p class="max-w-xl text-sm text-text-secondary">
          كلما زادت مشتريات العضو ارتفع مستواه وكسب نقاطاً أكثر. المستويات اختيارية.
        </p>
        <AppButton v-if="canEdit" @click="openForm(null)">+ مستوى جديد</AppButton>
      </div>

      <AppTable
        :headers="headers"
        :items="levels"
        :is-loading="loading"
        :row-clickable="canEdit"
        @row-click="openForm"
      >
        <template #cell-name="{ item }">
          <ColorName :name="item.name" :color="item.color" />
        </template>
        <template #cell-threshold="{ item }">
          <span class="font-bold text-text-primary">{{ thresholdText(item.threshold) }}</span>
        </template>
        <template #cell-multiplier="{ item }">
          <span class="font-bold text-points">× {{ numberText(item.multiplier) }}</span>
        </template>
        <template #cell-members_count="{ item }">
          <span class="font-bold text-text-primary">{{ numberText(item.members_count) }}</span>
        </template>
        <template #cell-is_active="{ item }">
          <AppBadge :variant="item.is_active ? 'success' : 'neutral'">
            {{ item.is_active ? 'مفعّل' : 'موقوف' }}
          </AppBadge>
        </template>
        <template #cell-actions="{ item }">
          <button
            v-if="canEdit"
            type="button"
            class="text-xs font-bold text-danger hover:underline"
            @click.stop="askToDelete(item)"
          >
            حذف
          </button>
        </template>
      </AppTable>
    </AppCard>

    <LevelFormDialog
      v-if="isFormOpen"
      :level="selected"
      :is-visits="savedBasis?.level_basis === 'visits'"
      @close="isFormOpen = false"
      @saved="load"
    />
    <AppConfirmDialog
      v-model="isDeleting"
      title="حذف المستوى"
      :message="`يُحذف المستوى «${selected?.name}»، وينتقل أعضاؤه فوراً إلى المستوى المستحق لهم.`"
      @confirmed="remove"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppTable from '@/components/ui/AppTable.vue'
import ColorName from '@/modules/loyalty/components/ColorName.vue'
import LevelFormDialog from './LevelFormDialog.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { numberText } from '@/modules/loyalty/format'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/loyalty/services/loyalty.service'

const BASES = [
  { value: 'amount', label: 'بمبلغ مشترياته' },
  { value: 'visits', label: 'بعدد فواتيره' },
]

const authStore = useAuthStore()
const toast = useToast()
const canEdit = computed(() => authStore.can('loyalty.settings.update'))
const levels = ref([])
const loading = ref(true)
const savedBasis = ref(null)
const basis = ref(null)
const saving = ref(false)
const selected = ref(null)
const isFormOpen = ref(false)
const isDeleting = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(['level_period_months'])

const headers = computed(() => [
  { key: 'name', label: 'المستوى' },
  { key: 'threshold', label: 'يصل إليه من' },
  { key: 'multiplier', label: 'نقاطه' },
  { key: 'members_count', label: 'الأعضاء' },
  { key: 'is_active', label: 'الحالة' },
  { key: 'actions', label: '' },
])

const thresholdText = (value) => {
  if (!value) return 'أول تسجيله'
  return savedBasis.value?.level_basis === 'visits'
    ? `${numberText(value)} فاتورة`
    : `اشترى بـ ${formatCurrency(value)}`
}

const setBasis = (settings) => {
  const values = {
    level_basis: settings.level_basis,
    level_period_months: settings.level_period_months ?? '',
  }
  savedBasis.value = values
  basis.value = { ...values }
}
const isBasisChanged = computed(
  () =>
    basis.value.level_basis !== savedBasis.value.level_basis ||
    String(basis.value.level_period_months) !== String(savedBasis.value.level_period_months),
)

const load = async () => {
  loading.value = true
  try {
    const { data } = await service.levels()
    levels.value = data.data
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل المستويات.'))
  } finally {
    loading.value = false
  }
}
onMounted(async () => {
  load()
  try {
    const { data } = await service.settings()
    setBasis(data.data)
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل الإعدادات.'))
  }
})

const saveBasis = async () => {
  if (saving.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.updateSettings({
      level_basis: basis.value.level_basis,
      level_period_months: basis.value.level_period_months || null,
    })
    setBasis(data.data)
    toast.success(data.message)
    load()
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}

const openForm = (level) => {
  selected.value = level
  isFormOpen.value = true
}
const askToDelete = (level) => {
  selected.value = level
  isDeleting.value = true
}
const remove = async () => {
  try {
    const { data } = await service.deleteLevel(selected.value.id)
    toast.success(data.message)
    load()
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
