<!-- src/modules/hr/views/custodies/components/CustodyCategoriesModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    title="إدارة تصنيفات العهد العينية"
    size="2xl"
    border-color="border-primary"
  >
    <div class="space-y-4 text-right font-sans" dir="rtl">
      <!-- نموذج الإضافة / التعديل السريع -->
      <div class="p-3.5 rounded-xl bg-surface-card border border-surface-border space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div class="sm:col-span-5">
            <AppInput
              id="cat-name"
              v-model="form.name"
              label="اسم التصنيف *"
              placeholder="مثال: أجهزة تقنية"
            />
          </div>
          <div class="sm:col-span-3">
            <AppInput
              id="cat-code"
              v-model="form.code"
              label="الكود"
              placeholder="IT"
              dir="ltr"
            />
          </div>
          <div class="sm:col-span-4 flex items-center gap-2">
            <AppButton size="sm" @click="saveCategory" :disabled="isSaving" class="w-full">
              {{ editingId ? 'حفظ التعديل' : '+ إضافة تصنيف' }}
            </AppButton>
            <AppButton
              v-if="editingId"
              variant="secondary"
              size="sm"
              @click="resetForm"
            >
              إلغاء
            </AppButton>
          </div>
        </div>
        <AppInput
          id="cat-desc"
          v-model="form.description"
          label="وصف مختصر (اختياري)"
          placeholder="مثال: لابتوبات وشاشات وهواتف عمل..."
        />
      </div>

      <!-- قائمة التصنيفات -->
      <div class="rounded-xl border border-surface-border overflow-hidden">
        <div v-if="categoriesLoading" class="p-6 text-center text-xs text-text-muted">
          جاري تحميل التصنيفات...
        </div>
        <div v-else-if="!categories.length" class="p-6 text-center text-xs text-text-muted">
          لا توجد تصنيفات مضافة.
        </div>
        <div v-else class="divide-y divide-surface-border max-h-72 overflow-y-auto bg-surface-section">
          <div
            v-for="cat in categories"
            :key="cat.id"
            class="flex items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-surface-ground/40"
          >
            <div class="space-y-0.5">
              <div class="flex items-center gap-2">
                <span class="font-bold text-text-primary">{{ cat.name }}</span>
                <span v-if="cat.code" class="px-1.5 py-0.5 text-[10px] font-mono rounded bg-primary/10 text-primary">
                  {{ cat.code }}
                </span>
                <AppBadge :variant="cat.is_active ? 'success' : 'neutral'" size="xs">
                  {{ cat.is_active ? 'نشط' : 'معطل' }}
                </AppBadge>
              </div>
              <p v-if="cat.description" class="text-[11px] text-text-muted">{{ cat.description }}</p>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                @click="toggleActive(cat)"
                class="px-2 py-1 text-[11px] font-bold rounded bg-surface-ground text-text-secondary hover:text-primary border border-surface-border cursor-pointer"
              >
                {{ cat.is_active ? 'تعطيل' : 'تفعيل' }}
              </button>
              <button
                type="button"
                @click="startEdit(cat)"
                class="p-1.5 text-primary hover:bg-primary/10 rounded-lg cursor-pointer"
                title="تعديل"
              >
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              <button
                type="button"
                @click="removeCategory(cat)"
                class="p-1.5 text-danger hover:bg-danger/10 rounded-lg cursor-pointer"
                title="حذف"
              >
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close">إغلاق</AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'changed'])

const toast = useToast()
const custodyStore = useCustodyStore()
const { categories, categoriesLoading } = storeToRefs(custodyStore)

const isSaving = ref(false)
const editingId = ref(null)
const form = ref({ name: '', code: '', description: '' })

const resetForm = () => {
  editingId.value = null
  form.value = { name: '', code: '', description: '' }
}

watch(
  () => props.modelValue,
  async (isOpen) => {
    if (isOpen) {
      resetForm()
      await custodyStore.fetchCategories()
    }
  },
  { immediate: true },
)

const startEdit = (cat) => {
  editingId.value = cat.id
  form.value = {
    name: cat.name || '',
    code: cat.code || '',
    description: cat.description || '',
  }
}

const saveCategory = async () => {
  if (!form.value.name?.trim()) {
    return toast.error('اسم التصنيف مطلوب.')
  }

  isSaving.value = true
  try {
    const payload = {
      name: form.value.name.trim(),
      code: form.value.code?.trim() || null,
      description: form.value.description?.trim() || null,
    }
    if (editingId.value) {
      await custodyStore.updateCategory(editingId.value, payload)
      toast.success('تم تحديث التصنيف بنجاح.')
    } else {
      await custodyStore.createCategory(payload)
      toast.success('تم إضافة التصنيف بنجاح.')
    }
    resetForm()
    emit('changed')
  } catch (err) {
    toast.error(err.response?.data?.message || 'فشل حفظ التصنيف.')
  } finally {
    isSaving.value = false
  }
}

const toggleActive = async (cat) => {
  try {
    await custodyStore.updateCategory(cat.id, {
      name: cat.name,
      code: cat.code,
      description: cat.description,
      is_active: !cat.is_active,
    })
    emit('changed')
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر تغيير حالة التصنيف.')
  }
}

const removeCategory = async (cat) => {
  try {
    await custodyStore.deleteCategory(cat.id)
    toast.success('تم حذف التصنيف.')
    emit('changed')
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر حذف التصنيف.')
  }
}

const close = () => emit('update:modelValue', false)
</script>
