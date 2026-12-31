<!-- src/modules/loyalty/views/MembersList.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 class="text-2xl font-bold text-text-primary">أعضاء الولاء</h1>
        <div v-if="authStore.can('loyalty.members.create')" class="flex flex-wrap gap-2">
          <AppButton
            v-if="authStore.can('core.partners.view')"
            variant="secondary"
            @click="isBulkOpen = true"
          >
            إضافة عملاء حاليين
          </AppButton>
          <AppButton @click="isFinderOpen = true">+ عضو جديد</AppButton>
        </div>
      </div>

      <AppCard>
        <div class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AppInput
            id="members-search"
            v-model="filters.search"
            placeholder="الاسم أو الهاتف أو رقم العضو"
            @update:model-value="search"
          />
          <AppDropdown
            id="members-segment"
            v-model="filters.segment_id"
            :options="segments"
            :filter="false"
            placeholder="كل الشرائح"
            @update:model-value="load(1)"
          />
          <AppDropdown
            v-if="levels.length > 0"
            id="members-level"
            v-model="filters.level_id"
            :options="levels"
            :filter="false"
            placeholder="كل المستويات"
            @update:model-value="load(1)"
          />
          <AppDropdown
            id="members-status"
            v-model="filters.status"
            :options="STATUSES"
            :filter="false"
            placeholder="كل الحالات"
            @update:model-value="load(1)"
          />
        </div>

        <AppTable :headers="HEADERS" :items="items" :is-loading="loading" @row-click="open">
          <template #cell-name="{ item }">
            <span class="block font-bold text-text-primary">{{ item.name }}</span>
            <span class="text-xs text-text-secondary" dir="ltr">{{ item.phone }}</span>
          </template>
          <template #cell-member_number="{ item }">
            <span class="text-text-secondary" dir="ltr">{{ item.member_number }}</span>
          </template>
          <template #cell-segment="{ item }">
            <ColorName :name="item.segment?.name" :color="item.segment?.color" />
          </template>
          <template #cell-level="{ item }">
            <ColorName :name="item.level?.name" :color="item.level?.color" />
          </template>
          <template #cell-points_balance="{ item }">
            <span class="text-base font-bold text-points">
              {{ numberText(item.points_balance) }}
            </span>
          </template>
          <template #cell-status="{ item }">
            <AppBadge v-if="!item.is_active">موقوف</AppBadge>
            <AppBadge v-else :variant="item.is_potential ? 'info' : 'success'">
              {{ item.customer_status }}
            </AppBadge>
          </template>
        </AppTable>
        <AppPagination :meta="meta" @page-change="load" />
      </AppCard>
    </div>

    <AppDialog
      v-if="isFinderOpen"
      :model-value="true"
      title="عضو جديد"
      size="md"
      @update:model-value="isFinderOpen = false"
    >
      <MemberFinder found-label="فتح صفحته" @selected="open" @enrolled="open" />
    </AppDialog>
    <BulkEnrollDialog
      v-if="isBulkOpen"
      :segments="activeSegments"
      @close="isBulkOpen = false"
      @saved="load(1)"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppTable from '@/components/ui/AppTable.vue'
import ColorName from '@/modules/loyalty/components/ColorName.vue'
import MemberFinder from '@/modules/loyalty/components/MemberFinder.vue'
import BulkEnrollDialog from './members/BulkEnrollDialog.vue'
import { usePagedList } from '@/composables/usePagedList'
import { useLoyaltyLists } from '@/modules/loyalty/composables/useLoyaltyLists'
import { numberText } from '@/modules/loyalty/format'
import service from '@/modules/loyalty/services/loyalty.service'

const HEADERS = [
  { key: 'name', label: 'العضو' },
  { key: 'member_number', label: 'رقمه' },
  { key: 'segment', label: 'الشريحة' },
  { key: 'level', label: 'المستوى' },
  { key: 'points_balance', label: 'النقاط' },
  { key: 'status', label: 'الحالة' },
]
const STATUSES = [
  { id: 'actual', name: 'عميل فعلي (اشترى)', params: { is_active: 1, is_potential: 0 } },
  { id: 'potential', name: 'عميل محتمل (لم يشترِ)', params: { is_active: 1, is_potential: 1 } },
  { id: 'stopped', name: 'موقوف', params: { is_active: 0 } },
]

const router = useRouter()
const authStore = useAuthStore()
const filters = reactive({ search: '', segment_id: null, level_id: null, status: null })
const isFinderOpen = ref(false)
const isBulkOpen = ref(false)
const { segments, levels, loadSegments, loadLevels } = useLoyaltyLists()
const activeSegments = computed(() => segments.value.filter((item) => item.is_active))

const { items, meta, loading, load, search } = usePagedList(service.members, () => ({
  search: filters.search.trim(),
  segment_id: filters.segment_id,
  level_id: filters.level_id,
  ...STATUSES.find((item) => item.id === filters.status)?.params,
}))

onMounted(() => {
  load()
  loadSegments()
  loadLevels()
})

const open = (member) => router.push({ name: 'LoyaltyMember', params: { id: member.id } })
</script>
