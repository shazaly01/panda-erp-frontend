<!-- src/modules/studies/views/studies/StudyPhoto.vue -->
<!-- الصورة تُحفظ لحظة اختيارها، مستقلة عن باقي الدراسة -->
<template>
  <div>
    <span class="mb-1.5 block text-xs font-semibold text-text-muted">صورة الدراسة</span>
    <button
      type="button"
      class="group relative block aspect-[16/9] w-full overflow-hidden rounded-xl border border-dashed border-surface-border bg-surface-ground transition-colors hover:border-primary"
      :disabled="uploading"
      @click="input.click()"
      @dragover.prevent
      @drop.prevent="upload($event.dataTransfer.files[0])"
    >
      <img
        v-if="url"
        :src="photoUrl(url)"
        alt=""
        class="absolute inset-0 h-full w-full object-cover"
      />
      <span
        v-else
        class="flex h-full flex-col items-center justify-center gap-2 text-sm text-text-muted"
      >
        <PhotoIcon class="h-10 w-10" /> اختر صورة حقيقية للمشروع
      </span>
      <span
        v-if="url || uploading"
        class="absolute bottom-2 left-2 rounded-lg bg-surface-section px-3 py-1.5 text-xs font-bold text-text-primary shadow"
      >
        {{ uploading ? 'جارٍ الرفع...' : 'تغيير الصورة' }}
      </span>
    </button>
    <input ref="input" type="file" accept="image/*" class="hidden" @change="choose" />
    <AppFieldError :message="problem" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { PhotoIcon } from '@heroicons/vue/24/outline'
import { useToast } from 'vue-toastification'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { shrinkImage } from '@/utils/shrinkImage'
import { photoUrl } from '@/modules/studies/format'
import service from '@/modules/studies/services/studies.service'

// تكفي شاشة الهاتف، وتفتح على الشبكة الضعيفة
const MAX_SIDE = 1280

const props = defineProps({
  studyId: { type: Number, required: true },
  url: { type: String, default: null },
})

const emit = defineEmits(['uploaded'])

const toast = useToast()
const input = ref(null)
const uploading = ref(false)
const problem = ref('')

const upload = async (file) => {
  if (!file || uploading.value) return
  problem.value = ''
  uploading.value = true
  try {
    const { data } = await service.uploadPhoto(
      props.studyId,
      await shrinkImage(file, 'study', MAX_SIDE),
    )
    toast.success(data.message)
    emit('uploaded', data.data.image_url)
  } catch (error) {
    problem.value = errorMessage(error, 'تعذر رفع الصورة. حاول مرة أخرى.')
  } finally {
    uploading.value = false
  }
}

const choose = (event) => {
  upload(event.target.files[0])
  event.target.value = ''
}
</script>
