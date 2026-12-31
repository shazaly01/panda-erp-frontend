<!-- src/modules/loyalty/views/LoyaltySettings.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-5xl space-y-6 pb-12">
      <h1 class="text-2xl font-bold text-text-primary">إعدادات الولاء</h1>
      <AppSegmented v-if="tabs.length > 1" v-model="tab" :options="tabs" />
      <component :is="PANELS[tab]" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import PointsSettings from './settings/PointsSettings.vue'
import SegmentsPanel from './settings/SegmentsPanel.vue'
import LevelsPanel from './settings/LevelsPanel.vue'

const PANELS = { points: PointsSettings, segments: SegmentsPanel, levels: LevelsPanel }

const authStore = useAuthStore()

const tabs = computed(() =>
  [
    { value: 'points', label: 'النقاط والموافقة', permission: 'loyalty.settings.view' },
    { value: 'segments', label: 'الشرائح', permission: 'loyalty.segments.view' },
    { value: 'levels', label: 'المستويات', permission: 'loyalty.settings.view' },
  ].filter((item) => authStore.can(item.permission)),
)
const tab = ref(tabs.value[0]?.value)
</script>
