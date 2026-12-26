<!-- src/modules/shareholding/views/members/MembersList.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 class="text-2xl font-bold text-text-primary">المساهمون</h1>
        <AppButton v-if="can('members.create')" @click="isFormOpen = true">+ مساهم جديد</AppButton>
      </div>

      <AppCard>
        <div class="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <AppInput
            id="members-search"
            v-model="searchText"
            placeholder="ابحث بالاسم أو رقم العضوية أو الهاتف"
            @update:model-value="list.search"
          />
          <AppSegmented v-if="can('subscriptions.view')" v-model="view" :options="VIEWS" />
        </div>

        <AppTable
          v-if="view === 'all'"
          :headers="MEMBER_HEADERS"
          :items="members.items.value"
          :is-loading="members.loading.value"
          @row-click="openMember($event.id)"
        >
          <template #cell-name="{ item }">
            <span class="block font-bold text-text-primary">{{ item.name }}</span>
            <span class="text-xs text-text-muted">
              <bdi>{{ item.member_number }}</bdi>
              <template v-if="item.phone">
                · <bdi>{{ item.phone }}</bdi></template
              >
            </span>
          </template>
          <template #cell-shares_balance="{ item }">
            <span class="font-bold text-text-primary">{{ item.shares_balance || 0 }}</span>
          </template>
          <template #cell-status="{ item }">
            <AppBadge :variant="MEMBER_STATUS_VARIANTS[item.status]">{{
              item.status_label
            }}</AppBadge>
          </template>
          <template #cell-actions="{ item }">
            <AppButton
              v-if="can('subscriptions.create') && ['pending', 'active'].includes(item.status)"
              size="sm"
              variant="outline"
              @click.stop="buyer = item"
            >
              شراء أسهم
            </AppButton>
          </template>
        </AppTable>

        <AppTable
          v-else
          :headers="OWING_HEADERS"
          :items="owing.items.value"
          :is-loading="owing.loading.value"
          @row-click="openMember($event.member_id)"
        >
          <template #cell-name="{ item }">
            <span class="block font-bold text-text-primary">{{ item.member_name }}</span>
            <span class="text-xs text-text-muted">{{ item.member_number }}</span>
          </template>
          <template #cell-shares="{ item }">
            <span class="text-text-secondary">
              اكتمل {{ item.shares_completed || 0 }} من {{ item.shares_count }}
            </span>
          </template>
          <template #cell-date="{ item }">
            <span class="text-text-secondary">{{ formatDate(item.date) }}</span>
          </template>
          <template #cell-remaining="{ item }">
            <span class="font-bold text-danger">{{ formatCurrency(item.remaining) }}</span>
          </template>
          <template #cell-actions="{ item }">
            <AppButton v-if="can('subscriptions.pay')" size="sm" @click.stop="payer = item">
              قبض
            </AppButton>
          </template>
        </AppTable>

        <AppPagination :meta="list.meta.value" @page-change="list.load" />
      </AppCard>
    </div>
    <MemberFormDialog
      v-if="isFormOpen"
      @close="isFormOpen = false"
      @saved="members.reload"
      @buy="buyNow"
    />
    <BuySharesDialog v-if="buyer" :member="buyer" @close="buyer = null" @saved="list.reload" />
    <PaySharesDialog
      v-if="payer"
      :subscription="payer"
      :member-name="payer.member_name"
      @close="payer = null"
      @saved="owing.reload"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import MemberFormDialog from './components/MemberFormDialog.vue'
import BuySharesDialog from './components/BuySharesDialog.vue'
import PaySharesDialog from './components/PaySharesDialog.vue'
import { usePagedList } from '@/composables/usePagedList'
import { MEMBER_STATUS_VARIANTS } from '@/modules/shareholding/shares'
import { formatCurrency, formatDate } from '@/utils/formatters'
import service from '@/modules/shareholding/services/shareholding.service'

const VIEWS = [
  { value: 'all', label: 'الكل' },
  { value: 'owing', label: 'عليهم متبقٍ' },
]
const MEMBER_HEADERS = [
  { key: 'name', label: 'المساهم' },
  { key: 'shares_balance', label: 'الأسهم' },
  { key: 'status', label: 'الحالة' },
  { key: 'actions', label: '' },
]
const OWING_HEADERS = [
  { key: 'name', label: 'المساهم' },
  { key: 'remaining', label: 'المتبقي عليه' },
  { key: 'shares', label: 'الأسهم' },
  { key: 'date', label: 'تاريخ الشراء' },
  { key: 'actions', label: '' },
]

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const can = (action) => authStore.can(`shareholding.${action}`)

const searchText = ref('')
const view = ref(route.query.view === 'owing' && can('subscriptions.view') ? 'owing' : 'all')

const members = usePagedList(service.members, () => ({ search: searchText.value }))
const owing = usePagedList(service.subscriptions, () => ({
  search: searchText.value,
  status: 'open',
}))
const list = computed(() => (view.value === 'all' ? members : owing))

watch(view, () => list.value.load(), { immediate: true })

const isFormOpen = ref(false)
const buyer = ref(null)
const payer = ref(null)

const buyNow = (member) => {
  isFormOpen.value = false
  buyer.value = member
}

const openMember = (id) => router.push({ name: 'ShareholdingMember', params: { id } })
</script>
