<!-- src/modules/studies/views/requests/RequestDialog.vue -->
<!-- متابعة الطلب من أول اتصال حتى قبض العمولة. كل حالة تطلب ما تحتاجه فقط -->
<template>
  <!-- فوق الصفحة كلها، لأن البطاقة التي تفتحه تحبس ما بداخلها -->
  <Teleport to="body">
    <div dir="rtl">
      <AppDialog
        :model-value="true"
        :title="`طلب رقم ${request.id}`"
        size="2xl"
        :loading="saving"
        @update:model-value="$emit('close')"
      >
        <form id="request-form" class="space-y-5" dir="rtl" @submit.prevent="save">
          <section class="rounded-xl bg-surface-ground p-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p class="text-base font-bold text-text-primary">{{ request.name }}</p>
                <p class="text-sm text-text-secondary" dir="ltr">{{ request.phone }}</p>
              </div>
              <div class="flex gap-2">
                <a
                  :href="`tel:${request.phone}`"
                  class="inline-flex h-[38px] items-center rounded-lg border border-surface-border bg-surface-section px-4 text-sm font-bold text-text-primary hover:border-primary"
                >
                  اتصل
                </a>
                <a
                  :href="request.whatsapp_url"
                  target="_blank"
                  rel="noopener"
                  class="inline-flex h-[38px] items-center rounded-lg bg-success px-4 text-sm font-bold text-white hover:bg-success/90"
                >
                  واتساب
                </a>
              </div>
            </div>
            <p class="mt-3 text-sm text-text-secondary">
              عايز يبدأ <span class="font-bold text-text-primary">{{ request.study_name }}</span>
              <template v-if="request.size_name"> - {{ request.size_name }}</template>
              <template v-if="request.region_name"> في {{ request.region_name }}</template>
            </p>
            <p
              v-if="request.materials"
              class="mt-2 whitespace-pre-line text-sm text-text-secondary"
            >
              <span class="font-bold text-text-primary">محتاج:</span> {{ request.materials }}
            </p>
          </section>

          <div>
            <span class="mb-1.5 block text-xs font-semibold text-text-muted">وصلنا وين؟</span>
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-5">
              <button
                v-for="option in statuses"
                :key="option.value"
                type="button"
                class="min-h-[42px] rounded-lg border px-2 text-xs font-bold transition-colors"
                :class="
                  form.status === option.value
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-surface-border bg-surface-section text-text-secondary hover:border-primary/70'
                "
                :disabled="!canManage"
                :aria-pressed="form.status === option.value"
                @click="form.status = option.value"
              >
                {{ option.label }}
              </button>
            </div>
            <AppFieldError :message="errors.status" />
          </div>

          <template v-if="canManage">
            <template v-if="needsDeal">
              <div>
                <span class="mb-1.5 block text-xs font-semibold text-text-muted">كيف يشتري؟</span>
                <AppSegmented v-model="form.fulfilment" :options="FULFILMENTS" />
              </div>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div v-if="isReferral && canPickSupplier">
                  <SupplierDropdown
                    id="request-supplier"
                    v-model="form.supplier_id"
                    label="المورد"
                  />
                  <AppFieldError :message="errors.supplier_id" />
                </div>
                <div v-if="hasBought">
                  <AppCurrencyInput
                    id="request-deal"
                    v-model="form.deal_amount"
                    label="اشترى بكم؟"
                  />
                  <AppFieldError :message="errors.deal_amount" />
                </div>
              </div>

              <div
                v-if="isReferral && hasBought"
                class="rounded-xl border border-surface-border p-4"
              >
                <div v-if="isEditingCommission">
                  <AppCurrencyInput
                    id="request-commission"
                    v-model="form.commission_amount"
                    label="العمولة"
                  />
                  <button
                    type="button"
                    class="mt-1 text-xs font-bold text-primary hover:underline"
                    @click="isEditingCommission = false"
                  >
                    احسبها من اتفاق المورد
                  </button>
                </div>
                <div v-else class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p class="text-xs font-semibold text-text-muted">العمولة من المورد</p>
                    <p class="text-lg font-bold text-text-primary">{{ commissionText }}</p>
                    <p v-if="termsText" class="text-xs text-text-muted">{{ termsText }}</p>
                    <button
                      v-if="form.supplier_id && areTermsLoaded && !terms"
                      type="button"
                      class="text-xs font-bold text-primary hover:underline"
                      @click="$emit('terms')"
                    >
                      سجّل اتفاقاً مع هذا المورد
                    </button>
                  </div>
                  <button
                    type="button"
                    class="text-xs font-bold text-primary hover:underline"
                    @click="editCommission"
                  >
                    اكتبها بنفسك
                  </button>
                </div>
                <AppFieldError :message="errors.commission_amount" />
              </div>
            </template>

            <AppTextarea
              id="request-notes"
              v-model="form.staff_notes"
              label="ملاحظاتك"
              placeholder="ماذا قال العميل؟ ومتى ترجع له؟"
              rows="3"
            />
          </template>
          <AppFieldError :message="generalError" />
        </form>

        <template #footer>
          <AppButton variant="secondary" :disabled="saving" @click="$emit('close')"
            >إغلاق</AppButton
          >
          <AppButton v-if="canManage" type="submit" form="request-form" :disabled="saving">
            {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
          </AppButton>
        </template>
      </AppDialog>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import SupplierDropdown from '@/modules/purchasing/forms/SupplierDropdown.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { formatCurrency } from '@/utils/formatters'
import { termsLabel } from '@/modules/studies/format'
import service from '@/modules/studies/services/requests.service'

const STATUSES = [
  { value: 'new', label: 'جديد' },
  { value: 'connected', label: 'وصل بالمورد' },
  { value: 'bought', label: 'اشترى' },
  { value: 'commission_paid', label: 'قُبضت العمولة' },
  { value: 'cancelled', label: 'ملغي' },
]
const FULFILMENTS = [
  { value: 'referral', label: 'من مورد ونأخذ عمولة' },
  { value: 'direct_sale', label: 'يشتري منا مباشرة' },
]

const props = defineProps({
  request: { type: Object, required: true },
})

const emit = defineEmits(['close', 'saved', 'terms'])

const toast = useToast()
const authStore = useAuthStore()
const canManage = computed(() => authStore.can('studies.requests.manage'))
const canPickSupplier = computed(() => authStore.can('core.partners.view'))
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'status',
  'supplier_id',
  'deal_amount',
  'commission_amount',
])

const form = reactive({
  status: props.request.status,
  fulfilment: props.request.fulfilment,
  supplier_id: props.request.supplier_id,
  deal_amount: props.request.deal_amount,
  commission_amount: props.request.commission_amount,
  staff_notes: props.request.staff_notes || '',
})
const saving = ref(false)
const isEditingCommission = ref(false)
const allTerms = ref([])
const areTermsLoaded = ref(false)

const isReferral = computed(() => form.fulfilment === 'referral')
// البيع المباشر لا عمولة له من مورد
const statuses = computed(() =>
  STATUSES.filter((option) => isReferral.value || option.value !== 'commission_paid'),
)
const needsDeal = computed(() => !['new', 'cancelled'].includes(form.status))
const hasBought = computed(() => ['bought', 'commission_paid'].includes(form.status))

onMounted(async () => {
  try {
    allTerms.value = (await service.terms()).data.data
    areTermsLoaded.value = true
  } catch {
    // العمولة يحسبها الخادم عند الحفظ، والاتفاق هنا للعرض فقط
  }
})
const terms = computed(() => allTerms.value.find((row) => row.supplier_id === form.supplier_id))
const termsText = computed(() => (terms.value ? `الاتفاق: ${termsLabel(terms.value)}` : ''))

const isDealChanged = computed(
  () =>
    form.supplier_id !== props.request.supplier_id ||
    Number(form.deal_amount) !== Number(props.request.deal_amount) ||
    form.fulfilment !== props.request.fulfilment,
)
const commissionText = computed(() => {
  if (!isDealChanged.value && props.request.commission_amount !== null) {
    return formatCurrency(props.request.commission_amount)
  }
  if (!form.supplier_id) return 'اختر المورد'
  if (!terms.value) return 'لا يوجد اتفاق مسجل'
  return Number(form.deal_amount) ? 'تُحسب عند الحفظ' : 'اكتب قيمة الشراء'
})

const editCommission = () => {
  form.commission_amount = props.request.commission_amount
  isEditingCommission.value = true
}

const payload = () => {
  const data = { status: form.status, staff_notes: form.staff_notes.trim() || null }
  if (needsDeal.value) {
    data.fulfilment = form.fulfilment
    data.supplier_id = isReferral.value ? form.supplier_id : null
    if (hasBought.value) data.deal_amount = form.deal_amount
    // دون إرسالها يحسبها الخادم من اتفاق المورد
    if (isReferral.value && hasBought.value && isEditingCommission.value) {
      data.commission_amount = form.commission_amount
    }
  }
  return data
}

const save = async () => {
  if (saving.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.update(props.request.id, payload())
    toast.success(data.message)
    emit('saved', data.data)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
