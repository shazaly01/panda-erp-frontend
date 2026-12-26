<!-- src/modules/shareholding/views/settings/components/ShareTermsCard.vue -->
<!-- قيمة السهم ورسوم الدخول: كل تغيير قرار جديد بتاريخه، والقديم يبقى كما هو -->
<template>
  <div>
    <AppCard>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-base font-bold text-text-primary">قيمة السهم</h2>
        <AppButton v-if="can('create')" variant="outline" @click="openForm">
          {{ terms.length ? 'تغيير القيمة' : 'تسجيل القيمة' }}
        </AppButton>
      </div>

      <p v-if="terms.length === 0" class="text-sm text-text-muted">
        {{ loading ? 'جارٍ التحميل...' : 'لم تُسجَّل قيمة السهم بعد.' }}
      </p>
      <ul v-else class="divide-y divide-surface-border">
        <li
          v-for="item in terms"
          :key="item.id"
          class="flex flex-wrap items-center justify-between gap-3 py-3"
        >
          <div>
            <p class="font-bold text-text-primary">
              {{ formatCurrency(item.share_value) }} للسهم
              <AppBadge v-if="item.id === currentId" variant="success">السارية الآن</AppBadge>
            </p>
            <p class="mt-1 text-xs text-text-muted">
              رسوم الدخول {{ formatCurrency(item.entry_fee) }} · من
              {{ formatDate(item.effective_from) }} · قرار {{ item.decision_ref }}
              <template v-if="item.max_ownership_percent">
                · لا يملك العضو أكثر من {{ item.max_ownership_percent }}%
              </template>
            </p>
          </div>
          <button
            v-if="can('delete') && item.subscriptions_count === 0"
            type="button"
            class="text-xs font-bold text-danger hover:underline"
            @click="toDelete = item"
          >
            حذف
          </button>
        </li>
      </ul>
    </AppCard>
    <AppDialog
      v-if="form"
      :model-value="true"
      title="قيمة السهم"
      size="md"
      :loading="saving"
      @update:model-value="form = null"
    >
      <form id="terms-form" class="space-y-4" dir="rtl" @submit.prevent="save">
        <div>
          <AppCurrencyInput id="terms-value" v-model="form.share_value" label="قيمة السهم" />
          <AppFieldError :message="errors.share_value" />
        </div>
        <div>
          <AppCurrencyInput
            id="terms-fee"
            v-model="form.entry_fee"
            label="رسوم الدخول (مرة واحدة لكل عضو)"
          />
          <AppFieldError :message="errors.entry_fee" />
        </div>
        <div>
          <AppInput
            id="terms-max"
            v-model="form.max_ownership_percent"
            type="number"
            min="0"
            max="100"
            step="0.01"
            label="أكبر نسبة يملكها عضو واحد % (اتركها فارغة إذا لا يوجد حد)"
          />
          <AppFieldError :message="errors.max_ownership_percent" />
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <AppInput id="terms-ref" v-model="form.decision_ref" label="رقم القرار" />
            <AppFieldError :message="errors.decision_ref" />
          </div>
          <div>
            <AppInput
              id="terms-from"
              v-model="form.effective_from"
              type="date"
              label="تسري من تاريخ"
            />
            <AppFieldError :message="errors.effective_from" />
          </div>
        </div>
        <p class="text-xs text-text-muted">الأسهم التي اشتُريت قبل هذا التاريخ لا تتغير.</p>
        <AppFieldError :message="generalError" />
      </form>
      <template #footer>
        <AppButton variant="secondary" :disabled="saving" @click="form = null">إلغاء</AppButton>
        <AppButton type="submit" form="terms-form" :disabled="saving || !canSave">
          {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
        </AppButton>
      </template>
    </AppDialog>

    <AppConfirmDialog
      :model-value="Boolean(toDelete)"
      title="حذف القرار"
      message="لم تُشترَ أسهم بهذه القيمة، ويمكن حذفها."
      @update:model-value="toDelete = null"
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
import AppDialog from '@/components/ui/AppDialog.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { todayString } from '@/utils/dates'
import service from '@/modules/shareholding/services/shareholding.service'

const authStore = useAuthStore()
const toast = useToast()
const can = (action) => authStore.can(`shareholding.share_terms.${action}`)

const terms = ref([])
const currentId = ref(null)
const loading = ref(true)
const form = ref(null)
const saving = ref(false)
const toDelete = ref(null)
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'share_value',
  'entry_fee',
  'max_ownership_percent',
  'decision_ref',
  'effective_from',
])

const load = async () => {
  try {
    const { data } = await service.shareTerms()
    terms.value = data.data
    currentId.value = data.current_id
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل قيمة السهم.'))
  } finally {
    loading.value = false
  }
}
onMounted(load)

const openForm = () => {
  const current = terms.value.find((item) => item.id === currentId.value) || terms.value[0]
  clearErrors()
  form.value = {
    share_value: current?.share_value ?? null,
    entry_fee: current?.entry_fee ?? 0,
    max_ownership_percent: current?.max_ownership_percent ?? '',
    decision_ref: '',
    effective_from: todayString(),
  }
}

const canSave = computed(
  () => Number(form.value.share_value) > 0 && form.value.decision_ref.trim() !== '',
)

const save = async () => {
  if (saving.value || !canSave.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.createShareTerms({
      ...form.value,
      entry_fee: Number(form.value.entry_fee) || 0,
      max_ownership_percent: form.value.max_ownership_percent || null,
    })
    toast.success(data.message)
    form.value = null
    await load()
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}

const remove = async () => {
  const { id } = toDelete.value
  toDelete.value = null
  try {
    const { data } = await service.deleteShareTerms(id)
    toast.success(data.message)
    await load()
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
