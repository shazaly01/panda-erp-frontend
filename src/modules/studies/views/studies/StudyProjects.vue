<!-- src/modules/studies/views/studies/StudyProjects.vue -->
<!-- المشاريع التي بدأت من الدراسة -->
<template>
  <section class="rounded-xl border border-surface-border bg-surface-section">
    <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <h3 class="text-sm font-bold text-text-primary">التنفيذ الفعلي</h3>
      <AppButton
        v-if="canStart"
        size="sm"
        variant="secondary"
        :disabled="!regions.length || !sizes.length"
        @click="isStarting = true"
      >
        ابدأ مشروعاً منها
      </AppButton>
    </div>
    <p v-if="!projects.length" class="px-4 pb-4 text-sm text-text-muted">
      لم يبدأ منها مشروع في موديول المشاريع بعد.
    </p>
    <ul v-else class="divide-y divide-surface-border border-t border-surface-border">
      <li v-for="project in projects" :key="project.project_id">
        <RouterLink
          :to="{ name: 'ProjectPage', params: { id: project.project_id } }"
          class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-surface-ground"
        >
          <span>
            <span class="block text-sm font-bold text-text-primary">
              {{ project.project_name }}
            </span>
            <span class="text-xs text-text-muted">
              {{ project.size_name }} · {{ project.region_name }} · أرقام
              {{ formatDate(project.prices_as_of) }}
            </span>
          </span>
          <span class="text-xs text-text-secondary">
            رأس المال {{ formatCurrency(project.planned.capital) }}
          </span>
        </RouterLink>
      </li>
    </ul>

    <StartProjectDialog
      v-if="isStarting"
      :study="study"
      :sizes="sizes"
      :regions="regions"
      :size-id="sizeId"
      :region-id="regionId"
      @close="isStarting = false"
      @saved="finish"
    />
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import StartProjectDialog from './StartProjectDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { formatCurrency, formatDate } from '@/utils/formatters'
import service from '@/modules/studies/services/studies.service'

const NEEDED = ['studies.studies.start', 'projects.projects.create', 'budget.create']

const props = defineProps({
  study: { type: Object, required: true },
  sizes: { type: Array, required: true },
  regions: { type: Array, required: true },
  sizeId: { type: Number, default: null },
  regionId: { type: Number, default: null },
})

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const canStart = computed(() => NEEDED.every((permission) => authStore.can(permission)))

const projects = ref([])
const isStarting = ref(false)

onMounted(async () => {
  try {
    projects.value = (await service.projects(props.study.id)).data.data
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل مشاريع الدراسة.'))
  }
})

const finish = (project) => router.push({ name: 'ProjectPage', params: { id: project.project_id } })
</script>
