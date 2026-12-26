<!-- src/modules/clinic/views/patients/components/LinkRequestsPanel.vue -->
<!-- طلبات الربط التي لم تُحسم عند وصول المريض. لا يظهر شيء إذا لم توجد طلبات -->
<template>
  <div v-if="totals.pending + totals.rejected > 0" dir="rtl">
    <button
      type="button"
      class="h-11 px-4 rounded-xl text-sm font-bold bg-surface-section text-text-primary border border-surface-border inline-flex items-center gap-2 cursor-pointer"
      @click="openList"
    >
      <LinkIcon class="w-4 h-4" />
      <span>طلبات ربط الملفات</span>
      <AppBadge v-if="totals.pending > 0" variant="warning" size="sm" pill>
        {{ totals.pending }}
      </AppBadge>
    </button>

    <AppDialog v-model="isOpen" title="طلبات ربط الملفات القديمة" size="2xl">
      <div class="space-y-4" dir="rtl">
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="tab in tabs"
            :key="tab.status"
            type="button"
            class="h-12 rounded-xl text-sm font-extrabold border cursor-pointer"
            :class="
              status === tab.status
                ? 'bg-primary text-white border-primary'
                : 'bg-surface-section text-text-secondary border-surface-border'
            "
            @click="selectTab(tab.status)"
          >
            {{ tab.label }} ({{ totals[tab.status] }})
          </button>
        </div>

        <p v-if="status === 'pending'" class="text-sm text-text-secondary">
          الأفضل حسم الطلب والمريض أمامك، ويظهر على بطاقته عند وصوله.
        </p>

        <p v-if="errorText" class="p-3 rounded-xl text-sm font-bold bg-danger/10 text-danger">
          {{ errorText }}
        </p>
        <p v-else-if="loading" class="py-6 text-center text-sm font-bold text-text-muted">
          جاري التحميل...
        </p>
        <p
          v-else-if="requests.length === 0"
          class="py-6 text-center text-sm font-bold text-text-muted"
        >
          لا توجد طلبات هنا.
        </p>

        <ul v-else class="space-y-2">
          <li
            v-for="item in requests"
            :key="item.id"
            class="p-3 rounded-xl bg-surface-card border border-surface-border flex items-center justify-between gap-3"
          >
            <div class="min-w-0">
              <p class="text-sm font-extrabold text-text-primary truncate">
                {{ item.patient?.full_name }}
                <span class="text-xs font-mono text-text-muted" dir="ltr">
                  {{ item.patient?.file_number }}
                </span>
              </p>
              <p class="text-xs text-text-muted truncate">
                حساب {{ item.account?.full_name }}
                <span class="font-mono" dir="ltr">{{ item.account?.phone }}</span>
              </p>
            </div>
            <button
              type="button"
              class="h-11 px-4 rounded-xl text-sm font-bold text-primary bg-primary/10 border border-primary/40 shrink-0 cursor-pointer"
              @click="reviewRef.openRequest(item)"
            >
              راجع
            </button>
          </li>
        </ul>

        <AppPagination v-if="meta && meta.last_page > 1" :meta="meta" @page-change="loadList" />
      </div>
    </AppDialog>

    <LinkReviewDialog ref="reviewRef" @resolved="handleResolved" />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { LinkIcon } from '@heroicons/vue/24/outline'
import patientLinkService from '@/modules/clinic/services/patientLink.service'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import LinkReviewDialog from './LinkReviewDialog.vue'

const emit = defineEmits(['resolved'])

const tabs = [
  { status: 'pending', label: 'بانتظار القرار' },
  { status: 'rejected', label: 'مرفوضة' },
]

const reviewRef = ref(null)
const isOpen = ref(false)
const status = ref('pending')
const requests = ref([])
const meta = ref(null)
const totals = reactive({ pending: 0, rejected: 0 })
const loading = ref(false)
const errorText = ref('')

const loadTotals = async () => {
  try {
    await Promise.all(
      tabs.map(async (tab) => {
        const response = await patientLinkService.get({ status: tab.status, per_page: 1 })
        totals[tab.status] = response.data?.meta?.total ?? 0
      }),
    )
  } catch {
    // العدد معلومة جانبية في صفحة المرضى، ويُعاد تحميله مع فتح الصفحة
  }
}

const loadList = async (page = 1) => {
  loading.value = true
  errorText.value = ''
  try {
    const response = await patientLinkService.get({ status: status.value, page })
    requests.value = response.data?.data ?? []
    meta.value = response.data?.meta ?? null
  } catch (err) {
    errorText.value = err.response?.data?.message || 'تعذر تحميل الطلبات، تحقق من الإنترنت.'
  } finally {
    loading.value = false
  }
}

const selectTab = (value) => {
  status.value = value
  loadList()
}

const openList = () => {
  isOpen.value = true
  selectTab(totals.pending > 0 ? 'pending' : 'rejected')
}

const handleResolved = async () => {
  emit('resolved')
  await Promise.all([loadTotals(), loadList()])
}

onMounted(loadTotals)
</script>
