<!-- src/modules/loyalty/views/MemberDetails.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-5xl space-y-6 pb-12">
      <RouterLink
        :to="{ name: 'LoyaltyMembers' }"
        class="inline-block text-sm font-bold text-text-secondary hover:text-primary"
      >
        → كل الأعضاء
      </RouterLink>

      <p v-if="loading" class="py-16 text-center text-text-muted">جارٍ التحميل...</p>
      <template v-else-if="member">
        <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 class="flex flex-wrap items-center gap-3 text-2xl font-bold text-text-primary">
              {{ member.name }}
              <AppBadge v-if="!member.is_active" size="md">عضوية موقوفة</AppBadge>
            </h1>
            <p class="mt-1 text-sm text-text-secondary">
              <span dir="ltr">{{ member.phone }}</span> · رقم العضو
              <span dir="ltr">{{ member.member_number }}</span>
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <AppButton
              v-if="authStore.can('loyalty.members.adjust_points')"
              variant="secondary"
              size="sm"
              @click="dialog = 'adjust'"
            >
              تسوية النقاط
            </AppButton>
            <AppButton
              v-if="authStore.can('loyalty.members.transfer')"
              variant="secondary"
              size="sm"
              @click="dialog = 'transfer'"
            >
              نقل إلى شريحة
            </AppButton>
            <AppButton
              v-if="authStore.can('loyalty.members.update')"
              variant="outline"
              size="sm"
              @click="isTogglingActive = true"
            >
              {{ member.is_active ? 'إيقاف العضوية' : 'تفعيل العضوية' }}
            </AppButton>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="rounded-xl border border-points/30 bg-points/10 p-5">
            <p class="text-xs font-semibold text-text-secondary">رصيد النقاط</p>
            <p class="mt-1 text-3xl font-bold text-points">
              {{ numberText(member.points_balance) }}
            </p>
            <p class="mt-1 text-sm font-bold text-text-primary">
              تساوي {{ formatCurrency(member.points_value) }}
            </p>
            <p
              v-if="member.expiring_points > 0"
              class="mt-1 text-sm font-bold"
              :class="TONES.notice"
            >
              تنتهي {{ pointsText(member.expiring_points) }} خلال
              {{ member.expiring_in_days }} يوماً
            </p>
          </div>
          <div class="rounded-xl border border-surface-border bg-surface-section p-5">
            <p class="text-xs font-semibold text-text-muted">الشريحة</p>
            <p class="mt-1 text-lg">
              <ColorName :name="member.segment?.name" :color="member.segment?.color" />
            </p>
            <p class="mt-3 text-xs font-semibold text-text-muted">الحالة</p>
            <p class="mt-1 text-sm font-bold text-text-primary">
              {{ member.customer_status }}
              <span class="font-normal text-text-secondary">
                {{
                  member.first_purchase_at
                    ? `· أول شراء ${dateText(member.first_purchase_at)}`
                    : '· لم يشترِ بعد'
                }}
              </span>
            </p>
          </div>
          <div class="rounded-xl border border-surface-border bg-surface-section p-5">
            <p class="text-xs font-semibold text-text-muted">المستوى</p>
            <p class="mt-1 text-lg">
              <ColorName :name="member.level?.name" :color="member.level?.color" />
            </p>
            <p v-if="member.next_level" class="mt-3 text-sm text-text-secondary">
              {{ nextLevelText(member.next_level) }}
            </p>
            <p class="mt-3 text-xs text-text-muted">عضو منذ {{ dateText(member.joined_at) }}</p>
          </div>
        </div>

        <AppCard>
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-lg font-bold text-text-primary">حركة النقاط</h2>
            <div class="w-full sm:w-56">
              <AppDropdown
                id="points-type"
                v-model="type"
                :options="MOVEMENT_TYPES"
                :filter="false"
                placeholder="كل الحركات"
                @update:model-value="load(1)"
              />
            </div>
          </div>
          <AppTable
            :headers="HEADERS"
            :items="items"
            :is-loading="loadingPoints"
            :row-clickable="false"
          >
            <template #cell-happened_at="{ item }">
              <span class="text-text-secondary">{{ dateTimeText(item.happened_at) }}</span>
            </template>
            <template #cell-type_label="{ item }">
              <span class="block font-bold text-text-primary">{{ item.type_label }}</span>
              <span v-if="item.reason" class="whitespace-normal text-xs text-text-secondary">
                {{ item.reason }}
              </span>
            </template>
            <template #cell-points="{ item }">
              <span
                class="text-base font-bold"
                :class="item.points < 0 ? TONES.loss : TONES.points"
                dir="ltr"
              >
                {{ item.points > 0 ? '+' : '' }}{{ numberText(item.points) }}
              </span>
            </template>
            <template #cell-invoice_number="{ item }">
              <RouterLink
                v-if="item.sales_invoice_id && authStore.can('sales.invoices.view')"
                :to="{ name: 'sales.invoices.show', params: { id: item.sales_invoice_id } }"
                class="font-bold text-text-secondary hover:text-primary hover:underline"
                dir="ltr"
              >
                {{ item.invoice_number }}
              </RouterLink>
              <span v-else class="text-text-secondary" dir="ltr">
                {{ item.invoice_number || '—' }}
              </span>
            </template>
            <template #cell-created_by="{ item }">
              <span class="text-text-secondary">{{ item.created_by || 'النظام' }}</span>
            </template>
          </AppTable>
          <AppPagination :meta="meta" @page-change="load" />
        </AppCard>

        <AppCard v-if="member.transfers?.length > 0">
          <h2 class="mb-3 text-lg font-bold text-text-primary">سجل النقل بين الشرائح</h2>
          <ul class="divide-y divide-surface-border">
            <li v-for="transfer in member.transfers" :key="transfer.id" class="py-3 text-sm">
              <p class="font-bold text-text-primary">
                من {{ transfer.from || '—' }} إلى {{ transfer.to || '—' }}
              </p>
              <p class="mt-0.5 text-text-secondary">
                {{ transfer.reason }} · {{ transfer.created_by }} ·
                {{ dateText(transfer.created_at) }}
              </p>
            </li>
          </ul>
        </AppCard>
      </template>
      <AppCard v-else class="text-center">
        <p class="mb-3 text-sm text-text-secondary">تعذر تحميل بيانات العضو.</p>
        <AppButton variant="secondary" @click="refresh">إعادة المحاولة</AppButton>
      </AppCard>
    </div>

    <MemberActionDialog
      v-if="dialog"
      :member="member"
      :action="dialog"
      @close="dialog = ''"
      @saved="refresh"
    />
    <AppConfirmDialog
      v-model="isTogglingActive"
      :title="member?.is_active ? 'إيقاف العضوية' : 'تفعيل العضوية'"
      :message="
        member?.is_active
          ? 'لن يكسب العضو نقاطاً ولن تشمله عروض الأعضاء. نقاطه تبقى محفوظة حتى تفعّله من جديد.'
          : 'يعود العضو إلى الكسب والعروض بنقاطه السابقة.'
      "
      @confirmed="toggleActive"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppTable from '@/components/ui/AppTable.vue'
import ColorName from '@/modules/loyalty/components/ColorName.vue'
import MemberActionDialog from './members/MemberActionDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { usePagedList } from '@/composables/usePagedList'
import {
  TONES,
  dateText,
  dateTimeText,
  nextLevelText,
  numberText,
  pointsText,
} from '@/modules/loyalty/format'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/loyalty/services/loyalty.service'

const HEADERS = [
  { key: 'happened_at', label: 'الوقت' },
  { key: 'type_label', label: 'الحركة' },
  { key: 'points', label: 'النقاط' },
  { key: 'invoice_number', label: 'الفاتورة' },
  { key: 'created_by', label: 'بواسطة' },
]
const MOVEMENT_TYPES = [
  { id: 'earn', name: 'كسب من فاتورة' },
  { id: 'redeem', name: 'دفع بالنقاط' },
  { id: 'expire', name: 'انتهاء صلاحية' },
  { id: 'adjust', name: 'تسوية يدوية' },
]

const memberId = useRoute().params.id
const authStore = useAuthStore()
const toast = useToast()
const member = ref(null)
const loading = ref(true)
const dialog = ref('')
const isTogglingActive = ref(false)
const type = ref(null)

const {
  items,
  meta,
  loading: loadingPoints,
  load,
} = usePagedList(
  (params) => service.memberPoints(memberId, params),
  () => ({ type: type.value }),
)

const refresh = async () => {
  try {
    const { data } = await service.findMember(memberId)
    member.value = data.data
    load(1)
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل بيانات العضو.'))
  } finally {
    loading.value = false
  }
}
onMounted(refresh)

const toggleActive = async () => {
  try {
    const { data } = await service.setMemberActive(memberId, !member.value.is_active)
    toast.success(data.message)
    refresh()
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
