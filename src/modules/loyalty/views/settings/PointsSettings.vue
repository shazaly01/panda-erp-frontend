<!-- src/modules/loyalty/views/settings/PointsSettings.vue -->
<template>
  <p v-if="loading" class="py-16 text-center text-text-muted">جارٍ التحميل...</p>
  <AppCard v-else-if="!form" class="text-center">
    <p class="mb-3 text-sm text-text-secondary">تعذر تحميل الإعدادات.</p>
    <AppButton variant="secondary" @click="load">إعادة المحاولة</AppButton>
  </AppCard>
  <form v-else class="space-y-5" novalidate @submit.prevent="save">
    <fieldset :disabled="!canEdit" class="space-y-5">
      <AppCard>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-lg font-bold text-text-primary">كسب النقاط</h2>
          <AppCheckbox id="points-enabled" v-model="form.points_enabled" label="النقاط مفعّلة" />
        </div>
        <p v-if="!form.points_enabled" class="mt-1 text-sm" :class="TONES.notice">
          لا يكسب العملاء نقاطاً جديدة. العروض تعمل، والنقاط السابقة محفوظة.
        </p>

        <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <AppInput
              id="earn-amount"
              v-model="form.earn_amount"
              type="number"
              :label="`كل مشتريات بـ (${DEFAULT_CURRENCY})`"
            />
            <AppFieldError :message="errors.earn_amount" />
          </div>
          <div>
            <AppInput
              id="earn-points"
              v-model="form.earn_points"
              type="number"
              label="يكسب العميل (نقطة)"
            />
            <AppFieldError :message="errors.earn_points" />
          </div>
          <div>
            <AppInput
              id="point-value"
              v-model="form.point_value"
              type="number"
              :label="`والنقطة تساوي (${DEFAULT_CURRENCY})`"
            />
            <AppFieldError :message="errors.point_value" />
          </div>
        </div>

        <div v-if="example" class="mt-4 rounded-xl border border-points/30 bg-points/10 px-4 py-3">
          <p class="text-xs font-semibold text-text-secondary">مثال بهذه الأرقام</p>
          <p class="mt-1 text-base font-bold leading-7 text-text-primary">
            من يشتري بـ {{ formatCurrency(example.amount) }} يكسب
            <span class="text-points">{{ pointsText(example.points) }}</span>
            قيمتها {{ formatCurrency(example.value) }}، أي يعود له
            <span class="text-points">{{ numberText(example.percent) }}%</span> من مشترياته.
          </p>
          <p v-if="example.percent > 20" class="mt-1 text-sm font-bold" :class="TONES.loss">
            هذه نسبة عالية وقد تتجاوز ربحك. راجع الأرقام قبل الحفظ.
          </p>
        </div>
      </AppCard>

      <AppCard>
        <h2 class="text-lg font-bold text-text-primary">الدفع بالنقاط</h2>
        <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <AppInput
              id="max-redeem"
              v-model="form.max_redeem_percent"
              type="number"
              label="أقصى ما يُدفع بالنقاط من الفاتورة (%)"
            />
            <AppFieldError :message="errors.max_redeem_percent" />
          </div>
          <div>
            <AppInput
              id="min-redeem"
              v-model="form.min_redeem_points"
              type="number"
              label="أقل نقاط يمكن الدفع بها"
            />
            <AppFieldError :message="errors.min_redeem_points" />
          </div>
        </div>

        <div class="mt-5">
          <p class="mb-1.5 text-xs font-semibold text-text-muted">
            موافقة المشرف على الدفع بالنقاط
          </p>
          <AppSegmented v-model="form.approval_mode" :options="APPROVAL_MODES" />
          <div v-if="form.approval_mode === 'above'" class="mt-3 sm:w-1/2">
            <AppInput
              id="approval-above"
              v-model="form.approval_above"
              type="number"
              :label="`تلزم الموافقة إذا زاد المبلغ عن (${DEFAULT_CURRENCY})`"
            />
            <AppFieldError :message="errors.approval_above" />
          </div>
          <p class="mt-2 text-xs text-text-muted">
            {{ APPROVAL_NOTES[form.approval_mode] }}
          </p>
        </div>
      </AppCard>

      <AppCard v-if="settings.cost_center_required">
        <h2 class="text-lg font-bold text-text-primary">مركز التكلفة</h2>
        <p class="mb-3 text-sm text-text-muted">حساب مصروف الولاء لا يقبل القيد بدونه.</p>
        <CostCenterField
          v-model="form.cost_center_id"
          :current-name="settings.cost_center_name"
          :error="errors.cost_center_id"
          :disabled="!canEdit"
        />
      </AppCard>

      <DetailsFold
        title="إعدادات إضافية"
        hint="صلاحية النقاط، البيع الآجل، حد اليوم، نقل الشرائح"
        :open="hasExtraErrors"
      >
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <AppInput
              id="expiry-months"
              v-model="form.expiry_months"
              type="number"
              label="تنتهي النقاط بعد (شهر)"
              placeholder="اتركه فارغاً: لا تنتهي"
            />
            <AppFieldError :message="errors.expiry_months" />
          </div>
          <div>
            <AppInput
              id="daily-invoices"
              v-model="form.daily_earning_invoices"
              type="number"
              label="أقصى فواتير يكسب منها العضو في اليوم"
              placeholder="اتركه فارغاً: بلا حد"
            />
            <AppFieldError :message="errors.daily_earning_invoices" />
          </div>
          <div>
            <AppInput
              id="transfer-days"
              v-model="form.transfer_min_days"
              type="number"
              label="أقل مدة بين نقل العضو من شريحة ونقله مرة أخرى (يوم)"
            />
            <AppFieldError :message="errors.transfer_min_days" />
          </div>
          <CostCenterField
            v-if="!settings.cost_center_required"
            v-model="form.cost_center_id"
            :current-name="settings.cost_center_name"
            :error="errors.cost_center_id"
            :disabled="!canEdit"
          />
        </div>
        <AppCheckbox
          id="earn-on-credit"
          v-model="form.earn_on_credit"
          label="العميل يكسب نقاطاً من الفاتورة الآجلة أيضاً"
        />
      </DetailsFold>
    </fieldset>

    <AppFieldError :message="generalError" />
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-xs text-text-muted">
        <template v-if="settings.updated_by">
          آخر تعديل: {{ settings.updated_by }} — {{ dateTimeText(settings.updated_at) }}
        </template>
      </p>
      <AppButton v-if="canEdit" type="submit" :disabled="saving">
        {{ saving ? 'جارٍ الحفظ...' : 'حفظ الإعدادات' }}
      </AppButton>
    </div>
  </form>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import CostCenterField from './CostCenterField.vue'
import DetailsFold from '@/modules/loyalty/components/DetailsFold.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { TONES, dateTimeText, numberText, pointsText } from '@/modules/loyalty/format'
import { DEFAULT_CURRENCY, formatCurrency } from '@/utils/formatters'
import service from '@/modules/loyalty/services/loyalty.service'

const NUMBERS = ['earn_amount', 'earn_points', 'point_value', 'max_redeem_percent']
const OPTIONAL = ['approval_above', 'expiry_months', 'daily_earning_invoices']
const EXTRA = ['expiry_months', 'daily_earning_invoices', 'transfer_min_days', 'cost_center_id']
const FIELDS = [...NUMBERS, ...OPTIONAL, 'min_redeem_points', 'transfer_min_days', 'cost_center_id']
const APPROVAL_MODES = [
  { value: 'always', label: 'دائماً' },
  { value: 'above', label: 'فوق مبلغ' },
  { value: 'never', label: 'بلا موافقة' },
]
const APPROVAL_NOTES = {
  always: 'يكتب المشرف رمزه السري عند كل دفع بالنقاط.',
  above: 'المبالغ الصغيرة يحصّلها الكاشير وحده، وما زاد يحتاج رمز المشرف.',
  never: 'يحصّل الكاشير بالنقاط وحده. راجع تقرير المراجعة من وقت لآخر.',
}

const authStore = useAuthStore()
const toast = useToast()
const canEdit = computed(() => authStore.can('loyalty.settings.update'))
const settings = ref(null)
const form = ref(null)
const loading = ref(true)
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(FIELDS)
const hasExtraErrors = computed(() => EXTRA.some((field) => errors.value[field]))

const fill = (data) => {
  settings.value = data
  form.value = {
    ...Object.fromEntries(FIELDS.map((field) => [field, data[field] ?? ''])),
    cost_center_id: data.cost_center_id,
    points_enabled: data.points_enabled,
    earn_on_credit: data.earn_on_credit,
    approval_mode: data.approval_mode,
  }
}

const load = async () => {
  loading.value = true
  try {
    const { data } = await service.settings()
    fill(data.data)
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل الإعدادات.'))
  } finally {
    loading.value = false
  }
}
onMounted(load)

// مبلغ يعطي عشرة أضعاف وحدة الكسب، فيُقرأ المثال بأرقام صحيحة غالباً
const example = computed(() => {
  const amount = Number(form.value.earn_amount) * 10
  const points = Number(form.value.earn_points) * 10
  const value = points * Number(form.value.point_value)
  return amount > 0 && points > 0 && value > 0
    ? { amount, points, value, percent: (value / amount) * 100 }
    : null
})

const save = async () => {
  if (saving.value) return
  clearErrors()
  saving.value = true
  try {
    const optional = Object.fromEntries(OPTIONAL.map((field) => [field, form.value[field] || null]))
    const { data } = await service.updateSettings({ ...form.value, ...optional })
    fill(data.data)
    toast.success(data.message)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
