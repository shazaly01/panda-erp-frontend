<!-- src/modules/projects/views/ProjectPage.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <RouterLink
        :to="{ name: 'ProjectsList' }"
        class="text-sm font-bold text-primary hover:underline"
      >
        → كل المشاريع
      </RouterLink>

      <p v-if="!project" class="py-16 text-center text-text-muted">
        {{ loadError || 'جارٍ التحميل...' }}
      </p>

      <template v-else>
        <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 class="flex flex-wrap items-center gap-3 text-2xl font-bold text-text-primary">
              {{ project.name }}
              <AppBadge size="md" :variant="project.status === 'active' ? 'success' : 'neutral'">
                {{ project.status_label }}
              </AppBadge>
            </h1>
            <p class="mt-1 text-sm text-text-muted">{{ project.funding_type_label }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <AppButton v-if="canSettle" @click="isSettling = true">حساب نصيب المشرفين</AppButton>
            <AppButton
              v-if="authStore.can('projects.projects.update')"
              variant="outline"
              @click="isEditing = true"
            >
              تعديل
            </AppButton>
            <AppButton
              v-if="authStore.can('projects.projects.delete') && project.settlements.length === 0"
              variant="outline"
              @click="isDeleting = true"
            >
              حذف
            </AppButton>
          </div>
        </div>

        <div class="md:w-1/3">
          <AppDropdown
            id="project-year"
            v-model="yearId"
            :options="years"
            :filter="false"
            :show-clear="false"
            placeholder="السنة المالية"
          />
        </div>

        <template v-if="result">
          <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <FigureCard label="الإيراد" :value="formatCurrency(result.revenues)" />
            <FigureCard label="المصروف" :value="formatCurrency(result.expenses)" />
            <FigureCard
              label="الربح"
              :value="profitText(result.profit)"
              :tone="result.profit < 0 ? 'danger' : 'success'"
            />
            <FigureCard
              label="نصيب المشرفين"
              :value="
                result.settlement
                  ? formatCurrency(result.settlement.supervisors_amount)
                  : result.pending_reason
                    ? 'لم يُحسب بعد'
                    : '—'
              "
            />
          </div>
          <p
            v-if="result.settlement && result.pending_reason"
            class="text-sm font-bold text-warning"
          >
            {{ result.pending_reason }}
          </p>
          <RouterLink
            v-if="authStore.can(incomeStatement.permission)"
            :to="incomeStatement.to"
            class="inline-block text-sm font-bold text-primary hover:underline"
          >
            تفاصيل الإيرادات والمصروفات ←
          </RouterLink>
          <p v-if="result.settlement?.supervisors_amount > 0" class="text-xs text-text-muted">
            المصروفات في التفاصيل تشمل نصيب المشرفين.
          </p>
        </template>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <AppCard>
            <h2 class="mb-3 text-base font-bold text-text-primary">
              المشرفون (لهم {{ project.supervisors_percent }}% من الربح)
            </h2>
            <p v-if="project.supervisors.length === 0" class="text-sm text-text-muted">
              لم يُضف مشرفون بعد.
            </p>
            <CalculationLines v-else :rows="supervisorRows" />
          </AppCard>

          <AppCard v-if="project.settlements.length > 0">
            <h2 class="mb-3 text-base font-bold text-text-primary">نصيب المشرفين حسب السنة</h2>
            <ul class="space-y-2">
              <li
                v-for="item in project.settlements"
                :key="item.id"
                class="rounded-lg border border-surface-border p-3"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    class="text-sm font-bold text-text-primary hover:text-primary"
                    @click="openSettlementId = openSettlementId === item.id ? null : item.id"
                  >
                    {{ item.fiscal_year_name }}: {{ formatCurrency(item.supervisors_amount) }}
                  </button>
                  <AppBadge v-if="item.status === 'cancelled'">{{ item.status_label }}</AppBadge>
                  <button
                    v-else-if="authStore.can('projects.settlements.cancel')"
                    type="button"
                    class="text-xs font-bold text-danger hover:underline"
                    @click="toCancel = item"
                  >
                    إلغاء
                  </button>
                </div>
                <CalculationLines
                  v-if="openSettlementId === item.id"
                  class="mt-3"
                  :rows="settlementRows(item)"
                />
              </li>
            </ul>
          </AppCard>
        </div>
      </template>
    </div>

    <template v-if="project">
      <ProjectFormDialog
        v-if="isEditing"
        :project="project"
        @close="isEditing = false"
        @saved="loadAll"
      />
      <SettlementDialog
        v-if="isSettling"
        :project-id="project.id"
        :project-name="project.name"
        :year-id="yearId"
        @close="isSettling = false"
        @saved="loadAll"
      />
      <ReasonDialog
        v-if="toCancel"
        title="إلغاء نصيب المشرفين"
        :message="`يُلغى نصيب ${toCancel.fiscal_year_name} بقيد عكسي، ثم يمكنك حسابه من جديد.`"
        :submit="cancelSettlement"
        @close="toCancel = null"
        @saved="loadAll"
      />
      <AppConfirmDialog
        v-model="isDeleting"
        title="حذف المشروع"
        message="يُحذف المشروع، وتبقى حركاته في الحسابات كما هي."
        @confirmed="remove"
      />
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import FigureCard from '@/components/ui/FigureCard.vue'
import CalculationLines from '@/components/ui/CalculationLines.vue'
import ReasonDialog from '@/components/ui/ReasonDialog.vue'
import ProjectFormDialog from './components/ProjectFormDialog.vue'
import SettlementDialog from './components/SettlementDialog.vue'
import { useFiscalYearChoice } from '@/modules/accounting/composables/useFiscalYearChoice'
import { errorMessage } from '@/composables/useFormErrors'
import { profitText } from '@/modules/projects/format'
import { settlementRows } from '@/modules/projects/settlement'
import { formatCurrency } from '@/utils/formatters'
import service from '@/modules/projects/services/project.service'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const projectId = Number(route.params.id)

const { years, yearId, loadYears } = useFiscalYearChoice()
const project = ref(null)
const result = ref(null)
const loadError = ref('')
const isEditing = ref(false)
const isSettling = ref(false)
const isDeleting = ref(false)
const toCancel = ref(null)
const openSettlementId = ref(null)

const loadProject = async () => {
  const { data } = await service.find(projectId)
  project.value = data.data
}
const loadResult = async () => {
  const id = yearId.value
  if (!id) return
  const { data } = await service.yearOverview(id)
  if (id === yearId.value) result.value = data.data.find((item) => item.id === projectId)
}
const loadAll = async () => {
  try {
    await Promise.all([loadProject(), loadResult()])
  } catch (error) {
    if (project.value) toast.error(errorMessage(error, 'تعذر تحديث المشروع.'))
    else loadError.value = errorMessage(error, 'تعذر تحميل المشروع.')
  }
}

onMounted(async () => {
  await loadYears(Number(route.query.year) || null)
  watch(yearId, loadAll)
  await loadAll()
})

const canSettle = computed(
  () =>
    result.value?.pending_reason &&
    !result.value.settlement &&
    authStore.can('projects.settlements.create'),
)
const supervisorRows = computed(() =>
  project.value.supervisors.map((item) => ({ label: item.name, value: `${item.share_percent}%` })),
)

const incomeStatement = computed(() => {
  const year = years.value.find((item) => item.id === yearId.value)
  const to = {
    name: 'income-statement.index',
    query: {
      cost_center_id: project.value.cost_center_id,
      from_date: year?.start_date,
      to_date: year?.end_date,
    },
  }
  return { to, permission: router.resolve(to).meta?.permission }
})

const cancelSettlement = (reason) => service.cancelSettlement(toCancel.value.id, reason)

const remove = async () => {
  try {
    const { data } = await service.delete(projectId)
    toast.success(data.message)
    router.push({ name: 'ProjectsList' })
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
