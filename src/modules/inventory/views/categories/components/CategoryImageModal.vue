<!-- src/modules/inventory/views/categories/components/CategoryImageModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    size="md"
    :loading="isSaving"
    @update:model-value="handleDialogToggle"
  >
    <template #title>
      <div class="flex items-center gap-2">
        <span
          class="w-8 h-8 rounded-lg bg-primary/15 text-primary border border-primary/30 flex items-center justify-center shrink-0"
        >
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </span>
        <span>تعديل صورة التصنيف</span>
      </div>
    </template>

    <div v-if="category" class="space-y-4 text-right font-sans" dir="rtl">
      <!-- بطاقة تعريف التصنيف المستهدف -->
      <div
        class="p-3 rounded-xl bg-surface-ground/80 border border-surface-border flex items-center justify-between gap-3"
      >
        <div class="min-w-0 flex-1">
          <div class="text-xs text-text-muted">التصنيف المحدد</div>
          <div class="text-sm font-bold text-text-primary truncate mt-0.5">
            {{ category.name }}
          </div>
        </div>

        <span
          v-if="category.code"
          class="text-xs font-mono font-bold text-primary bg-primary/10 border border-primary/25 px-2.5 py-1 rounded-lg shrink-0"
        >
          {{ category.code }}
        </span>
      </div>

      <!-- مكون رفع ومعاينة وإزالة الصورة -->
      <AppImageUpload
        id="quick-category-image-upload"
        label="صورة التصنيف"
        :max-size-kb="1024"
        :model-value="imageValue"
        :disabled="isSaving"
        :error="serverError"
        @update:model-value="handleImageUpdate"
        @remove="handleImageRemove"
      />
    </div>

    <template #footer>
      <AppButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="isSaving"
        @click="closeModal"
      >
        إلغاء
      </AppButton>

      <AppButton type="button" size="sm" :disabled="isSaving || !hasChanges" @click="handleSave">
        <span v-if="isSaving">جاري حفظ الصورة...</span>
        <span v-else>حفظ الصورة</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useCategoryStore } from '@/modules/inventory/stores/categoryStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppImageUpload from '@/components/ui/AppImageUpload.vue'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  category: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const categoryStore = useCategoryStore()

const imageValue = ref(null)
const removeImage = ref(false)
const isSaving = ref(false)
const serverError = ref('')

const initialImageUrl = computed(() => {
  if (!props.category) return null
  return props.category.image_url || props.category.image?.url || null
})

const hasChanges = computed(() => {
  if (imageValue.value instanceof File) {
    return true
  }
  if (removeImage.value && Boolean(initialImageUrl.value)) {
    return true
  }
  return false
})

const syncFromCategory = () => {
  imageValue.value = initialImageUrl.value
  removeImage.value = false
  serverError.value = ''
}

watch(
  () => [props.modelValue, props.category],
  ([isOpen]) => {
    if (isOpen) {
      syncFromCategory()
    }
  },
  { immediate: true },
)

const handleImageUpdate = (value) => {
  serverError.value = ''
  imageValue.value = value

  if (value instanceof File) {
    removeImage.value = false
  } else if (value === null) {
    removeImage.value = Boolean(initialImageUrl.value)
  }
}

const handleImageRemove = () => {
  serverError.value = ''
  imageValue.value = null
  removeImage.value = Boolean(initialImageUrl.value)
}

const handleDialogToggle = (value) => {
  if (!value) {
    closeModal()
  } else {
    emit('update:modelValue', true)
  }
}

const closeModal = () => {
  if (isSaving.value) return
  serverError.value = ''
  emit('update:modelValue', false)
}

const handleSave = async () => {
  if (!props.category?.id || !hasChanges.value || isSaving.value) return

  isSaving.value = true
  serverError.value = ''

  const payload = {
    image: imageValue.value instanceof File ? imageValue.value : null,
    remove_image: removeImage.value,
  }

  try {
    const updated = await categoryStore.updateCategory(props.category.id, payload)
    toast.success(
      removeImage.value && !(imageValue.value instanceof File)
        ? 'تمت إزالة صورة التصنيف بنجاح.'
        : 'تم تحديث صورة التصنيف بنجاح.',
    )
    emit('saved', updated)
    emit('update:modelValue', false)
  } catch (error) {
    const validationError = error.response?.data?.errors?.image?.[0]
    serverError.value = validationError || categoryStore.error || 'حدث خطأ أثناء حفظ صورة التصنيف.'
    toast.error(serverError.value)
  } finally {
    isSaving.value = false
  }
}
</script>
