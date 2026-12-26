<!-- src/modules/projects/components/ProjectField.vue -->
<!-- حقل «المشروع» الاختياري في رؤوس المستندات. لا يظهر إلا إذا كانت المشاريع مفعّلة -->
<template>
  <div v-if="isVisible" class="w-full">
    <label v-if="label" :for="id" class="mb-1 block pr-1 text-[11px] font-bold text-text-secondary">
      {{ label }}
    </label>
    <div
      class="flex h-9 w-full items-center overflow-hidden rounded-lg border border-surface-border bg-surface-card px-2 shadow-2xs transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 hover:border-primary/60"
    >
      <AppDropdown
        :id="id"
        v-model="costCenterId"
        variant="sales"
        :options="projects"
        option-value="cost_center_id"
        :disabled="disabled"
        :placeholder="placeholder"
      />
    </div>
    <p v-if="error" class="mt-0.5 pr-1 text-[10px] font-bold text-danger">{{ error }}</p>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { useBrandingStore } from '@/stores/brandingStore'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import service from '@/modules/projects/services/project.service'

defineProps({
  id: { type: String, required: true },
  label: { type: String, default: '' },
  placeholder: { type: String, default: 'بدون مشروع' },
  disabled: { type: Boolean, default: false },
  error: { type: String, default: null },
})

// المشروع هو مركز تكلفة، فالمستند يُحمّل عليه مباشرة
const costCenterId = defineModel({ type: Number, default: null })

const authStore = useAuthStore()
const branding = useBrandingStore()
const allProjects = ref([])

const isVisible = computed(
  () => !branding.isModuleHidden('projects') && authStore.can('projects.projects.view'),
)

// المشاريع المنتهية تظهر فقط إذا كان المستند محمّلاً عليها من قبل
const projects = computed(() =>
  allProjects.value.filter(
    (item) => item.status !== 'closed' || item.cost_center_id === costCenterId.value,
  ),
)

onMounted(async () => {
  if (!isVisible.value) return
  try {
    let page = 1
    let lastPage = 1
    const rows = []
    do {
      const { data } = await service.get({ per_page: 100, page })
      rows.push(...data.data)
      lastPage = data.meta.last_page
      page += 1
    } while (page <= lastPage)
    allProjects.value = rows
  } catch (error) {
    // الحقل اختياري، فتعذر تحميله لا يوقف إدخال المستند
    console.error('تعذر تحميل المشاريع:', error)
  }
})
</script>
