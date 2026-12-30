<!-- src/modules/hr/views/employee-actions/components/ExitDues.vue -->
<!-- ما على الموظف وما له قبل خروجه -->
<template>
  <div class="rounded-xl border border-surface-border bg-surface-card p-3.5">
    <!-- السلف والرواتب null لمن لا يرى العقود، فلا نقول إنها غير موجودة -->
    <p v-if="!lines.length" class="text-sm font-bold text-success">
      {{ dues.loans === null ? 'لا عهدة عليه.' : 'لا عهدة عليه ولا سلف ولا رواتب متأخرة.' }}
    </p>
    <ul v-else class="space-y-2 text-sm">
      <li v-for="line in lines" :key="line.label" class="flex justify-between gap-3">
        <span class="text-text-secondary">{{ line.label }}</span>
        <strong :class="line.isBlocking ? 'text-danger' : 'text-text-primary'">
          {{ line.value }}
        </strong>
      </li>
    </ul>
    <p v-if="dues.custodies" class="mt-2.5 text-xs text-text-muted">
      يكتمل الخروج بعد استلام العهدة. يمكنك اعتماد القرار الآن واستلامها حتى آخر يوم عمل.
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatCurrency } from '@/utils/formatters'

const props = defineProps({
  dues: { type: Object, required: true },
})

const lines = computed(() => {
  const { custodies, loans, unpaid_salaries: unpaid, leaves } = props.dues
  return [
    custodies && { label: 'عهدة لم تُستلم', value: `${custodies} قطعة`, isBlocking: true },
    loans && { label: 'باقي السلف عليه', value: formatCurrency(loans) },
    unpaid && { label: 'رواتب متأخرة له', value: formatCurrency(unpaid) },
    ...leaves.map((leave) => ({
      label: `رصيد ${leave.name || 'إجازة'}`,
      value: `${leave.days} يوم`,
    })),
  ].filter(Boolean)
})
</script>
