<!-- src/modules/hr/views/appraisals/AppraisalResults.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-5 pb-12">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-2xl font-bold text-text-primary">نتائج التقييم</h1>
        <div class="flex gap-2">
          <AppButton v-if="items.length" variant="outline" size="sm" @click="print"
            >طباعة</AppButton
          >
          <AppButton v-if="canClose" size="sm" :disabled="closing" @click="isClosing = true">
            {{ closing ? 'جارٍ الإقفال...' : 'إقفال الشهر' }}
          </AppButton>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MonthStepper v-model="month" />
        <AppDropdown
          id="results-department"
          v-model="departmentId"
          label="القسم"
          :options="departments"
          placeholder="كل الأقسام"
        />
        <AppInput
          id="results-search"
          v-model="search"
          label="بحث"
          placeholder="اسم الموظف أو رقمه"
        />
      </div>

      <AppCard v-if="loadError">
        <div class="space-y-3 text-center">
          <p class="text-sm font-bold text-danger">{{ loadError }}</p>
          <AppButton variant="outline" size="sm" @click="load">إعادة المحاولة</AppButton>
        </div>
      </AppCard>

      <AppCard v-else-if="!loading && !isConfigured">
        <div class="space-y-4 py-4 text-center">
          <p class="text-sm text-text-secondary">
            التقييم لم يبدأ بعد. يبدأ بعد حفظ إعداد التقييم أول مرة.
          </p>
          <AppButton v-if="canManage" @click="router.push({ name: 'hr.appraisals.policy' })">
            فتح الإعداد
          </AppButton>
        </div>
      </AppCard>

      <template v-else>
        <div class="overflow-x-auto pb-1">
          <AppSegmented v-model="status" class="min-w-[26rem]" :options="statusOptions" />
        </div>

        <AppTable
          :headers="HEADERS"
          :items="rows"
          :is-loading="loading"
          @row-click="opened = $event.id"
        >
          <template #cell-name="{ item }">
            <span class="block font-bold text-text-primary">{{ item.employee.full_name }}</span>
            <span class="text-xs text-text-muted">{{ item.employee.department || '—' }}</span>
          </template>
          <template v-for="part in PARTS" :key="part.key" #[`cell-${part.key}`]="{ item }">
            <span v-if="item.parts[part.key].applies" class="text-text-secondary">
              {{ scoreText(item.parts[part.key]) }}
            </span>
            <span
              v-else-if="item.parts[part.key].weight"
              class="text-xs text-text-muted"
              :title="item.parts[part.key].reason"
            >
              لم يُحسب
            </span>
            <span v-else class="text-text-muted">—</span>
          </template>
          <template #cell-total="{ item }">
            <template v-if="item.total !== null">
              <strong class="text-base text-text-primary">{{ item.total }}</strong>
              <span class="mr-1.5 text-xs text-text-muted">{{ item.grade_label }}</span>
            </template>
            <span v-else class="text-text-muted">—</span>
          </template>
          <template #cell-status="{ item }">
            <AppBadge :variant="STATUSES[item.status].variant">
              {{ STATUSES[item.status].label }}
            </AppBadge>
            <span v-if="item.missing.length" class="mt-1 block text-xs text-text-muted">
              {{ waitingText(item) }}
            </span>
          </template>
        </AppTable>
      </template>
    </div>

    <AppraisalDetails
      v-if="opened"
      :employee-id="opened"
      :month="month"
      :can-reopen="canManage"
      @close="opened = null"
      @reopen="startReopen"
    />

    <ReasonDialog
      v-if="reopening"
      title="إعادة فتح التقييم"
      :message="`ستُفتح نتيجة ${reopening.full_name} لشهر ${monthLabel(month)} للتعديل، ثم تُقفل من جديد.`"
      :submit="(reason) => service.reopen(reopening.id, month, reason)"
      @close="reopening = null"
      @saved="load"
    />

    <AppConfirmDialog
      v-model="isClosing"
      :title="`إقفال ${monthLabel(month)}`"
      :message="closeMessage"
      @confirmed="closeMonth"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppTable from '@/components/ui/AppTable.vue'
import ReasonDialog from '@/components/ui/ReasonDialog.vue'
import AppraisalDetails from './components/AppraisalDetails.vue'
import MonthStepper from './components/MonthStepper.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { useAuthStore } from '@/stores/authStore'
import service from '@/modules/hr/services/appraisal.service'
import {
  PARTS,
  STATUSES,
  monthLabel,
  scoreText,
  waitingText,
  workingMonth,
} from './appraisalConstants'

const HEADERS = [
  { key: 'name', label: 'الموظف' },
  ...PARTS,
  { key: 'total', label: 'الدرجة من 100' },
  { key: 'status', label: 'الحالة' },
]

const router = useRouter()
const toast = useToast()
const canManage = computed(() => useAuthStore().can('hr.appraisals.manage'))

const month = ref(workingMonth())
const departmentId = ref(null)
const search = ref('')
const status = ref('all')
const items = ref([])
const departments = ref([])
const isConfigured = ref(true)
const isMonthOver = ref(false)
const loading = ref(true)
const loadError = ref('')
const opened = ref(null)
const reopening = ref(null)
let lastRequest = 0

const load = async () => {
  const request = ++lastRequest
  loading.value = true
  loadError.value = ''
  try {
    const { data } = await service.results({
      month: month.value,
      department_id: departmentId.value || undefined,
    })
    if (request !== lastRequest) return
    items.value = data.data.items
    departments.value = data.data.departments
    isConfigured.value = data.data.is_configured
    isMonthOver.value = data.data.can_close
  } catch (error) {
    if (request !== lastRequest) return
    items.value = []
    loadError.value = errorMessage(error, 'تعذر تحميل النتائج. حاول مرة أخرى.')
  } finally {
    if (request === lastRequest) loading.value = false
  }
}
watch([month, departmentId], load)
onMounted(load)

const countOf = (value) => items.value.filter((item) => item.status === value).length
const statusOptions = computed(() => [
  { value: 'all', label: `الكل (${items.value.length})` },
  ...['incomplete', 'complete', 'closed'].map((value) => ({
    value,
    label: `${STATUSES[value].label} (${countOf(value)})`,
  })),
])

const rows = computed(() => {
  const text = search.value.trim()
  return items.value
    .filter((item) => status.value === 'all' || item.status === status.value)
    .filter(
      ({ employee }) =>
        !text || employee.full_name.includes(text) || `${employee.employee_number}`.includes(text),
    )
    .map((item) => ({ ...item, id: item.employee.id }))
})

// --- إقفال الشهر ---
const isClosing = ref(false)
const closing = ref(false)

// الإقفال لكل الأقسام، فيظهر زره حين تُعرض كلها
const canClose = computed(
  () => canManage.value && isMonthOver.value && !departmentId.value && countOf('complete') > 0,
)
const closeMessage = computed(() => {
  const waiting = countOf('incomplete')
  return (
    `ستُثبَّت النتائج المكتملة (${countOf('complete')}) ولن تتغير بعدها.` +
    (waiting ? ` ومن ينتظر التقييم (${waiting}) يبقى مفتوحاً وتقفله لاحقاً.` : '')
  )
})
const closeMonth = async () => {
  closing.value = true
  try {
    const { data } = await service.closeMonth(month.value)
    toast.success(data.message)
    await load()
  } catch (error) {
    toast.error(errorMessage(error))
  } finally {
    closing.value = false
  }
}

const startReopen = (result) => {
  opened.value = null
  reopening.value = result.employee
}

const print = () => {
  const { href } = router.resolve({
    name: 'hr.appraisals.print',
    query: { month: month.value, department_id: departmentId.value || undefined },
  })
  window.open(href, '_blank')
}
</script>
