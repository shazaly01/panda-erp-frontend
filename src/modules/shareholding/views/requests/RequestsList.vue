<!-- src/modules/shareholding/views/requests/RequestsList.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 class="text-2xl font-bold text-text-primary">طلبات المساهمين</h1>
        <AppButton v-if="authStore.can('shareholding.requests.create')" @click="isCreating = true">
          + طلب جديد
        </AppButton>
      </div>

      <AppCard>
        <AppSegmented v-model="status" :options="FILTERS" class="mb-4 md:w-1/2" />

        <AppTable
          :headers="HEADERS"
          :items="list.items.value"
          :is-loading="list.loading.value"
          @row-click="openId = $event.id"
        >
          <template #cell-member="{ item }">
            <span class="block font-bold text-text-primary">{{ item.member_name }}</span>
            <span class="text-xs text-text-muted">{{ item.number }}</span>
          </template>
          <template #cell-type="{ item }">
            <span class="text-text-secondary">
              {{ item.type_label }}
              <template v-if="item.type === 'transfer'">
                ({{ sharesText(item.shares_count) }} إلى {{ item.to_member_name }})
              </template>
            </span>
          </template>
          <template #cell-request_date="{ item }">
            <span class="text-text-secondary">{{ formatDate(item.request_date) }}</span>
          </template>
          <template #cell-status="{ item }">
            <span class="flex flex-wrap gap-1.5">
              <AppBadge :variant="REQUEST_STATUS_VARIANTS[item.status]">
                {{ item.status_label }}
              </AppBadge>
              <AppBadge v-if="item.is_overdue" variant="danger">تأخر القرار</AppBadge>
            </span>
          </template>
        </AppTable>

        <AppPagination :meta="list.meta.value" @page-change="list.load" />
      </AppCard>
    </div>
    <RequestFormDialog v-if="isCreating" @close="isCreating = false" @saved="list.reload" />
    <RequestDialog
      v-if="openId"
      :request-id="openId"
      @close="openId = null"
      @changed="list.reload"
    />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import RequestFormDialog from './components/RequestFormDialog.vue'
import RequestDialog from './components/RequestDialog.vue'
import { usePagedList } from '@/composables/usePagedList'
import { REQUEST_STATUS_VARIANTS, sharesText } from '@/modules/shareholding/shares'
import { formatDate } from '@/utils/formatters'
import service from '@/modules/shareholding/services/shareholding.service'

const FILTERS = [
  { value: 'pending', label: 'بانتظار القرار' },
  { value: '', label: 'الكل' },
]
const HEADERS = [
  { key: 'member', label: 'المساهم' },
  { key: 'type', label: 'الطلب' },
  { key: 'request_date', label: 'التاريخ' },
  { key: 'status', label: 'الحالة' },
]

const authStore = useAuthStore()
const status = ref(useRoute().query.view === 'all' ? '' : 'pending')
const isCreating = ref(false)
const openId = ref(null)

const list = usePagedList(service.requests, () => ({ status: status.value }))
watch(status, () => list.load(), { immediate: true })
</script>
