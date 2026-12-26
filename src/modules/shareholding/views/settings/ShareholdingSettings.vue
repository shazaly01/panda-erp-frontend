<!-- src/modules/shareholding/views/settings/ShareholdingSettings.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-5xl space-y-6 pb-12">
      <h1 class="text-2xl font-bold text-text-primary">إعدادات المساهمين</h1>
      <ShareTermsCard />
      <PolicyCard v-if="authStore.can('shareholding.policies.view')" />
      <AppCard v-if="authStore.can('shareholding.members.import')">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-bold text-text-primary">أسهم ما قبل النظام</h2>
            <p class="mt-1 text-sm text-text-muted">
              أدخل المساهمين الحاليين وأسهمهم مرة واحدة بالنسخ من Excel.
            </p>
          </div>
          <AppButton variant="outline" @click="isImporting = true">إدخال الأسهم</AppButton>
        </div>
      </AppCard>
    </div>
    <OpeningSharesDialog v-if="isImporting" @close="isImporting = false" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import ShareTermsCard from './components/ShareTermsCard.vue'
import PolicyCard from './components/PolicyCard.vue'
import OpeningSharesDialog from './components/OpeningSharesDialog.vue'

const authStore = useAuthStore()
const isImporting = ref(false)
</script>
