<!-- src/modules/hr/views/employees/components/EmployeeAppraisals.vue -->
<!-- نتائج تقييم الموظف في الأشهر المقفلة -->
<template>
  <div class="space-y-4">
    <h3
      class="text-xs sm:text-sm font-black text-text-primary pb-2 border-b border-surface-border/80 flex items-center gap-1.5"
    >
      <span class="w-1.5 h-3.5 rounded-full bg-primary inline-block"></span>
      <span>تقييم الأداء</span>
    </h3>

    <p v-if="loading" class="py-10 text-center text-xs text-text-muted">جاري تحميل التقييمات...</p>
    <p v-else-if="loadError" class="py-10 text-center text-xs font-bold text-danger">
      {{ loadError }}
    </p>
    <p
      v-else-if="!months.length"
      class="text-center py-12 text-text-muted text-xs font-medium bg-surface-card border border-dashed border-surface-border rounded-xl"
    >
      لا توجد نتائج مقفلة لهذا الموظف.
    </p>

    <div v-else class="space-y-2.5">
      <button
        v-for="item in months"
        :key="item.month"
        type="button"
        class="w-full p-3.5 rounded-xl bg-surface-card border border-surface-border flex justify-between items-center gap-3 text-sm"
        @click="openedMonth = item.month"
      >
        <span class="font-bold text-text-primary">{{ monthLabel(item.month) }}</span>
        <span>
          <span class="text-xs text-text-muted ml-2">{{ item.grade_label }}</span>
          <strong class="text-primary">{{ item.total }}</strong>
          <span class="text-xs text-text-muted"> من 100</span>
        </span>
      </button>
    </div>

    <AppraisalDetails
      v-if="openedMonth"
      :employee-id="employeeId"
      :month="openedMonth"
      @close="openedMonth = null"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import AppraisalDetails from '@/modules/hr/views/appraisals/components/AppraisalDetails.vue'
import { monthLabel } from '@/modules/hr/views/appraisals/appraisalConstants'
import { errorMessage } from '@/composables/useFormErrors'
import service from '@/modules/hr/services/appraisal.service'

const props = defineProps({
  employeeId: { type: [Number, String], required: true },
})

const months = ref([])
const loading = ref(true)
const loadError = ref('')
const openedMonth = ref(null)

onMounted(async () => {
  try {
    const { data } = await service.employeeHistory(props.employeeId)
    months.value = data.data
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل التقييمات.')
  } finally {
    loading.value = false
  }
})
</script>
