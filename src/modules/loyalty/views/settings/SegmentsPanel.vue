<!-- src/modules/loyalty/views/settings/SegmentsPanel.vue -->
<template>
  <AppCard>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p class="max-w-xl text-sm text-text-secondary">
        الشريحة نوع العميل، مثل: عائلات أو شركات. كل عضو في شريحة واحدة، والعرض قد يكون لشريحة دون
        غيرها.
      </p>
      <AppButton v-if="authStore.can('loyalty.segments.create')" @click="openForm(null)">
        + شريحة جديدة
      </AppButton>
    </div>

    <AppTable
      :headers="HEADERS"
      :items="segments"
      :is-loading="loading"
      :row-clickable="authStore.can('loyalty.segments.update')"
      @row-click="openForm"
    >
      <template #cell-name="{ item }">
        <ColorName :name="item.name" :color="item.color" />
        <span v-if="item.notes" class="mt-0.5 block whitespace-normal text-xs text-text-muted">
          {{ item.notes }}
        </span>
      </template>
      <template #cell-members_count="{ item }">
        <span class="font-bold text-text-primary">{{ numberText(item.members_count) }}</span>
      </template>
      <template #cell-is_active="{ item }">
        <AppBadge :variant="item.is_active ? 'success' : 'neutral'">
          {{ item.is_active ? 'مفعّلة' : 'موقوفة' }}
        </AppBadge>
      </template>
      <template #cell-actions="{ item }">
        <button
          v-if="authStore.can('loyalty.segments.delete')"
          type="button"
          class="text-xs font-bold text-danger hover:underline"
          @click.stop="askToDelete(item)"
        >
          حذف
        </button>
      </template>
    </AppTable>
  </AppCard>

  <SegmentFormDialog
    v-if="isFormOpen"
    :segment="selected"
    @close="isFormOpen = false"
    @saved="load"
  />
  <AppConfirmDialog
    v-model="isDeleting"
    title="حذف الشريحة"
    :message="`تُحذف الشريحة «${selected?.name}». الشريحة التي لها أعضاء أو عروض لا تُحذف، ويمكنك إيقافها من التعديل.`"
    @confirmed="remove"
  />
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppTable from '@/components/ui/AppTable.vue'
import ColorName from '@/modules/loyalty/components/ColorName.vue'
import SegmentFormDialog from './SegmentFormDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { numberText } from '@/modules/loyalty/format'
import service from '@/modules/loyalty/services/loyalty.service'

const HEADERS = [
  { key: 'name', label: 'الشريحة' },
  { key: 'members_count', label: 'الأعضاء' },
  { key: 'is_active', label: 'الحالة' },
  { key: 'actions', label: '' },
]

const authStore = useAuthStore()
const toast = useToast()
const segments = ref([])
const loading = ref(true)
const selected = ref(null)
const isFormOpen = ref(false)
const isDeleting = ref(false)

const load = async () => {
  loading.value = true
  try {
    const { data } = await service.segments()
    segments.value = data.data
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل الشرائح.'))
  } finally {
    loading.value = false
  }
}
onMounted(load)

const openForm = (segment) => {
  selected.value = segment
  isFormOpen.value = true
}
const askToDelete = (segment) => {
  selected.value = segment
  isDeleting.value = true
}
const remove = async () => {
  try {
    const { data } = await service.deleteSegment(selected.value.id)
    toast.success(data.message)
    load()
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
