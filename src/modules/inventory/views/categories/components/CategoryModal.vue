<!-- src/modules/inventory/views/categories/components/CategoryModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="title"
    size="md"
    border-color="border-primary"
    :loading="isSaving"
  >
    <CategoryForm
      v-model="form"
      :flat-categories="filteredFlatCategories"
      :image-error="imageError"
    />

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'إضافة التصنيف' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useCategoryStore } from '@/modules/inventory/stores/categoryStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import CategoryForm from './CategoryForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  categoryToEdit: { type: Object, default: null },
  initialParentId: { type: [Number, String], default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const categoryStore = useCategoryStore()
const { flatCategories } = storeToRefs(categoryStore)

const isSaving = ref(false)
const imageError = ref('')
const isEditMode = computed(() => !!props.categoryToEdit)

const title = computed(() => (isEditMode.value ? 'تعديل بيانات التصنيف' : 'إضافة تصنيف جديد'))

// جمع معرّف التصنيف الحالي مع كافة أبنائه وأحفاده لمنع اختيار أي منها كتصنيف أب له
const getExcludedCategoryIds = (rootId, items) => {
  const excluded = new Set([Number(rootId)])
  let addedNew = true

  while (addedNew) {
    addedNew = false
    for (const cat of items) {
      const catId = Number(cat.id)
      const parentId =
        cat.parent_id !== null && cat.parent_id !== undefined ? Number(cat.parent_id) : null

      if (parentId !== null && excluded.has(parentId) && !excluded.has(catId)) {
        excluded.add(catId)
        addedNew = true
      }
    }
  }

  return excluded
}

// استثناء التصنيف الحالي وجميع تصنيفاته الفرعية من خيارات "التصنيف الأب" عند التعديل
const filteredFlatCategories = computed(() => {
  if (!isEditMode.value || !props.categoryToEdit) {
    return flatCategories.value
  }

  const excludedIds = getExcludedCategoryIds(props.categoryToEdit.id, flatCategories.value)
  return flatCategories.value.filter((cat) => !excludedIds.has(Number(cat.id)))
})

const defaultForm = () => ({
  name: '',
  code: '',
  parent_id: props.initialParentId || null,
  description: '',
  image: null,
  remove_image: false,
  is_active: true,
})

const form = ref(defaultForm())

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      imageError.value = ''
      if (isEditMode.value) {
        form.value = {
          name: props.categoryToEdit.name || '',
          code: props.categoryToEdit.code || '',
          parent_id: props.categoryToEdit.parent_id || null,
          description: props.categoryToEdit.description || '',
          image: props.categoryToEdit.image_url || props.categoryToEdit.image?.url || null,
          remove_image: false,
          is_active: props.categoryToEdit.is_active ?? true,
        }
      } else {
        form.value = {
          ...defaultForm(),
          parent_id: props.initialParentId || null,
        }
      }
    }
  },
  { immediate: true },
)

watch(
  () => form.value.image,
  () => {
    imageError.value = ''
  },
)

const close = () => {
  if (isSaving.value) return
  imageError.value = ''
  emit('update:modelValue', false)
}

const submit = async () => {
  if (!form.value.name.trim()) {
    return toast.error('حقل اسم التصنيف مطلوب.')
  }

  isSaving.value = true
  imageError.value = ''

  try {
    if (isEditMode.value) {
      await categoryStore.updateCategory(props.categoryToEdit.id, form.value)
      toast.success('تم تحديث التصنيف بنجاح.')
    } else {
      await categoryStore.createCategory(form.value)
      toast.success('تمت إضافة التصنيف بنجاح.')
    }

    emit('update:modelValue', false)
    emit('saved')
  } catch (error) {
    const serverImageError = error.response?.data?.errors?.image?.[0] || ''
    imageError.value = serverImageError
    toast.error(serverImageError || categoryStore.error || 'حدث خطأ أثناء الحفظ.')
  } finally {
    isSaving.value = false
  }
}
</script>
