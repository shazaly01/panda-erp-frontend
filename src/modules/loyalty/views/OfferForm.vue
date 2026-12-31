<!-- src/modules/loyalty/views/OfferForm.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-6xl space-y-6 pb-12">
      <div>
        <RouterLink
          :to="{ name: 'LoyaltyOffers' }"
          class="inline-block text-sm font-bold text-text-secondary hover:text-primary"
        >
          → كل العروض
        </RouterLink>
        <h1 class="mt-2 flex flex-wrap items-center gap-3 text-2xl font-bold text-text-primary">
          {{ offer ? offer.name : offerId ? 'العرض' : 'عرض جديد' }}
          <AppBadge v-if="offer" size="md" :variant="OFFER_STATUS_VARIANTS[offer.status]">
            {{ offer.status_label }}
          </AppBadge>
        </h1>
      </div>

      <p v-if="loading" class="py-16 text-center text-text-muted">جارٍ التحميل...</p>
      <AppCard v-else-if="offerId && !offer" class="text-center">
        <p class="mb-3 text-sm text-text-secondary">تعذر تحميل العرض.</p>
        <AppButton variant="secondary" @click="load">إعادة المحاولة</AppButton>
      </AppCard>

      <form
        v-else
        class="grid grid-cols-1 items-start gap-6 lg:grid-cols-3"
        novalidate
        @submit.prevent="save"
      >
        <div class="space-y-5 lg:col-span-2">
          <div
            v-if="isUsed"
            class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm dark:border-amber-500/30 dark:bg-amber-950/40"
            :class="TONES.notice"
          >
            <p class="font-bold">استُخدم العرض في {{ numberText(offer.uses_count) }} فاتورة.</p>
            <p>
              محتواه ثابت حتى لا تتغير حسابات تلك الفواتير. يمكنك تغيير اسمه ونهايته وعدده، أو
              تكراره لتعدّل فيه كما تريد.
            </p>
          </div>

          <AppCard>
            <h2 class="mb-4 text-lg font-bold text-text-primary">1. ماذا تقدم؟</h2>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                v-for="item in OFFER_TYPES"
                :key="item.value"
                type="button"
                class="flex items-center gap-3 rounded-xl border p-4 text-right transition-colors disabled:cursor-not-allowed"
                :class="
                  form.type === item.value
                    ? 'border-primary bg-primary/10'
                    : 'border-surface-border bg-surface-section enabled:hover:border-primary/70'
                "
                :aria-pressed="form.type === item.value"
                :disabled="isLocked"
                @click="form.type = item.value"
              >
                <component
                  :is="item.value === 'gift' ? GiftIcon : TagIcon"
                  class="h-7 w-7 shrink-0"
                  :class="TONES.saving"
                />
                <span>
                  <span class="block text-base font-bold text-text-primary">{{ item.label }}</span>
                  <span class="block text-xs text-text-secondary">{{ item.hint }}</span>
                </span>
              </button>
            </div>

            <fieldset v-if="form.type === 'price'" :disabled="isLocked" class="mt-4 space-y-3">
              <AppSegmented v-model="form.discount_type" :options="DISCOUNT_TYPES" />
              <div class="sm:w-1/2">
                <AppInput
                  id="offer-value"
                  v-model="form.discount_value"
                  type="number"
                  :label="VALUE_LABELS[form.discount_type]"
                />
                <AppFieldError :message="errors.discount_value" />
              </div>
            </fieldset>
          </AppCard>

          <AppCard>
            <h2 class="mb-4 text-lg font-bold text-text-primary">
              2. {{ form.type === 'price' ? 'على أي أصناف؟' : 'ماذا يشتري وما هديته؟' }}
            </h2>
            <OfferItems
              v-if="form.type === 'price'"
              id="offer-targets"
              v-model:rows="form.targets"
              :categories="categoryStore.categories"
              :disabled="isLocked"
              :error="errors.targets"
            />
            <template v-else>
              <p class="mb-2 text-sm font-bold text-text-primary">يشتري العميل</p>
              <OfferItems
                id="offer-buy"
                v-model:rows="form.buy_items"
                with-quantity
                :categories="categoryStore.categories"
                :disabled="isLocked"
                :error="errors.buy_items"
              />
              <p class="mb-2 mt-6 text-sm font-bold" :class="TONES.saving">ويأخذ هدية</p>
              <ProductSearch
                v-if="!form.gift && !isLocked"
                id="offer-gift-product"
                placeholder="ابحث باسم صنف الهدية"
                :filters="{ can_be_sold: 1 }"
                @select="form.gift = rowOfProduct($event)"
              />
              <div
                v-if="form.gift"
                class="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 dark:border-emerald-500/30 dark:bg-emerald-950/40"
              >
                <span class="min-w-[8rem] flex-1 text-sm font-bold text-text-primary">
                  {{ form.gift.title }}
                </span>
                <div class="w-24">
                  <AppInput
                    id="offer-gift-quantity"
                    v-model="form.gift.quantity"
                    type="number"
                    :disabled="isLocked"
                    input-class="text-center"
                  />
                </div>
                <div class="w-36">
                  <AppDropdown
                    id="offer-gift-unit"
                    v-model="form.gift.product_unit_id"
                    :options="form.gift.units"
                    :filter="false"
                    :disabled="isLocked || form.gift.units.length === 0"
                    placeholder="الوحدة الأساسية"
                  />
                </div>
                <button
                  v-if="!isLocked"
                  type="button"
                  class="text-xs font-bold hover:underline"
                  :class="TONES.loss"
                  @click="form.gift = null"
                >
                  تغيير
                </button>
              </div>
              <AppFieldError :message="errors.gift" />
            </template>
          </AppCard>

          <AppCard>
            <h2 class="mb-4 text-lg font-bold text-text-primary">3. لمن العرض؟</h2>
            <fieldset :disabled="isLocked">
              <AppSegmented v-model="form.audience" :options="AUDIENCES" />
              <div v-if="form.audience === 'segments'" class="mt-3 flex flex-wrap gap-2">
                <button
                  v-for="segment in segments"
                  :key="segment.id"
                  type="button"
                  class="rounded-lg border px-3 py-2 text-sm transition-colors"
                  :class="
                    form.segment_ids.includes(segment.id)
                      ? 'border-primary bg-primary/10'
                      : 'border-surface-border bg-surface-section hover:border-primary/70'
                  "
                  :aria-pressed="form.segment_ids.includes(segment.id)"
                  @click="toggleSegment(segment.id)"
                >
                  <ColorName :name="segment.name" :color="segment.color" />
                </button>
                <p v-if="segments.length === 0" class="text-sm" :class="TONES.notice">
                  لا توجد شرائح. أضفها من إعدادات الولاء.
                </p>
              </div>
              <AppFieldError :message="errors.segment_ids" />
            </fieldset>
          </AppCard>

          <AppCard>
            <h2 class="mb-4 text-lg font-bold text-text-primary">4. اسمه ومدته</h2>
            <fieldset :disabled="!canEdit" class="space-y-4">
              <div>
                <AppInput
                  id="offer-name"
                  v-model="form.name"
                  label="اسم العرض كما يراه الكاشير"
                  placeholder="مثل: عرض العيد"
                />
                <AppFieldError :message="errors.name" />
              </div>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <AppInput
                    id="offer-start"
                    v-model="form.start_date"
                    type="date"
                    label="يبدأ"
                    :disabled="isLocked"
                  />
                  <AppFieldError :message="errors.starts_at" />
                </div>
                <div>
                  <AppInput
                    id="offer-end"
                    v-model="form.end_date"
                    type="date"
                    label="آخر يوم (فارغ: حتى توقفه)"
                  />
                  <AppFieldError :message="errors.ends_at" />
                </div>
                <template v-if="hasTimes">
                  <AppInput
                    id="offer-start-time"
                    v-model="form.start_time"
                    type="time"
                    label="ساعة البداية"
                    :disabled="isLocked"
                  />
                  <AppInput
                    id="offer-end-time"
                    v-model="form.end_time"
                    type="time"
                    label="ساعة النهاية"
                    :disabled="!form.end_date"
                  />
                </template>
              </div>
              <button
                v-if="!hasTimes && canEdit"
                type="button"
                class="text-sm font-bold text-text-secondary underline-offset-4 hover:text-primary hover:underline"
                @click="hasTimes = true"
              >
                تحديد الساعة أيضاً
              </button>
            </fieldset>
          </AppCard>

          <DetailsFold
            title="كود وحدود (اختياري)"
            hint="كود يقوله العميل، أو أقصى عدد للاستخدام"
            :open="hasLimits"
          >
            <fieldset :disabled="!canEdit" class="space-y-4">
              <div class="sm:w-1/2">
                <AppInput
                  id="offer-code"
                  v-model="form.code"
                  label="كود العرض: لا يعمل إلا إذا كتبه الكاشير"
                  placeholder="مثل: EID"
                  dir="ltr"
                  :disabled="isLocked"
                />
                <AppFieldError :message="errors.code" />
              </div>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div v-if="form.type === 'gift'">
                  <AppInput
                    id="offer-per-invoice"
                    v-model="form.max_per_invoice"
                    type="number"
                    label="أقصى هدايا في الفاتورة الواحدة"
                    placeholder="بلا حد"
                    :disabled="isLocked"
                  />
                  <AppFieldError :message="errors.max_per_invoice" />
                </div>
                <div v-if="form.audience !== 'everyone'">
                  <AppInput
                    id="offer-per-member"
                    v-model="form.max_per_member"
                    type="number"
                    label="أقصى فواتير للعضو الواحد"
                    placeholder="بلا حد"
                    :disabled="isLocked"
                  />
                  <AppFieldError :message="errors.max_per_member" />
                </div>
                <div>
                  <AppInput
                    id="offer-max-uses"
                    v-model="form.max_uses"
                    type="number"
                    label="أقصى فواتير للعرض كله"
                    placeholder="بلا حد"
                  />
                  <AppFieldError :message="errors.max_uses" />
                </div>
              </div>
              <AppTextarea id="offer-notes" v-model="form.notes" label="ملاحظات لكم" rows="2" />
            </fieldset>
          </DetailsFold>
        </div>

        <div class="space-y-4 lg:sticky lg:top-4">
          <OfferSummary
            :form="form"
            :segments="segments"
            :can-preview="authStore.can(['loyalty.offers.create', 'loyalty.offers.update'])"
          >
            <AppFieldError class="mt-4" :message="generalError" />
            <AppButton
              v-if="canEdit"
              type="submit"
              class="mt-5 w-full"
              :disabled="saving || !canSave"
            >
              {{ saving ? 'جارٍ الحفظ...' : offerId ? 'حفظ التعديل' : 'حفظ العرض' }}
            </AppButton>
          </OfferSummary>
          <div v-if="offer" class="flex flex-wrap justify-center gap-5 text-sm font-bold">
            <button
              v-if="authStore.can('loyalty.offers.create')"
              type="button"
              class="text-text-secondary hover:text-primary hover:underline"
              @click="duplicate"
            >
              {{ isUsed ? 'كرّر وعدّل' : 'كرّر العرض' }}
            </button>
            <button
              v-if="!isUsed && authStore.can('loyalty.offers.delete')"
              type="button"
              class="hover:underline"
              :class="TONES.loss"
              @click="isDeleting = true"
            >
              حذف العرض
            </button>
          </div>
        </div>
      </form>
    </div>

    <AppConfirmDialog
      v-model="isDeleting"
      title="حذف العرض"
      :message="`يُحذف العرض «${offer?.name}» نهائياً.`"
      @confirmed="remove"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { GiftIcon, TagIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import ProductSearch from '@/modules/kitchen/components/ProductSearch.vue'
import ColorName from '@/modules/loyalty/components/ColorName.vue'
import DetailsFold from '@/modules/loyalty/components/DetailsFold.vue'
import OfferItems from './offers/OfferItems.vue'
import OfferSummary from './offers/OfferSummary.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { useCategoryStore } from '@/modules/inventory/stores/categoryStore'
import productService from '@/modules/inventory/services/product.service'
import { useLoyaltyLists } from '@/modules/loyalty/composables/useLoyaltyLists'
import { OFFER_STATUS_VARIANTS, TONES, numberText } from '@/modules/loyalty/format'
import {
  AUDIENCES,
  DISCOUNT_TYPES,
  OFFER_TYPES,
  emptyOffer,
  hasOfferContent,
  offerPayload,
  offerToForm,
  rowOfProduct,
} from '@/modules/loyalty/offerForm'
import { DEFAULT_CURRENCY } from '@/utils/formatters'
import service from '@/modules/loyalty/services/loyalty.service'

const VALUE_LABELS = {
  percentage: 'نسبة الخصم (%)',
  amount: `الخصم من كل وحدة (${DEFAULT_CURRENCY})`,
  fixed_price: `سعر الوحدة في العرض (${DEFAULT_CURRENCY})`,
}

const SCREENS = ['LoyaltyOfferCreate', 'LoyaltyOfferEdit']

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const categoryStore = useCategoryStore()
const { segments: allSegments, loadSegments } = useLoyaltyLists()

const offerId = computed(() => Number(route.params.id) || null)
const offer = ref(null)
const form = ref(emptyOffer())
const hasTimes = ref(false)
const loading = ref(false)
const saving = ref(false)
const isDeleting = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'name',
  'discount_value',
  'segment_ids',
  'starts_at',
  'ends_at',
  'code',
  'max_per_invoice',
  'max_per_member',
  'max_uses',
  'targets',
  'buy_items',
  'gift',
])

const canEdit = computed(() =>
  authStore.can(offerId.value ? 'loyalty.offers.update' : 'loyalty.offers.create'),
)
const isUsed = computed(() => (offer.value?.uses_count || 0) > 0)
const isLocked = computed(() => isUsed.value || !canEdit.value)
const hasLimits = computed(() =>
  Boolean(
    offer.value?.code ||
      offer.value?.max_per_invoice ||
      offer.value?.max_per_member ||
      offer.value?.max_uses ||
      offer.value?.notes ||
      errors.value.code ||
      errors.value.max_uses ||
      errors.value.max_per_member ||
      errors.value.max_per_invoice,
  ),
)
// الشريحة الموقوفة تظهر فقط إن كانت مختارة من قبل
const segments = computed(() =>
  allSegments.value.filter((item) => item.is_active || form.value.segment_ids.includes(item.id)),
)
const canSave = computed(() =>
  Boolean(
    form.value.name.trim() &&
      form.value.start_date &&
      hasOfferContent(form.value) &&
      (form.value.audience !== 'segments' || form.value.segment_ids.length > 0),
  ),
)

const setOffer = (data) => {
  offer.value = data
  form.value = offerToForm(data)
  hasTimes.value = Boolean(form.value.start_time || form.value.end_time)
}

// العرض المحفوظ يأتي بالوحدة المختارة وحدها، وتغييرها يحتاج باقي وحدات الصنف
const productRows = () =>
  [...form.value.targets, ...form.value.buy_items, form.value.gift].filter((row) => row?.product_id)
const loadUnits = async () => {
  for (const { key, product_id } of productRows()) {
    try {
      const { data } = await productService.find(product_id)
      // المستخدم قد يكون عدّل السطر أو حذفه أثناء التحميل
      const row = productRows().find((item) => item.key === key)
      if (row) row.units = rowOfProduct(data.data).units
    } catch (error) {
      // تبقى الوحدة المحفوظة كما هي
      console.error('تعذر تحميل وحدات الصنف:', error)
    }
  }
}

const load = async () => {
  if (!SCREENS.includes(route.name)) return // المستخدم يغادر الصفحة
  clearErrors()
  offer.value = null
  form.value = emptyOffer()
  hasTimes.value = false
  if (!offerId.value) return
  loading.value = true
  try {
    const { data } = await service.findOffer(offerId.value)
    setOffer(data.data)
    if (!isLocked.value) loadUnits()
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل العرض.'))
  } finally {
    loading.value = false
  }
}
onMounted(() => {
  loadSegments()
  if (canEdit.value) {
    categoryStore
      .fetchCategories()
      .catch((error) => toast.error(errorMessage(error, 'تعذر تحميل التصنيفات.')))
  }
})
watch(offerId, load, { immediate: true })

const toggleSegment = (id) => {
  const list = form.value.segment_ids
  form.value.segment_ids = list.includes(id) ? list.filter((item) => item !== id) : [...list, id]
}

const save = async () => {
  if (saving.value || !canSave.value) return
  clearErrors()
  saving.value = true
  try {
    const payload = offerPayload(form.value)
    // بداية العرض المستخدم تُعاد كما حُفظت بالثانية، وإلا عُدّت تغييراً
    if (isUsed.value) payload.starts_at = offer.value.starts_at
    const { data } = offerId.value
      ? await service.updateOffer(offerId.value, payload)
      : await service.createOffer(payload)
    toast.success(data.message)
    router.push({ name: 'LoyaltyOffers' })
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}

const duplicate = async () => {
  try {
    const { data } = await service.duplicateOffer(offerId.value)
    toast.success(data.message)
    router.push({ name: 'LoyaltyOfferEdit', params: { id: data.data.id } })
  } catch (error) {
    toast.error(errorMessage(error))
  }
}

const remove = async () => {
  try {
    const { data } = await service.deleteOffer(offerId.value)
    toast.success(data.message)
    router.push({ name: 'LoyaltyOffers' })
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
