<!-- src/modules/studies/views/PricesBoard.vue -->
<!-- تحديث الأسعار في أقل وقت: القديم أولاً، وتأكيده بنقرة أو كتابة الجديد في مكانه -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 class="text-2xl font-bold text-text-primary">الأسعار</h1>
        <div class="flex flex-wrap gap-2">
          <AppButton variant="secondary" @click="dialog = 'regions'">
            الولايات{{ areRegionsLoaded ? ` (${openRegions.length} مفتوحة)` : '' }}
          </AppButton>
          <AppButton variant="secondary" @click="dialog = 'items'">البنود</AppButton>
          <AppButton v-if="canManage" @click="dialog = 'price'">+ سعر جديد</AppButton>
        </div>
      </div>

      <DollarCard :can-manage="canManage" @changed="load" />

      <div
        v-if="areRegionsLoaded && !openRegions.length"
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/5 p-4"
      >
        <p class="text-sm font-bold text-text-primary">
          كل الولايات مقفولة. افتح الولاية التي ستبدأ بها حتى تظهر دراساتها في التطبيق.
        </p>
        <AppButton size="sm" @click="dialog = 'regions'">افتح ولاية</AppButton>
      </div>

      <div class="space-y-6" @keydown.enter="focusNext">
        <MissingPrices
          v-if="visibleMissing.length"
          :missing="visibleMissing"
          :can-manage="canManage"
          :value-of="valueOf"
          :error-of="errorOf"
          @write="write"
        />

        <AppCard>
          <div class="mb-4 grid grid-cols-1 gap-3 lg:grid-cols-[1.4fr_1fr_1fr]">
            <AppSegmented v-model="view" :options="views" />
            <AppInput id="prices-search" v-model="searchText" placeholder="ابحث باسم البند" />
            <AppDropdown
              id="prices-region"
              v-model="regionId"
              :options="openRegions"
              placeholder="كل الولايات"
            />
          </div>

          <p v-if="loading && !rows.length" class="py-12 text-center text-sm text-text-muted">
            جارٍ التحميل...
          </p>
          <div v-else-if="!visibleRows.length" class="py-12 text-center">
            <CheckCircleIcon
              v-if="view === 'due' && rows.length && !searchText.trim()"
              class="mx-auto mb-2 h-10 w-10 text-success"
            />
            <p class="text-sm font-bold text-text-secondary">{{ emptyText }}</p>
          </div>
          <ul
            v-else
            class="divide-y divide-surface-border rounded-xl border border-surface-border bg-surface-section"
          >
            <PriceRow
              v-for="row in visibleRows"
              :key="row.id"
              :row="row"
              :draft="valueOf(row)"
              :error="errorOf(row)"
              :can-manage="canManage"
              :confirming="confirmingId === row.id"
              @write="write(row, $event)"
              @confirm="confirmUnchanged(row)"
              @history="historyItem = { id: row.item_id, name: row.item_name }"
            />
          </ul>
        </AppCard>
      </div>

      <PriceSaveBar
        v-if="count"
        v-model:status="shared.status"
        v-model:supplier-id="shared.supplier_id"
        v-model:date="shared.price_date"
        :count="count"
        :saving="saving"
        :error="saveError"
        :can-pick-supplier="canPickSupplier"
        @save="save"
        @clear="clear"
      />
    </div>

    <ItemsDialog
      v-if="dialog === 'items'"
      :items="items"
      :can-manage="canManage"
      @close="dialog = ''"
      @changed="refreshItems"
    />
    <RegionsDialog
      v-if="dialog === 'regions'"
      :regions="regions"
      :can-manage="canManage"
      @close="dialog = ''"
      @changed="refreshRegions"
    />
    <PriceFormDialog
      v-if="dialog === 'price'"
      :items="items"
      :regions="openRegions"
      :can-pick-supplier="canPickSupplier"
      @close="dialog = ''"
      @item-added="loadItems"
      @saved="finishPrice"
    />
    <PriceHistoryDialog
      v-if="historyItem"
      :item="historyItem"
      :can-manage="canManage"
      @close="historyItem = null"
      @changed="load"
    />
    <LeaveConfirm :guard="guard" message="كتبت أسعاراً ولم تحفظها. تخرج وتتركها؟" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { CheckCircleIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import LeaveConfirm from '@/modules/studies/components/LeaveConfirm.vue'
import DollarCard from './prices/DollarCard.vue'
import ItemsDialog from './prices/ItemsDialog.vue'
import MissingPrices from './prices/MissingPrices.vue'
import PriceFormDialog from './prices/PriceFormDialog.vue'
import PriceHistoryDialog from './prices/PriceHistoryDialog.vue'
import PriceRow from './prices/PriceRow.vue'
import PriceSaveBar from './prices/PriceSaveBar.vue'
import RegionsDialog from './prices/RegionsDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { useLeaveGuard } from '@/modules/studies/composables/useLeaveGuard'
import { usePriceDrafts } from '@/modules/studies/composables/usePriceDrafts'
import { useStudyLists } from '@/modules/studies/composables/useStudyLists'
import { todayString } from '@/utils/dates'
import service from '@/modules/studies/services/prices.service'

const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()
const canManage = computed(() => authStore.can('studies.prices.manage'))
const canPickSupplier = computed(() => authStore.can('core.partners.view'))

const { items, regions, openRegions, loadItems, loadRegions } = useStudyLists()
const { count, write, valueOf, errorOf, clear, payload, showRowErrors } = usePriceDrafts()
const guard = useLeaveGuard(() => count.value > 0)

const rows = ref([])
const missing = ref([])
const loading = ref(true)
const saving = ref(false)
const saveError = ref('')
const confirmingId = ref(null)
const areRegionsLoaded = ref(false)
const dialog = ref('')
const historyItem = ref(null)
const view = ref('due')
const searchText = ref('')
const regionId = ref(Number(route.query.region) || null)
const shared = reactive({ status: 'confirmed', supplier_id: null, price_date: todayString() })

const isDue = (row) => row.today.is_old || row.today.status !== 'confirmed'
const views = computed(() => [
  { value: 'due', label: `محتاجة تأكيد (${rows.value.filter(isDue).length})` },
  { value: 'all', label: `الكل (${rows.value.length})` },
])

const visibleMissing = computed(() =>
  regionId.value
    ? missing.value.filter((group) => group.region_id === regionId.value)
    : missing.value,
)

const visibleRows = computed(() => {
  const text = searchText.value.trim()
  return rows.value.filter(
    (row) =>
      (view.value === 'all' || isDue(row) || row.isJustConfirmed) &&
      (!text || row.item_name.includes(text)),
  )
})

const emptyText = computed(() => {
  if (!rows.value.length) return 'لا توجد أسعار بعد. ابدأ بـ «سعر جديد».'
  if (searchText.value.trim()) return 'لا يوجد بند بهذا الاسم.'
  return 'كل الأسعار مؤكدة وحديثة.'
})

let latest = 0
const load = async () => {
  const current = ++latest
  loading.value = true
  try {
    const { data } = await service.board(regionId.value)
    if (current !== latest) return
    rows.value = data.data
    missing.value = data.missing
  } catch (error) {
    if (current === latest) toast.error(errorMessage(error, 'تعذر تحميل الأسعار.'))
  } finally {
    if (current === latest) loading.value = false
  }
}
watch(regionId, load)

onMounted(async () => {
  load()
  loadItems()
  await loadRegions()
  areRegionsLoaded.value = regions.value.length > 0
})

const refreshItems = () => Promise.all([loadItems(), load()])
const refreshRegions = () => Promise.all([loadRegions(), load()])
const finishPrice = () => {
  dialog.value = ''
  load()
}

// يبقى الصف في مكانه بعد التأكيد حتى لا تقفز القائمة تحت يد المستخدم
const confirmUnchanged = async (row) => {
  confirmingId.value = row.id
  try {
    const { data } = await service.confirmUnchanged(row.id)
    const index = rows.value.findIndex((item) => item.id === row.id)
    if (index < 0) return
    rows.value[index] = {
      ...row,
      id: data.data.id,
      recorded_status: 'confirmed',
      price_date: data.data.price_date,
      isJustConfirmed: true,
      today: {
        ...row.today,
        price: row.recorded_price,
        status: 'confirmed',
        status_label: 'مؤكد',
        price_date: data.data.price_date,
        age_days: 0,
        is_old: false,
      },
    }
  } catch (error) {
    toast.error(errorMessage(error))
  } finally {
    confirmingId.value = null
  }
}

const save = async () => {
  if (saving.value || !count.value) return
  saveError.value = ''
  if (!shared.price_date) {
    saveError.value = 'حدد تاريخ السعر.'
    return
  }
  saving.value = true
  try {
    const { data } = await service.record(payload(shared))
    toast.success(data.message)
    clear()
    Object.assign(shared, { status: 'confirmed', supplier_id: null, price_date: todayString() })
    await load()
  } catch (error) {
    saveError.value = showRowErrors(error)
      ? 'راجع الأسعار المعلّمة، ولم يُحفظ شيء بعد.'
      : errorMessage(error, 'تعذر حفظ الأسعار. حاول مرة أخرى.')
  } finally {
    saving.value = false
  }
}

// Enter ينتقل إلى السعر التالي، كجدول الحسابات
const focusNext = (event) => {
  if (!event.target.closest('[data-price-input]')) return
  event.preventDefault()
  const inputs = [...event.currentTarget.querySelectorAll('[data-price-input] input')]
  inputs[inputs.indexOf(event.target) + 1]?.focus()
}
</script>
