<!-- src/modules/kitchen/components/KitchenSectionField.vue -->
<!-- حقل «قسم الإنتاج» الاختياري في إذن الصرف. لا يظهر إلا إذا كان موديول الإنتاج مفعّلاً -->
<template>
  <div v-if="isVisible" class="w-full">
    <div class="mb-1 flex items-center justify-between pr-1">
      <label :for="id" class="block text-[11px] font-bold text-text-secondary">قسم الإنتاج</label>
      <button
        v-if="canRepeat && sectionId"
        type="button"
        class="text-[11px] font-bold text-primary hover:underline disabled:opacity-50"
        :disabled="repeating"
        @click="$emit('repeat')"
      >
        {{ repeating ? 'جارٍ التحميل...' : 'كرّر آخر صرف' }}
      </button>
    </div>
    <div
      class="flex h-9 w-full items-center overflow-hidden rounded-lg border border-surface-border bg-surface-card px-2 shadow-2xs transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 hover:border-primary/60"
    >
      <AppDropdown
        :id="id"
        v-model="sectionId"
        variant="sales"
        :options="options"
        option-label="label"
        placeholder="بدون قسم"
      />
    </div>
    <p v-if="error" class="mt-0.5 pr-1 text-[10px] font-bold text-danger">{{ error }}</p>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useBrandingStore } from '@/stores/brandingStore'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import service from '@/modules/kitchen/services/kitchen.service'

const props = defineProps({
  id: { type: String, required: true },
  // القسم المحفوظ في المستند، ليظهر اسمه حتى لو أُوقف القسم بعده
  current: { type: Object, default: null },
  canRepeat: { type: Boolean, default: false },
  repeating: { type: Boolean, default: false },
  error: { type: String, default: null },
})

defineEmits(['repeat'])

const sectionId = defineModel({ type: Number, default: null })

const branding = useBrandingStore()
const sections = ref([])

const isVisible = computed(() => !branding.isModuleHidden('kitchen'))

const options = computed(() => {
  const list = sections.value.map((item) => ({
    id: item.id,
    label: item.cost_center_name ? `${item.name} — ${item.cost_center_name}` : item.name,
  }))
  const isListed = !props.current || list.some((item) => item.id === props.current.id)
  return isListed ? list : [...list, { id: props.current.id, label: props.current.name }]
})

onMounted(async () => {
  if (!isVisible.value) return
  try {
    const { data } = await service.sectionOptions()
    sections.value = data.data
  } catch (error) {
    // الحقل اختياري، فتعذر تحميله لا يوقف إدخال المستند
    console.error('تعذر تحميل أقسام الإنتاج:', error)
  }
})
</script>
