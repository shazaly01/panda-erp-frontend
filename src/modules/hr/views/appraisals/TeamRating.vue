<!-- src/modules/hr/views/appraisals/TeamRating.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-3xl space-y-5 pb-12">
      <h1 class="text-2xl font-bold text-text-primary">تقييم فريقي</h1>

      <p v-if="loading" class="py-12 text-center text-text-muted">جارٍ التحميل...</p>

      <AppCard v-else-if="loadError">
        <div class="space-y-3 text-center">
          <p class="text-sm font-bold text-danger">{{ loadError }}</p>
          <AppButton variant="outline" size="sm" @click="load">إعادة المحاولة</AppButton>
        </div>
      </AppCard>

      <AppCard v-else-if="!context.policy.is_configured">
        <div class="space-y-4 py-4 text-center">
          <p class="text-sm text-text-secondary">
            {{
              context.can_manage
                ? 'التقييم لم يبدأ بعد. راجع الإعداد واحفظه ليبدأ.'
                : 'التقييم لم يبدأ بعد. ستبدؤه الموارد البشرية.'
            }}
          </p>
          <AppButton
            v-if="context.can_manage"
            @click="$router.push({ name: 'hr.appraisals.policy' })"
          >
            فتح الإعداد
          </AppButton>
        </div>
      </AppCard>

      <AppCard v-else-if="!context.tabs.length">
        <p class="py-4 text-center text-sm text-text-secondary">
          لا يوجد موظفون تقيّمهم. إذا كنت مشرفاً على قسم، اطلب من الموارد البشرية ربط ملفك الوظيفي
          بحسابك وبالقسم.
        </p>
      </AppCard>

      <template v-else>
        <AppSegmented
          v-if="context.tabs.length > 1"
          :model-value="tab"
          :options="tabOptions"
          @update:model-value="setTab"
        />
        <component :is="VIEWS[tab]" ref="view" :context="context" />
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import DayRating from './components/DayRating.vue'
import MonthRating from './components/MonthRating.vue'
import { errorMessage } from '@/composables/useFormErrors'
import service from '@/modules/hr/services/appraisal.service'

const TABS = [
  { value: 'day', label: 'اليوم' },
  { value: 'month', label: 'الشهر' },
]
const VIEWS = { day: DayRating, month: MonthRating }

const context = ref(null)
const loading = ref(true)
const loadError = ref('')
const tab = ref(null)
const view = ref(null)

const tabOptions = computed(() => TABS.filter((item) => context.value.tabs.includes(item.value)))

const setTab = async (value) => {
  if (value !== tab.value && (await view.value.canLeave())) tab.value = value
}

const load = async () => {
  loading.value = true
  loadError.value = ''
  try {
    const { data } = await service.teamContext()
    context.value = data.data
    tab.value = data.data.tabs[0] || null
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل الصفحة. حاول مرة أخرى.')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
