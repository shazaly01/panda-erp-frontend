<!-- src/modules/studies/views/studies/ReviewTab.vue -->
<!-- آخر خطوة: ما ينقص، وكيف تظهر للناس، ثم النشر والمشاركة -->
<template>
  <div class="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_400px]">
    <div class="space-y-5">
      <p v-if="!readiness" class="py-10 text-center text-sm text-text-muted">جارٍ الفحص...</p>
      <template v-else>
        <section
          class="rounded-xl border p-4"
          :class="
            readiness.can_publish
              ? 'border-success/40 bg-success/5'
              : 'border-warning/40 bg-warning/5'
          "
        >
          <div class="flex items-center gap-2">
            <CheckCircleIcon v-if="readiness.can_publish" class="h-6 w-6 text-success" />
            <ExclamationTriangleIcon v-else class="h-6 w-6 text-warning" />
            <h3 class="text-sm font-bold text-text-primary">{{ headline }}</h3>
          </div>
          <ul v-if="readiness.blockers.length" class="mt-3 list-disc space-y-1 pr-6 text-sm">
            <li v-for="text in readiness.blockers" :key="text" class="text-text-secondary">
              {{ text }}
            </li>
          </ul>
          <div v-if="canPublish" class="mt-4 flex flex-wrap gap-2">
            <AppButton
              v-for="action in actions"
              :key="action.status"
              size="sm"
              :variant="action.variant"
              :disabled="action.disabled"
              @click="changing = action"
            >
              {{ action.label }}
            </AppButton>
          </div>
          <p v-if="canPublish && study.status === 'draft'" class="mt-2 text-xs text-text-muted">
            «قريباً» تظهر باسمها وصورتها دون أرقام، لتعرف من يهتم بها.
          </p>
        </section>

        <section class="rounded-xl border border-surface-border bg-surface-section">
          <h3 class="px-4 py-3 text-sm font-bold text-text-primary">أين تظهر؟</h3>
          <p v-if="!readiness.regions.length" class="px-4 pb-4 text-sm text-text-muted">
            لم تُختر ولايات بعد.
          </p>
          <ul v-else class="divide-y divide-surface-border border-t border-surface-border">
            <li v-for="region in readiness.regions" :key="region.id" class="px-4 py-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-sm font-bold text-text-primary">{{ region.name }}</span>
                <AppBadge :variant="region.is_ready ? 'success' : 'neutral'">
                  {{ region.is_ready ? 'جاهزة' : region.is_open ? 'ناقصة' : 'مقفولة' }}
                </AppBadge>
              </div>
              <p
                v-for="problem in region.problems"
                :key="problem"
                class="mt-1 text-xs text-text-secondary"
              >
                {{ problem }}
              </p>
              <RouterLink
                v-if="region.missing_prices.length && canSeePrices"
                :to="{
                  name: 'StudyPrices',
                  query: region.is_open ? { region: region.id } : {},
                }"
                class="mt-1 inline-block text-xs font-bold text-primary hover:underline"
              >
                إلى شاشة الأسعار
              </RouterLink>
            </li>
          </ul>
        </section>

        <section v-if="size" class="rounded-xl border border-surface-border bg-surface-section p-4">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-sm font-bold text-text-primary">نص القروبات</h3>
              <p class="text-xs text-text-muted">{{ size.name }} - {{ detail.region.name }}</p>
            </div>
            <AppButton size="sm" @click="copy">
              <ClipboardDocumentIcon class="ml-1.5 h-4 w-4" /> انسخ للواتساب
            </AppButton>
          </div>
          <pre
            class="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg bg-surface-ground p-3 font-sans text-xs leading-6 text-text-secondary"
            >{{ size.share_text }}</pre
          >
        </section>

        <StudyProjects
          v-if="canSeeProjects"
          :key="study.id"
          :study="study"
          :sizes="detail?.sizes || []"
          :regions="readyRegions"
          :size-id="size?.id"
          :region-id="regionId"
        />
      </template>
    </div>

    <aside>
      <div class="mb-3 flex items-center justify-between gap-3">
        <h3 class="text-sm font-bold text-text-primary">كما يراها الناس</h3>
        <AppDropdown
          v-if="readyRegions.length > 1"
          id="preview-region"
          v-model="regionId"
          class="!w-44"
          :options="readyRegions"
          :filter="false"
          :show-clear="false"
        />
      </div>
      <StudyPreview v-if="detail" v-model:size-id="sizeId" :detail="detail" />
      <div
        v-else
        class="rounded-2xl border border-dashed border-surface-border p-8 text-center text-sm text-text-muted"
      >
        {{ previewText }}
      </div>
    </aside>

    <ConfirmDialog
      v-if="changing"
      :title="changing.label"
      :message="changing.message"
      :confirm-text="changing.label"
      :variant="changing.variant === 'secondary' ? 'primary' : changing.variant"
      :action="() => service.changeStatus(study.id, changing.status)"
      @close="changing = null"
      @done="finishChange"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import {
  CheckCircleIcon,
  ClipboardDocumentIcon,
  ExclamationTriangleIcon,
} from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import { useBrandingStore } from '@/stores/brandingStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import ConfirmDialog from '@/modules/studies/components/ConfirmDialog.vue'
import StudyPreview from './StudyPreview.vue'
import StudyProjects from './StudyProjects.vue'
import { errorMessage } from '@/composables/useFormErrors'
import service from '@/modules/studies/services/studies.service'

const props = defineProps({
  study: { type: Object, required: true },
})

const emit = defineEmits(['status-changed'])

const toast = useToast()
const authStore = useAuthStore()
const canPublish = computed(() => authStore.can('studies.studies.publish'))
const canSeePrices = computed(() => authStore.can('studies.prices.view'))
const canSeeProjects = computed(
  () => authStore.can('projects.projects.view') && !useBrandingStore().isModuleHidden('projects'),
)

const readiness = ref(null)
const detail = ref(null)
const previewProblem = ref('')
const regionId = ref(null)
const sizeId = ref(null)
const changing = ref(null)

const size = computed(
  () => detail.value?.sizes.find((item) => item.id === sizeId.value) || detail.value?.sizes[0],
)

// المقفولة تُعاين أيضاً إذا اكتملت أرقامها، والمفتوحة أولاً
const readyRegions = computed(() =>
  (readiness.value?.regions || [])
    .filter((region) => !region.problems.length)
    .sort((a, b) => Number(b.is_open) - Number(a.is_open)),
)

const headline = computed(() => {
  const isPublished = props.study.status === 'published'
  if (readiness.value.can_publish) return isPublished ? 'منشورة وتظهر للناس' : 'جاهزة للنشر'
  return isPublished ? 'منشورة، لكن راجع هذه النواقص' : 'باقي القليل قبل النشر'
})

const previewText = computed(
  () =>
    previewProblem.value ||
    (readiness.value && !readyRegions.value.length
      ? 'تظهر المعاينة بعد اكتمال البنود والأسعار والاحتمالات في ولاية واحدة.'
      : 'جارٍ التحميل...'),
)

const ACTIONS = [
  {
    status: 'published',
    label: 'انشر الدراسة',
    variant: 'success',
    message: 'تظهر الدراسة بأرقامها لكل من يفتح التطبيق في الولايات الجاهزة. تنشرها؟',
  },
  {
    status: 'coming_soon',
    label: 'اعرضها «قريباً»',
    variant: 'secondary',
    message: 'يظهر اسمها وملخصها وصورتها دون أرقام. تعرضها؟',
  },
  {
    status: 'draft',
    label: 'أرجعها مسودة',
    variant: 'secondary',
    message: 'تختفي الدراسة من التطبيق حتى تنشرها من جديد. ترجعها؟',
  },
]
const actions = computed(() =>
  ACTIONS.filter((action) => action.status !== props.study.status).map((action) => ({
    ...action,
    disabled: action.status === 'published' && !readiness.value.can_publish,
  })),
)

const load = async () => {
  try {
    readiness.value = (await service.readiness(props.study.id)).data.data
    if (!readyRegions.value.some((region) => region.id === regionId.value)) {
      regionId.value = readyRegions.value[0]?.id ?? null
    }
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر فحص الدراسة.'))
  }
}
onMounted(load)

watch(regionId, async (id) => {
  detail.value = null
  previewProblem.value = ''
  if (!id) return
  try {
    const { data } = await service.preview(props.study.id, id)
    if (id === regionId.value) detail.value = data.data
  } catch (error) {
    if (id === regionId.value) previewProblem.value = errorMessage(error, 'تعذر تحميل المعاينة.')
  }
})

const finishChange = (data) => {
  changing.value = null
  emit('status-changed', data.data)
  load()
}

const copy = async () => {
  try {
    await navigator.clipboard.writeText(size.value.share_text)
    toast.success('نُسخ النص. الصقه في القروب.')
  } catch {
    // المتصفح يمنع النسخ خارج https
    toast.error('المتصفح منع النسخ. حدد النص وانسخه يدوياً.')
  }
}
</script>
