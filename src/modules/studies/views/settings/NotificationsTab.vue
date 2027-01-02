<!-- src/modules/studies/views/settings/NotificationsTab.vue -->
<template>
  <div class="space-y-6">
    <p
      v-if="isConfigured === false"
      class="rounded-xl border border-warning/40 bg-warning/5 p-4 text-sm font-bold text-text-primary"
    >
      الإشعارات غير مربوطة بعد. ما ترسله الآن يبقى في الانتظار حتى يُربط حساب Firebase على الخادم.
    </p>

    <AppCard>
      <div class="grid grid-cols-1 gap-6 md:grid-cols-[1.4fr_1fr]">
        <form id="broadcast-form" class="space-y-4" @submit.prevent="isConfirming = true">
          <div>
            <AppInput
              id="broadcast-title"
              v-model="form.title"
              label="العنوان"
              placeholder="مثال: دراسة جديدة"
            />
            <AppFieldError
              :message="errors.title || (form.title.length > 100 ? 'العنوان حتى 100 حرف.' : '')"
            />
          </div>
          <div>
            <AppTextarea
              id="broadcast-body"
              v-model="form.body"
              label="النص"
              placeholder="جملة أو جملتان تكفي"
              rows="3"
            >
              <template #label-append>
                <span
                  class="text-xs"
                  :class="form.body.length > 300 ? 'font-bold text-danger' : 'text-text-muted'"
                >
                  {{ form.body.length }} / 300
                </span>
              </template>
            </AppTextarea>
            <AppFieldError :message="errors.body" />
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div v-if="studies.length">
              <AppDropdown
                id="broadcast-study"
                v-model="form.study_id"
                label="يفتح على دراسة (اختياري)"
                :options="studies"
                placeholder="يفتح التطبيق فقط"
              />
              <AppFieldError :message="errors.study_id" />
            </div>
            <div v-if="openRegions.length">
              <AppDropdown
                id="broadcast-region"
                v-model="form.region_id"
                label="يصل إلى"
                :options="openRegions"
                placeholder="كل الولايات"
              />
              <AppFieldError :message="errors.region_id" />
            </div>
          </div>
          <AppButton type="submit" :disabled="!canSend">إرسال</AppButton>
        </form>

        <div>
          <p class="mb-2 text-xs font-semibold text-text-muted">كما يظهر في الهاتف</p>
          <div class="rounded-2xl bg-surface-ground p-4">
            <div class="flex gap-3 rounded-xl border border-surface-border bg-surface-section p-3">
              <BellAlertIcon class="h-6 w-6 shrink-0 text-primary" />
              <div class="min-w-0">
                <p class="break-words text-sm font-bold text-text-primary">
                  {{ form.title || 'العنوان' }}
                </p>
                <p class="break-words text-xs text-text-secondary">{{ form.body || 'النص' }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppCard>

    <AppCard>
      <h2 class="mb-4 text-base font-bold text-text-primary">ما أُرسل</h2>
      <AppTable
        :headers="HEADERS"
        :items="items"
        :is-loading="loading && !items.length"
        :row-clickable="false"
      >
        <template #cell-title="{ item }">
          <span class="block font-bold text-text-primary">{{ item.title }}</span>
          <span class="block max-w-md whitespace-normal text-xs text-text-muted">
            {{ item.body }}
          </span>
        </template>
        <template #cell-target="{ item }">
          <span class="text-text-secondary">{{ item.region_name || 'كل الولايات' }}</span>
          <span v-if="item.study_name" class="block text-xs text-text-muted">
            {{ item.study_name }}
          </span>
        </template>
        <template #cell-status="{ item }">
          <AppBadge :variant="item.status === 'sent' ? 'success' : 'warning'">
            {{ item.status_label }}
          </AppBadge>
          <span v-if="item.status === 'sent'" class="block text-xs text-text-muted">
            وصل {{ formatNumber(item.sent_count) }}
            <template v-if="item.failed_count">
              · لم يصل {{ formatNumber(item.failed_count) }}
            </template>
          </span>
        </template>
        <template #cell-date="{ item }">
          <span class="text-text-secondary">{{ formatDate(item.created_at) }}</span>
        </template>
      </AppTable>
      <AppPagination :meta="meta" @page-change="load" />
    </AppCard>
    <ConfirmDialog
      v-if="isConfirming"
      title="إرسال الإشعار"
      :message="`يصل «${form.title}» إلى ${targetName}، ولا يمكن سحبه بعد الإرسال. ترسله؟`"
      confirm-text="أرسل"
      variant="primary"
      :action="send"
      @close="isConfirming = false"
      @done="finish"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { BellAlertIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import ConfirmDialog from '@/modules/studies/components/ConfirmDialog.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { usePagedList } from '@/composables/usePagedList'
import { useStudyLists } from '@/modules/studies/composables/useStudyLists'
import { formatDate } from '@/utils/formatters'
import { formatNumber } from '@/modules/studies/format'
import service from '@/modules/studies/services/studiesApp.service'
import studiesService from '@/modules/studies/services/studies.service'

const HEADERS = [
  { key: 'title', label: 'الإشعار' },
  { key: 'target', label: 'إلى' },
  { key: 'status', label: 'الحالة' },
  { key: 'date', label: 'التاريخ' },
]

const authStore = useAuthStore()
const isConfigured = ref(null)
const studies = ref([])
const isConfirming = ref(false)
const form = reactive({ title: '', body: '', study_id: null, region_id: null })
const { errors, clearErrors, showErrors } = useFormErrors([
  'title',
  'body',
  'study_id',
  'region_id',
])
const { openRegions, loadRegions } = useStudyLists()

const request = async (params) => {
  const response = await service.notifications(params)
  isConfigured.value = response.data.is_configured
  return response
}
const { items, meta, loading, load } = usePagedList(request)

const canSend = computed(
  () =>
    Boolean(form.title.trim() && form.body.trim()) &&
    form.title.length <= 100 &&
    form.body.length <= 300,
)
const targetName = computed(() => {
  const region = openRegions.value.find((item) => item.id === form.region_id)
  return region ? `كل من اختار ولاية ${region.name}` : 'كل مستخدمي التطبيق'
})

onMounted(async () => {
  load()
  if (authStore.can('studies.prices.view')) loadRegions()
  if (!authStore.can('studies.studies.view')) return
  try {
    studies.value = (await studiesService.list({ status: 'published', per_page: 100 })).data.data
  } catch {
    // اختيار الدراسة إضافة، والإشعار يُرسل دونها
  }
})

const send = async () => {
  clearErrors()
  try {
    return await service.send({ ...form })
  } catch (error) {
    showErrors(error)
    throw error
  }
}

const finish = () => {
  isConfirming.value = false
  Object.assign(form, { title: '', body: '', study_id: null, region_id: null })
  load()
}
</script>
