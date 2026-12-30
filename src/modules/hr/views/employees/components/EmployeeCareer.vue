<!-- src/modules/hr/views/employees/components/EmployeeCareer.vue -->
<!-- المسيرة الوظيفية: كل نقل وترقية وإنهاء خدمة للموظف، من الأحدث -->
<template>
  <div class="space-y-4">
    <h3
      class="text-xs sm:text-sm font-black text-text-primary pb-2 border-b border-surface-border/80 flex items-center gap-1.5"
    >
      <span class="w-1.5 h-3.5 rounded-full bg-primary inline-block"></span>
      <span>المسيرة الوظيفية</span>
    </h3>

    <p v-if="loading" class="py-10 text-center text-xs text-text-muted">جاري تحميل القرارات...</p>
    <p v-else-if="loadError" class="py-10 text-center text-xs font-bold text-danger">
      {{ loadError }}
    </p>
    <p
      v-else-if="!actions.length"
      class="text-center py-12 text-text-muted text-xs font-medium bg-surface-card border border-dashed border-surface-border rounded-xl"
    >
      لا توجد قرارات نقل أو ترقية لهذا الموظف.
    </p>

    <div v-else class="space-y-2.5">
      <button
        v-for="action in actions"
        :key="action.id"
        type="button"
        class="w-full p-3.5 rounded-xl bg-surface-card border border-surface-border space-y-2 text-right"
        @click="opened = action"
      >
        <span class="flex flex-wrap justify-between items-center gap-2 text-sm">
          <span>
            <strong class="text-text-primary">{{ action.type_label }}</strong>
            <span class="text-xs text-text-muted mr-2">{{ action.effective_date }}</span>
          </span>
          <AppBadge :variant="statusVariant(action)">{{ statusLabel(action) }}</AppBadge>
        </span>
        <ChangesList :changes="action.changes" />
      </button>
    </div>

    <EmployeeActionDetails
      v-if="opened"
      :action="opened"
      @close="opened = null"
      @saved="$emit('changed')"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import ChangesList from '@/modules/hr/views/employee-actions/components/ChangesList.vue'
import EmployeeActionDetails from '@/modules/hr/views/employee-actions/components/EmployeeActionDetails.vue'
import {
  statusLabel,
  statusVariant,
} from '@/modules/hr/views/employee-actions/employeeActionConstants'
import { errorMessage } from '@/composables/useFormErrors'
import service from '@/modules/hr/services/employeeAction.service'

const props = defineProps({
  employeeId: { type: [Number, String], required: true },
})

// الملف يُحمّل من جديد بعد أي تغيير، ومعه هذه القائمة
defineEmits(['changed'])

const actions = ref([])
const loading = ref(true)
const loadError = ref('')
const opened = ref(null)

onMounted(async () => {
  try {
    const { data } = await service.history(props.employeeId)
    actions.value = data.data
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل المسيرة الوظيفية.')
  } finally {
    loading.value = false
  }
})
</script>
