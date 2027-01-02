<!-- src/modules/studies/views/RequestsPage.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <h1 class="text-2xl font-bold text-text-primary">الطلبات والعمولات</h1>
      <AppSegmented v-model="tab" :options="TABS" class="max-w-md" />
      <RequestsList v-if="tab === 'requests'" @terms="tab = 'terms'" />
      <SupplierTerms v-else />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import RequestsList from './requests/RequestsList.vue'
import SupplierTerms from './requests/SupplierTerms.vue'

const TABS = [
  { value: 'requests', label: 'طلبات «عايز أبدأ»' },
  { value: 'terms', label: 'اتفاقات الموردين' },
]

const tab = ref('requests')
</script>
