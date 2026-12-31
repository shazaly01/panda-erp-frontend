<!-- src/modules/loyalty/views/OffersList.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 class="text-2xl font-bold text-text-primary">العروض</h1>
        <AppButton v-if="canCreate" @click="router.push({ name: 'LoyaltyOfferCreate' })">
          + عرض جديد
        </AppButton>
      </div>

      <div class="overflow-x-auto pb-1">
        <AppSegmented v-model="status" class="min-w-[32rem]" :options="STATUSES" />
      </div>
      <div class="max-w-md">
        <AppInput
          id="offers-search"
          v-model="searchText"
          placeholder="ابحث باسم العرض أو كوده"
          @update:model-value="search"
        />
      </div>

      <p v-if="loading && items.length === 0" class="py-16 text-center text-text-muted">
        جارٍ التحميل...
      </p>
      <AppCard v-else-if="items.length === 0" class="py-12 text-center">
        <GiftIcon class="mx-auto h-12 w-12 text-text-muted" />
        <p class="mt-3 text-base font-bold text-text-primary">{{ emptyText }}</p>
        <AppButton
          v-if="canCreate && !searchText"
          class="mt-4"
          @click="router.push({ name: 'LoyaltyOfferCreate' })"
        >
          إنشاء عرض
        </AppButton>
      </AppCard>
      <div
        v-else
        class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        :class="{ 'opacity-60': loading }"
      >
        <OfferCard
          v-for="offer in items"
          :key="offer.id"
          :offer="offer"
          :can-duplicate="canCreate"
          :can-stop="authStore.can('loyalty.offers.stop')"
          @duplicate="duplicate"
          @stop="askToStop"
        />
      </div>
      <AppPagination :meta="meta" @page-change="load" />
    </div>

    <AppConfirmDialog
      v-model="isStopping"
      title="إيقاف العرض"
      :message="`يتوقف العرض «${selected?.name}» فوراً عند كل الكاشيرات، ولا يعود للعمل. يمكنك تكراره لاحقاً.`"
      @confirmed="stop"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { GiftIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import OfferCard from './offers/OfferCard.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { usePagedList } from '@/composables/usePagedList'
import service from '@/modules/loyalty/services/loyalty.service'

const STATUSES = [
  { value: 'active', label: 'سارية' },
  { value: 'scheduled', label: 'لم تبدأ' },
  { value: 'ended', label: 'منتهية' },
  { value: 'stopped', label: 'موقوفة' },
  { value: 'all', label: 'الكل' },
]
const EMPTY = {
  active: 'لا يوجد عرض سارٍ الآن',
  scheduled: 'لا يوجد عرض ينتظر موعده',
  ended: 'لا توجد عروض منتهية',
  stopped: 'لا توجد عروض موقوفة',
  all: 'لم تنشئ أي عرض بعد',
}

const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const canCreate = computed(() => authStore.can('loyalty.offers.create'))
const status = ref('active')
const searchText = ref('')
const selected = ref(null)
const isStopping = ref(false)

const { items, meta, loading, load, reload, search } = usePagedList(service.offers, () => ({
  status: status.value === 'all' ? null : status.value,
  search: searchText.value.trim(),
  per_page: 12,
}))
onMounted(() => load())
watch(status, () => load(1))

const emptyText = computed(() =>
  searchText.value ? 'لا يوجد عرض بهذا البحث' : EMPTY[status.value],
)

const duplicate = async (offer) => {
  try {
    const { data } = await service.duplicateOffer(offer.id)
    toast.success(data.message)
    router.push({ name: 'LoyaltyOfferEdit', params: { id: data.data.id } })
  } catch (error) {
    toast.error(errorMessage(error))
  }
}

const askToStop = (offer) => {
  selected.value = offer
  isStopping.value = true
}
const stop = async () => {
  try {
    const { data } = await service.stopOffer(selected.value.id)
    toast.success(data.message)
    reload()
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
