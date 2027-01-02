<!-- src/modules/studies/views/StudyPage.vue -->
<!-- كتابة الدراسة في خطوات قصيرة، وكل خطوة تقول ما ينقصها -->
<template>
  <div ref="pageTop" dir="rtl">
    <div class="mx-auto max-w-7xl space-y-5 pb-12">
      <RouterLink
        :to="{ name: 'StudiesList' }"
        class="text-sm font-bold text-primary hover:underline"
      >
        → كل الدراسات
      </RouterLink>

      <p v-if="loading" class="py-20 text-center text-sm text-text-muted">جارٍ التحميل...</p>
      <div v-else-if="!study" class="py-20 text-center">
        <p class="text-sm font-bold text-text-secondary">{{ loadProblem }}</p>
        <AppButton class="mt-4" variant="secondary" @click="load">حاول مرة أخرى</AppButton>
      </div>

      <template v-else>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-3">
            <h1 class="text-2xl font-bold text-text-primary">{{ form.name || study.name }}</h1>
            <AppBadge :variant="STATUS_VARIANTS[study.status]" size="md">
              {{ study.status_label }}
            </AppBadge>
          </div>
          <button
            v-if="canDelete && study.status !== 'published'"
            type="button"
            class="text-sm font-bold text-danger hover:underline"
            @click="isDeleting = true"
          >
            حذف الدراسة
          </button>
        </div>

        <nav v-if="canUpdate" class="flex gap-2 overflow-x-auto pb-1" aria-label="خطوات الدراسة">
          <button
            v-for="(item, index) in TABS"
            :key="item.value"
            type="button"
            class="flex min-h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 text-sm font-bold transition-colors"
            :class="
              tab === item.value
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-surface-border bg-surface-section text-text-secondary hover:border-primary/70'
            "
            :aria-current="tab === item.value ? 'step' : undefined"
            @click="go(item.value)"
          >
            <CheckCircleIcon v-if="isDone(item.value)" class="h-5 w-5 text-success" />
            <span
              v-else
              class="flex h-5 w-5 items-center justify-center rounded-full border border-current text-[11px]"
            >
              {{ index + 1 }}
            </span>
            {{ item.label }}
          </button>
        </nav>

        <p
          v-if="canUpdate && study.status === 'published' && tab !== 'review'"
          class="rounded-xl border border-info/40 bg-info/5 px-4 py-3 text-sm text-text-primary"
        >
          الدراسة منشورة، وما تحفظه هنا يظهر للناس مباشرة.
        </p>

        <AppCard data-tab>
          <BasicsTab
            v-if="tab === 'basics'"
            v-model:form="form"
            :study="study"
            :regions="regions"
            @photo="study.image_url = $event"
          />
          <StepsTab v-else-if="tab === 'steps'" v-model:form="form" />
          <ItemsTab
            v-else-if="tab === 'items'"
            v-model:form="form"
            :items="items"
            :can-create-item="authStore.can('studies.prices.manage')"
            @item-added="loadItems"
            @go="go"
          />
          <ScenariosTab v-else-if="tab === 'scenarios'" v-model:form="form" />
          <RisksTab v-else-if="tab === 'risks'" v-model:form="form" />
          <ReviewTab v-else :study="study" @status-changed="updateStatus" />

          <p
            v-if="tab !== 'review' && missing[tab].length"
            class="mt-6 border-t border-surface-border pt-4 text-xs text-text-muted"
          >
            ينقص هنا قبل النشر: {{ missing[tab].join('، ') }}.
          </p>
        </AppCard>

        <div
          v-if="canUpdate && (tab !== 'review' || isDirty)"
          class="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-border bg-surface-section px-4 py-3 shadow-2xl"
        >
          <div class="min-w-0 flex-1">
            <p
              class="text-sm font-bold"
              :class="isDirty ? 'text-warning' : 'text-text-muted'"
              aria-live="polite"
            >
              {{ isDirty ? 'عندك تغييرات لم تُحفظ' : 'كل شيء محفوظ' }}
            </p>
            <AppFieldError :message="saveProblem" />
          </div>
          <div class="flex gap-2">
            <AppButton
              variant="secondary"
              :disabled="saving || !isDirty"
              title="Ctrl + S"
              @click="save"
            >
              {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
            </AppButton>
            <AppButton v-if="nextTab" :disabled="saving" @click="next">
              {{ isDirty ? 'حفظ ثم' : 'التالي:' }} {{ nextTab.label }}
            </AppButton>
          </div>
        </div>
      </template>
    </div>

    <ConfirmDialog
      v-if="isDeleting"
      title="حذف الدراسة"
      :message="`حذف «${study.name}» بكل ما كُتب فيها؟`"
      :action="() => service.remove(study.id)"
      @close="isDeleting = false"
      @done="leaveDeleted"
    />
    <LeaveConfirm :guard="guard" message="عندك تغييرات في الدراسة لم تُحفظ. تخرج وتتركها؟" />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { CheckCircleIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import ConfirmDialog from '@/modules/studies/components/ConfirmDialog.vue'
import LeaveConfirm from '@/modules/studies/components/LeaveConfirm.vue'
import BasicsTab from './studies/BasicsTab.vue'
import ItemsTab from './studies/ItemsTab.vue'
import ReviewTab from './studies/ReviewTab.vue'
import RisksTab from './studies/RisksTab.vue'
import ScenariosTab from './studies/ScenariosTab.vue'
import StepsTab from './studies/StepsTab.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { useLeaveGuard } from '@/modules/studies/composables/useLeaveGuard'
import { useStudyLists } from '@/modules/studies/composables/useStudyLists'
import { STATUS_VARIANTS } from '@/modules/studies/format'
import {
  fromStudy,
  missingByTab,
  showServerErrors,
  toPayload,
  validate,
} from '@/modules/studies/studyForm'
import service from '@/modules/studies/services/studies.service'

const TABS = [
  { value: 'basics', label: 'الأساسيات' },
  { value: 'steps', label: 'الخطة' },
  { value: 'items', label: 'الأحجام والبنود' },
  { value: 'scenarios', label: 'الاحتمالات' },
  { value: 'risks', label: 'المخاطر' },
  { value: 'review', label: 'المراجعة والنشر' },
]

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const canUpdate = computed(() => authStore.can('studies.studies.update'))
const canDelete = computed(() => authStore.can('studies.studies.delete'))

const { items, regions, loadItems, loadRegions } = useStudyLists()

const pageTop = ref(null)
const study = ref(null)
const form = ref(null)
const savedState = ref('')
const tab = ref('basics')
const loading = ref(true)
const loadProblem = ref('')
const saving = ref(false)
const saveProblem = ref('')
const isDeleting = ref(false)

const stateOf = (value) => JSON.stringify(toPayload(value))
const isDirty = computed(() => Boolean(form.value) && stateOf(form.value) !== savedState.value)
const guard = useLeaveGuard(() => isDirty.value)

const missing = computed(() => missingByTab(form.value, Boolean(study.value.image_url)))
const isDone = (value) =>
  value === 'review' ? study.value.status === 'published' : !missing.value[value].length
const nextTab = computed(() => TABS[TABS.findIndex((item) => item.value === tab.value) + 1])

const load = async () => {
  loading.value = true
  try {
    study.value = (await service.get(route.params.id)).data.data
    form.value = fromStudy(study.value)
    savedState.value = stateOf(form.value)
    tab.value = canUpdate.value && study.value.status !== 'published' ? 'basics' : 'review'
  } catch (error) {
    loadProblem.value =
      error.response?.status === 404
        ? 'الدراسة غير موجودة.'
        : errorMessage(error, 'تعذر تحميل الدراسة.')
  } finally {
    loading.value = false
  }
}

const open = (value) => {
  tab.value = value
  pageTop.value?.scrollIntoView({ block: 'start' })
}

// أول حقل فيه خطأ قد يكون بعيداً عن الزر الذي ضُغط
const showProblemIn = async (value) => {
  tab.value = value
  await nextTick()
  pageTop.value?.querySelector('[data-tab] [role="alert"]')?.scrollIntoView({ block: 'center' })
}

/** @returns {Promise<boolean>} هل ما في الشاشة محفوظ الآن */
const save = async () => {
  if (saving.value) return false
  if (!isDirty.value) return true
  saveProblem.value = ''

  const invalidTab = validate(form.value)
  if (invalidTab) {
    saveProblem.value = 'راجع الحقول المعلّمة بالأحمر.'
    showProblemIn(invalidTab)
    return false
  }

  const sent = toPayload(form.value)
  const sentSizes = [...form.value.sizes]
  saving.value = true
  try {
    const { data } = await service.update(study.value.id, sent)
    study.value = data.data
    // أرقام الأحجام الجديدة، حتى لا يعدّها الحفظ التالي أحجاماً أخرى
    sentSizes.forEach((size, index) => (size.id = data.data.sizes[index].id))
    savedState.value = JSON.stringify({
      ...sent,
      sizes: sent.sizes.map((size, index) => ({ ...size, id: sentSizes[index].id })),
    })
    toast.success(data.message)
    return true
  } catch (error) {
    const errors = error.response?.data?.errors
    if (!errors) {
      saveProblem.value = errorMessage(error, 'تعذر الحفظ. تأكد من الاتصال ثم حاول مرة أخرى.')
      return false
    }
    const found = showServerErrors(form.value, errors)
    if (found.tab) showProblemIn(found.tab)
    saveProblem.value = found.others.join(' ') || 'راجع الحقول المعلّمة بالأحمر.'
    return false
  } finally {
    saving.value = false
  }
}

// المراجعة تعرض ما في الخادم، فيُحفظ أولاً
const go = async (value) => {
  if (value === tab.value) return
  if (value === 'review' && !(await save())) return
  open(value)
}
const next = async () => {
  const target = nextTab.value.value
  if (await save()) open(target)
}

const updateStatus = ({ status, status_label, published_at }) =>
  Object.assign(study.value, { status, status_label, published_at })

const leaveDeleted = () => {
  savedState.value = stateOf(form.value)
  router.push({ name: 'StudiesList' })
}

const saveByKey = (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.code !== 'KeyS' || !canUpdate.value) return
  event.preventDefault()
  if (form.value) save()
}

onMounted(() => {
  window.addEventListener('keydown', saveByKey)
  load()
  if (canUpdate.value) {
    loadItems()
    loadRegions()
  }
})
onBeforeUnmount(() => window.removeEventListener('keydown', saveByKey))
</script>
