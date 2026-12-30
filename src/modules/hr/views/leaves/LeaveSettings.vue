<!-- src/modules/hr/views/leaves/LeaveSettings.vue -->
<template>
  <div class="space-y-4 max-w-5xl mx-auto pb-12 text-right font-sans" dir="rtl">
    <div class="flex items-center py-1.5 border-b border-surface-border/60">
      <h1 class="text-sm sm:text-base font-black text-text-primary flex items-center gap-2">
        <span class="inline-block w-1.5 h-3.5 bg-primary rounded-full"></span>
        <span>أرصدة الإجازات وأنواعها</span>
      </h1>
    </div>

    <AppSegmented v-model="tab" :options="TABS" />

    <LeaveTypesPanel v-if="tab === 'types'" />
    <LeaveBalancesPanel v-else @add-types="tab = 'types'" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import LeaveTypesPanel from './components/LeaveTypesPanel.vue'
import LeaveBalancesPanel from './components/LeaveBalancesPanel.vue'

const TABS = [
  { value: 'balances', label: 'أرصدة الموظفين' },
  { value: 'types', label: 'أنواع الإجازات' },
]

const tab = ref(useRoute().query.tab === 'types' ? 'types' : 'balances')
</script>
