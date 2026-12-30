<!-- src/modules/hr/views/appraisals/components/AppraisalDetails.vue -->
<!-- من أين جاءت درجة الموظف: كل جزء، وكل خصم بتاريخه، وكل يوم قُيّم -->
<template>
  <AppDialog
    :model-value="true"
    :title="`تقييم ${monthLabel(month)}`"
    size="2xl"
    @update:model-value="$emit('close')"
  >
    <div dir="rtl">
      <p v-if="loadError" class="py-8 text-center text-sm font-bold text-danger">{{ loadError }}</p>
      <p v-else-if="!result" class="py-8 text-center text-text-muted">جارٍ التحميل...</p>

      <div v-else class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-lg font-bold text-text-primary">{{ result.employee.full_name }}</p>
            <p class="text-xs text-text-muted">
              {{
                [result.employee.department, result.employee.position].filter(Boolean).join(' · ')
              }}
            </p>
          </div>
          <div class="text-left">
            <p v-if="result.total !== null" class="text-2xl font-black text-primary">
              {{ result.total }} <span class="text-sm text-text-muted">من 100</span>
            </p>
            <AppBadge :variant="STATUSES[result.status].variant">
              {{ result.grade_label || STATUSES[result.status].label }}
            </AppBadge>
          </div>
        </div>

        <p v-if="result.missing.length" class="text-sm font-bold text-text-secondary">
          ننتظر: {{ waitingText(result) }}
        </p>

        <!-- المشرف -->
        <section v-if="parts.supervisor.weight" class="space-y-2">
          <PartHeading label="المشرف المباشر" :part="parts.supervisor" />
          <template v-if="parts.supervisor.applies">
            <p v-if="parts.supervisor.is_daily" class="text-sm text-text-secondary">
              متوسط {{ parts.supervisor.rated_days }} يوم مُقيَّم<template
                v-if="parts.supervisor.attended_days !== null"
              >
                من {{ parts.supervisor.attended_days }} يوم حضور</template
              >
            </p>
            <p v-else-if="parts.supervisor.grade" class="text-sm text-text-secondary">
              {{ parts.supervisor.grade_label }}
              <template v-if="parts.supervisor.note"> — {{ parts.supervisor.note }}</template>
              <span class="text-xs text-text-muted"> ({{ parts.supervisor.rated_by }})</span>
            </p>
            <ul v-if="parts.supervisor.ratings.length" class="divide-y divide-surface-border/60">
              <li
                v-for="rating in parts.supervisor.ratings"
                :key="rating.date"
                class="flex items-baseline justify-between gap-3 py-1.5 text-sm"
              >
                <span class="text-text-secondary">
                  {{ dayLabel(rating.date) }}
                  <span class="text-xs text-text-muted">
                    {{ [rating.note, rating.rated_by].filter(Boolean).join(' — ') }}
                  </span>
                </span>
                <strong class="shrink-0 text-text-primary">{{ rating.grade_label }}</strong>
              </li>
            </ul>
          </template>
        </section>

        <!-- النظام -->
        <section v-if="parts.system.weight" class="space-y-2">
          <PartHeading label="النظام" :part="parts.system" />
          <template v-if="parts.system.applies">
            <p v-if="!parts.system.lines.length" class="text-sm text-text-secondary">
              لا يوجد أي خصم.
            </p>
            <ul v-else class="divide-y divide-surface-border/60">
              <li
                v-for="(line, index) in parts.system.lines"
                :key="index"
                class="flex items-baseline justify-between gap-3 py-1.5 text-sm"
              >
                <span class="text-text-secondary">
                  {{ dayLabel(line.date) }}
                  <span class="text-text-primary">— {{ line.label }}</span>
                </span>
                <strong class="shrink-0 text-danger" dir="ltr">-{{ line.points }}</strong>
              </li>
            </ul>
          </template>
        </section>

        <!-- المدير -->
        <section v-if="parts.manager.weight" class="space-y-2">
          <PartHeading label="المدير" :part="parts.manager" />
          <ul v-if="parts.manager.points.length" class="divide-y divide-surface-border/60">
            <li
              v-for="point in parts.manager.points"
              :key="point.point"
              class="flex items-baseline justify-between gap-3 py-1.5 text-sm"
            >
              <span class="text-text-secondary">{{ point.point }}</span>
              <strong class="text-text-primary">{{ point.grade_label }}</strong>
            </li>
          </ul>
          <p v-if="parts.manager.rated_by" class="text-xs text-text-muted">
            {{ [parts.manager.note, parts.manager.rated_by].filter(Boolean).join(' — ') }}
          </p>
        </section>
      </div>
    </div>

    <template v-if="result" #footer>
      <AppButton
        v-if="canReopen && result.status === 'closed'"
        variant="outline"
        @click="$emit('reopen', result)"
      >
        إعادة فتح
      </AppButton>
      <AppButton v-if="result.total !== null" @click="print">طباعة</AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import PartHeading from './PartHeading.vue'
import { errorMessage } from '@/composables/useFormErrors'
import service from '@/modules/hr/services/appraisal.service'
import { STATUSES, dayLabel, monthLabel, waitingText } from '../appraisalConstants'

const props = defineProps({
  employeeId: { type: [Number, String], required: true },
  month: { type: String, required: true },
  canReopen: { type: Boolean, default: false },
})

defineEmits(['close', 'reopen'])

const router = useRouter()
const result = ref(null)
const loadError = ref('')
const parts = computed(() => result.value.parts)

const print = () => {
  const { href } = router.resolve({
    name: 'hr.appraisals.employee.print',
    params: { id: props.employeeId },
    query: { month: props.month },
  })
  window.open(href, '_blank')
}

onMounted(async () => {
  try {
    const { data } = await service.employeeResult(props.employeeId, props.month)
    result.value = data.data
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل التقييم. أغلق النافذة وحاول مرة أخرى.')
  }
})
</script>
