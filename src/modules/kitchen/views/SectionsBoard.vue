<!-- src/modules/kitchen/views/SectionsBoard.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-7xl space-y-6 pb-12">
      <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 class="text-2xl font-bold text-text-primary">أقسام الإنتاج</h1>
        <AppButton v-if="authStore.can('kitchen.sections.create')" @click="openForm(null)">
          + قسم جديد
        </AppButton>
      </div>

      <p v-if="loading" class="py-16 text-center text-text-muted">جارٍ التحميل...</p>

      <div
        v-else-if="sections.length === 0"
        class="rounded-xl border border-surface-border bg-surface-section px-6 py-16 text-center"
      >
        <p class="font-bold text-text-primary">لا توجد أقسام بعد</p>
        <p class="mt-1 text-sm text-text-muted">
          أضف قسماً مثل الشاورما أو البيتزا، ثم اصرف له المواد من إذن الصرف.
        </p>
      </div>

      <template v-else>
        <section v-for="center in centers" :key="center.id" class="space-y-3">
          <h2 v-if="centers.length > 1" class="text-base font-bold text-text-secondary">
            {{ center.name }}
          </h2>
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <SectionCard
              v-for="section in center.sections"
              :key="section.id"
              :section="section"
              @handover="open('handover', section)"
              @count="open('count', section)"
              @movement="open('movement', section)"
              @edit="openForm(section)"
              @remove="open('remove', section)"
              @show-shift="shiftId = $event"
            />
          </div>
        </section>
      </template>
    </div>

    <SectionFormDialog
      v-if="isFormOpen"
      :section-id="selected?.id || null"
      @close="isFormOpen = false"
      @saved="load"
    />
    <HandoverDialog
      v-if="dialog === 'handover' || dialog === 'count'"
      :section="selected"
      :count-only="dialog === 'count'"
      @close="dialog = ''"
      @saved="afterHandover"
    />
    <MovementDialog
      v-if="dialog === 'movement'"
      :section="selected"
      @close="dialog = ''"
      @saved="load"
    />
    <ShiftDialog v-if="shiftId" :shift-id="shiftId" @close="shiftId = null" @saved="load" />
    <AppConfirmDialog
      :model-value="dialog === 'remove'"
      title="حذف القسم"
      :message="`يُحذف قسم «${selected?.name}». القسم الذي له حركات لا يُحذف، ويمكنك إيقافه من التعديل.`"
      @update:model-value="dialog = ''"
      @confirmed="remove"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import SectionCard from './components/SectionCard.vue'
import SectionFormDialog from './components/SectionFormDialog.vue'
import HandoverDialog from './components/HandoverDialog.vue'
import MovementDialog from './components/MovementDialog.vue'
import ShiftDialog from './components/ShiftDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import service from '@/modules/kitchen/services/kitchen.service'

const authStore = useAuthStore()
const toast = useToast()

const sections = ref([])
const loading = ref(true)
const selected = ref(null)
const dialog = ref('') // handover | count | movement | remove
const isFormOpen = ref(false)
const shiftId = ref(null)

// أقسام كل مطعم معاً
const centers = computed(() => {
  const groups = new Map()
  sections.value.forEach((section) => {
    const id = section.cost_center_id
    if (!groups.has(id)) groups.set(id, { id, name: section.cost_center?.name, sections: [] })
    groups.get(id).sections.push(section)
  })
  return [...groups.values()]
})

const load = async () => {
  try {
    const { data } = await service.sections()
    sections.value = data.data
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل الأقسام.'))
  } finally {
    loading.value = false
  }
}
onMounted(load)

const open = (name, section) => {
  selected.value = section
  dialog.value = name
}
const openForm = (section) => {
  selected.value = section
  isFormOpen.value = true
}

// نتيجة الوردية المغلقة تظهر فوراً لمن يحق له رؤيتها
const afterHandover = (result) => {
  if (result) shiftId.value = result.shift.id
  load()
}

const remove = async () => {
  try {
    const { data } = await service.deleteSection(selected.value.id)
    toast.success(data.message)
    load()
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>
