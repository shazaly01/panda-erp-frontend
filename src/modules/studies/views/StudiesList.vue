<!-- src/modules/studies/views/StudiesList.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 class="text-2xl font-bold text-text-primary">الدراسات</h1>
        <AppButton v-if="canCreate" @click="isCreating = true">+ دراسة جديدة</AppButton>
      </div>

      <AppCard>
        <div class="mb-4 grid grid-cols-1 gap-3 md:grid-cols-[1.5fr_1fr]">
          <AppSegmented v-model="status" :options="STATUSES" />
          <AppInput
            id="studies-search"
            v-model="searchText"
            placeholder="ابحث باسم الدراسة"
            @update:model-value="search"
          />
        </div>

        <p v-if="loading && !items.length" class="py-16 text-center text-sm text-text-muted">
          جارٍ التحميل...
        </p>
        <div v-else-if="!items.length" class="py-16 text-center">
          <LightBulbIcon class="mx-auto mb-3 h-12 w-12 text-text-muted" />
          <p class="text-sm font-bold text-text-secondary">
            {{ isFiltered ? 'لا توجد دراسة مطابقة.' : 'لا توجد دراسات بعد.' }}
          </p>
          <AppButton v-if="canCreate && !isFiltered" class="mt-4" @click="isCreating = true">
            اكتب أول دراسة
          </AppButton>
        </div>
        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <RouterLink
            v-for="study in items"
            :key="study.id"
            :to="{ name: 'StudyPage', params: { id: study.id } }"
            class="group flex flex-col overflow-hidden rounded-xl border border-surface-border bg-surface-section transition-colors hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div class="relative aspect-[16/9] bg-surface-ground">
              <img
                v-if="study.image_url"
                :src="photoUrl(study.image_url)"
                alt=""
                loading="lazy"
                class="absolute inset-0 h-full w-full object-cover"
              />
              <div v-else class="flex h-full items-center justify-center text-text-muted">
                <PhotoIcon class="h-10 w-10" />
              </div>
              <AppBadge
                :variant="STATUS_VARIANTS[study.status]"
                class="absolute right-3 top-3"
                size="md"
              >
                {{ study.status_label }}
              </AppBadge>
            </div>
            <div class="flex flex-1 flex-col gap-1 p-4">
              <h2 class="text-base font-bold text-text-primary group-hover:text-primary">
                {{ study.name }}
              </h2>
              <p class="line-clamp-2 flex-1 text-sm text-text-secondary">
                {{ study.summary || 'لم يُكتب الملخص بعد.' }}
              </p>
              <p v-if="study.cycle_days" class="text-xs text-text-muted">
                كل {{ study.cycle_name }}: {{ daysText(study.cycle_days) }}
              </p>
            </div>
          </RouterLink>
        </div>
        <AppPagination :meta="meta" @page-change="load" />
      </AppCard>
    </div>

    <NewStudyDialog v-if="isCreating" @close="isCreating = false" @saved="open($event.id)" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { LightBulbIcon, PhotoIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import NewStudyDialog from './studies/NewStudyDialog.vue'
import { usePagedList } from '@/composables/usePagedList'
import { STATUS_VARIANTS, daysText, photoUrl } from '@/modules/studies/format'
import service from '@/modules/studies/services/studies.service'

const STATUSES = [
  { value: '', label: 'الكل' },
  { value: 'published', label: 'منشورة' },
  { value: 'coming_soon', label: 'قريباً' },
  { value: 'draft', label: 'مسودات' },
]

const router = useRouter()
const authStore = useAuthStore()
const canCreate = computed(() => authStore.can('studies.studies.create'))

const status = ref('')
const searchText = ref('')
const isCreating = ref(false)
const isFiltered = computed(() => Boolean(status.value || searchText.value.trim()))

const { items, meta, loading, load, search } = usePagedList(service.list, () => ({
  status: status.value,
  search: searchText.value.trim(),
}))
watch(status, () => load())
onMounted(() => load())

const open = (id) => router.push({ name: 'StudyPage', params: { id } })
</script>
