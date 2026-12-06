<!-- src/components/ui/AppImageUpload.vue -->
<template>
  <div class="w-full text-right font-sans" dir="rtl">
    <div v-if="label" class="flex items-center justify-between gap-2 mb-1.5">
      <label
        :for="id"
        class="block text-xs font-semibold text-text-muted tracking-normal select-none"
      >
        {{ label }}
      </label>
      <span class="text-[10px] font-mono text-text-muted">
        JPG, PNG, WEBP • حد أقصى {{ formattedMaxSize }}
      </span>
    </div>

    <!-- ========================================================= -->
    <!-- الوضع المدمج (Compact): متناسق بجانب حقول الإدخال القياسية -->
    <!-- ========================================================= -->
    <div
      v-if="compact"
      @dragover.prevent="!disabled && (isDragging = true)"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="handleDrop"
      class="min-h-[42px] px-2.5 py-1.5 rounded-lg border transition-all duration-200 flex items-center justify-between gap-2.5 shadow-2xs"
      :class="[
        activeError
          ? 'bg-surface-section dark:bg-surface-ground/85 border-danger ring-1 ring-danger/20'
          : isDragging
            ? 'bg-primary/5 border-primary ring-2 ring-primary/20'
            : 'bg-surface-section dark:bg-surface-ground/85 border-dashed border-surface-border hover:border-primary/70',
        disabled ? 'opacity-60 pointer-events-none bg-surface-ground' : '',
      ]"
    >
      <input
        :id="id"
        ref="fileInputRef"
        :name="id"
        type="file"
        class="sr-only"
        :accept="accept"
        :disabled="disabled"
        @change="handleFileChange"
      />

      <!-- حالة وجود صورة (معاينة مصغرة + تغيير + إزالة) -->
      <template v-if="imagePreviewUrl">
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            @click.prevent="isPreviewModalOpen = true"
            class="w-8 h-8 rounded-md overflow-hidden border border-surface-border bg-surface-card shrink-0 cursor-pointer hover:ring-2 hover:ring-primary/40 transition-all"
            title="اضغط لمعاينة الصورة بالحجم الكامل"
          >
            <img
              :src="imagePreviewUrl"
              alt="معاينة صورة الصنف"
              class="w-full h-full object-cover"
            />
          </button>

          <div class="min-w-0 flex-1">
            <div class="text-xs font-bold text-text-primary truncate">
              {{ selectedFileName || 'صورة الصنف المعتمدة' }}
            </div>
            <div class="text-[10px] text-text-muted truncate">
              {{ selectedFileSize || 'اضغط على الصورة للتكبير' }}
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            @click="triggerFilePicker"
            class="px-2 py-1 rounded-md text-[11px] font-bold text-primary bg-primary/10 hover:bg-primary/15 border border-primary/25 transition-colors cursor-pointer"
          >
            تغيير
          </button>
          <button
            type="button"
            @click="removeImage"
            class="px-2 py-1 rounded-md text-[11px] font-bold text-danger bg-danger/10 hover:bg-danger/15 border border-danger/25 transition-colors cursor-pointer"
            title="حذف الصورة"
          >
            إزالة
          </button>
        </div>
      </template>

      <!-- حالة عدم وجود صورة -->
      <template v-else>
        <button
          type="button"
          @click="triggerFilePicker"
          class="flex items-center gap-2.5 min-w-0 flex-1 text-right cursor-pointer group"
        >
          <span
            class="w-7 h-7 rounded-md bg-surface-ground border border-surface-border flex items-center justify-center text-text-muted group-hover:text-primary group-hover:border-primary/50 transition-colors shrink-0"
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
          <span class="text-xs font-semibold text-text-secondary group-hover:text-primary truncate">
            اختر صورة أو اسحبها هنا...
          </span>
        </button>

        <button
          type="button"
          @click="triggerFilePicker"
          class="px-2.5 py-1 rounded-md text-[11px] font-bold text-text-primary bg-surface-card hover:border-primary/70 border border-surface-border transition-colors shrink-0 cursor-pointer"
        >
          استعراض
        </button>
      </template>
    </div>

    <!-- ========================================================= -->
    <!-- الوضع القياسي (Standard Dropzone Card)                    -->
    <!-- ========================================================= -->
    <div
      v-else
      @dragover.prevent="!disabled && (isDragging = true)"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="handleDrop"
      class="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-xl transition-all duration-200"
      :class="[
        activeError
          ? 'bg-surface-section border-danger ring-1 ring-danger/20'
          : isDragging
            ? 'bg-primary/5 border-primary ring-2 ring-primary/25'
            : 'bg-surface-section dark:bg-surface-ground/70 border-surface-border hover:border-primary/60',
        disabled ? 'opacity-60 pointer-events-none' : '',
      ]"
    >
      <input
        :id="id"
        ref="fileInputRef"
        :name="id"
        type="file"
        class="sr-only"
        :accept="accept"
        :disabled="disabled"
        @change="handleFileChange"
      />

      <div class="space-y-1.5 text-center">
        <!-- عرض المعاينة (قابلة للنقر للتكبير) -->
        <div v-if="imagePreviewUrl" class="mb-2">
          <button
            type="button"
            @click.prevent="isPreviewModalOpen = true"
            class="cursor-pointer hover:opacity-90 transition-opacity rounded-lg overflow-hidden border border-surface-border shadow-sm"
            title="اضغط لعرض الصورة بالحجم الكامل"
          >
            <img
              :src="imagePreviewUrl"
              alt="معاينة الصورة"
              class="mx-auto h-32 w-auto object-cover"
            />
          </button>

          <div class="mt-2.5 flex items-center justify-center gap-3">
            <button
              type="button"
              @click="triggerFilePicker"
              class="text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              تغيير الصورة
            </button>
            <span class="text-surface-border">|</span>
            <button
              type="button"
              @click="removeImage"
              class="text-xs font-bold text-danger hover:underline cursor-pointer"
            >
              إزالة الصورة
            </button>
          </div>
        </div>

        <!-- منطقة الرفع الافتراضية -->
        <div v-else>
          <svg
            class="mx-auto h-11 w-11 text-text-muted"
            stroke="currentColor"
            fill="none"
            viewBox="0 0 48 48"
            aria-hidden="true"
          >
            <path
              d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <div class="flex items-center justify-center gap-1 text-xs text-text-secondary mt-1">
            <button
              type="button"
              @click="triggerFilePicker"
              class="font-bold text-primary hover:text-primary-dark underline cursor-pointer"
            >
              ارفع ملفاً
            </button>
            <span>أو اسحب وأفلت الصورة هنا</span>
          </div>
          <p class="text-[11px] text-text-muted mt-1">
            PNG, JPG, WEBP بحد أقصى {{ formattedMaxSize }}
          </p>
        </div>
      </div>
    </div>

    <!-- رسالة الخطأ -->
    <p v-if="activeError" class="mt-1 text-xs font-medium text-danger">
      {{ activeError }}
    </p>

    <!-- نافذة معاينة الصورة بالحجم الكامل -->
    <ImagePreviewModal v-model="isPreviewModalOpen" :image-url="imagePreviewUrl" />
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import ImagePreviewModal from './ImagePreviewModal.vue'

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, default: 'صورة المستند' },
  modelValue: { type: [Object, String, null], default: null },
  maxSizeKb: { type: Number, default: 1024 },
  accept: { type: String, default: 'image/jpeg,image/png,image/webp' },
  compact: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  error: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'remove'])

const fileInputRef = ref(null)
const imagePreviewUrl = ref(null)
const isDragging = ref(false)
const isPreviewModalOpen = ref(false)
const localError = ref('')
let currentObjectUrl = null

const activeError = computed(() => props.error || localError.value)

const formattedMaxSize = computed(() => {
  if (props.maxSizeKb >= 1024) {
    const mb = props.maxSizeKb / 1024
    return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`
  }
  return `${props.maxSizeKb} KB`
})

const selectedFileName = computed(() => {
  if (props.modelValue instanceof File) {
    return props.modelValue.name
  }
  return ''
})

const selectedFileSize = computed(() => {
  if (props.modelValue instanceof File) {
    const kb = props.modelValue.size / 1024
    return kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${Math.round(kb)} KB`
  }
  return ''
})

const revokeObjectUrl = () => {
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl)
    currentObjectUrl = null
  }
}

const resetNativeInput = () => {
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

const triggerFilePicker = () => {
  if (props.disabled) return
  fileInputRef.value?.click()
}

const processFile = (file) => {
  localError.value = ''
  if (!file) return

  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    localError.value = 'صيغة الصورة غير مدعومة. الصيغ المسموحة: JPG, PNG, WEBP.'
    resetNativeInput()
    return
  }

  const maxBytes = props.maxSizeKb * 1024
  if (file.size > maxBytes) {
    localError.value = `حجم الصورة يتجاوز الحد المسموح به (${formattedMaxSize.value}).`
    resetNativeInput()
    return
  }

  revokeObjectUrl()
  currentObjectUrl = URL.createObjectURL(file)
  imagePreviewUrl.value = currentObjectUrl
  emit('update:modelValue', file)
}

const handleFileChange = (event) => {
  processFile(event.target.files?.[0])
}

const handleDrop = (event) => {
  isDragging.value = false
  if (props.disabled) return
  processFile(event.dataTransfer?.files?.[0])
}

const removeImage = () => {
  localError.value = ''
  revokeObjectUrl()
  imagePreviewUrl.value = null
  resetNativeInput()
  emit('update:modelValue', null)
  emit('remove')
}

watch(
  () => props.modelValue,
  (newValue) => {
    if (typeof newValue === 'string' && newValue.trim() !== '') {
      revokeObjectUrl()
      imagePreviewUrl.value = newValue
      localError.value = ''
    } else if (newValue instanceof File) {
      if (!currentObjectUrl) {
        currentObjectUrl = URL.createObjectURL(newValue)
        imagePreviewUrl.value = currentObjectUrl
      }
    } else if (!newValue) {
      revokeObjectUrl()
      imagePreviewUrl.value = null
      resetNativeInput()
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  revokeObjectUrl()
})
</script>
