<!-- src/modules/studies/views/AppSettingsPage.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-5xl space-y-6 pb-12">
      <h1 class="text-2xl font-bold text-text-primary">الإشعارات والإعدادات</h1>
      <AppSegmented v-if="tabs.length > 1" v-model="tab" :options="tabs" class="max-w-md" />
      <NotificationsTab v-if="tab === 'notifications'" />
      <SettingsTab v-else />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import NotificationsTab from './settings/NotificationsTab.vue'
import SettingsTab from './settings/SettingsTab.vue'

const authStore = useAuthStore()
const tabs = [
  { value: 'notifications', label: 'الإشعارات', permission: 'studies.app.notify' },
  { value: 'settings', label: 'إعدادات التطبيق', permission: 'studies.app.settings' },
].filter((item) => authStore.can(item.permission))

const tab = ref(tabs[0]?.value)
</script>
