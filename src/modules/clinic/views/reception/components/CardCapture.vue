<!-- src/modules/clinic/views/reception/components/CardCapture.vue -->
<!-- تصوير كرت الزيارة: capture(visit) تفتح الكاميرا مباشرة، ثم معاينة وحفظ دون كتابة -->
<template>
  <div>
    <input
      ref="cameraRef"
      type="file"
      accept="image/*"
      capture="environment"
      class="hidden"
      @change="handlePhotoTaken"
    />

    <AppDialog
      :model-value="photos.length > 0"
      :title="`كرت ${visit?.patient?.full_name || 'المريض'}`"
      size="2xl"
      :loading="saving"
      @update:model-value="isDiscardAsked = true"
    >
      <div class="space-y-3" dir="rtl">
        <div class="grid gap-3" :class="photos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'">
          <div v-for="photo in photos" :key="photo.url" class="space-y-2">
            <img
              :src="photo.url"
              alt="صورة الكرت"
              class="w-full max-h-[50vh] object-contain rounded-xl bg-surface-ground border border-surface-border"
            />
            <button
              type="button"
              :disabled="saving"
              class="w-full h-11 rounded-xl text-sm font-bold text-text-secondary bg-surface-section border border-surface-border cursor-pointer disabled:opacity-45"
              @click="retake(photo)"
            >
              إعادة التصوير
            </button>
          </div>
        </div>

        <p v-if="errorText" class="p-3 rounded-xl text-sm font-bold bg-danger/10 text-danger">
          {{ errorText }}
        </p>

        <div
          v-if="isDiscardAsked"
          class="p-3 rounded-xl bg-warning/10 border border-warning/40 flex flex-wrap items-center justify-between gap-2"
        >
          <span class="text-sm font-bold text-text-primary">لم تُحفظ الصورة بعد.</span>
          <div class="flex gap-2">
            <AppButton variant="secondary" @click="isDiscardAsked = false">متابعة</AppButton>
            <AppButton variant="danger" @click="clearPhotos">تجاهل الصورة</AppButton>
          </div>
        </div>
      </div>

      <template #footer>
        <AppButton
          v-if="photos.length === 1"
          variant="secondary"
          size="lg"
          :disabled="saving"
          @click="openCamera()"
        >
          صوّر الوجه الثاني
        </AppButton>
        <AppButton size="lg" :disabled="saving" @click="save">
          {{ saveLabel }}
        </AppButton>
      </template>
    </AppDialog>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { useToast } from 'vue-toastification'
import { useMedicalRecordStore } from '@/modules/clinic/stores/medicalRecordStore'
import { shrinkImage } from '@/utils/shrinkImage'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'

const emit = defineEmits(['saved'])

const toast = useToast()
const medicalRecordStore = useMedicalRecordStore()

const cameraRef = ref(null)
const visit = ref(null)
const photos = ref([]) // { file, url }
const photoToReplace = ref(null)
const saving = ref(false)
const errorText = ref('')
const isDiscardAsked = ref(false)

const saveLabel = computed(() => {
  if (saving.value) return 'جاري الحفظ...'
  return errorText.value ? 'أعد المحاولة' : 'حفظ'
})

const openCamera = (photo = null) => {
  photoToReplace.value = photo
  cameraRef.value.value = ''
  cameraRef.value.click()
}

const retake = (photo) => openCamera(photo)

const handlePhotoTaken = async (event) => {
  const original = event.target.files?.[0]
  if (!original) return

  const file = await shrinkImage(original, `card-${visit.value.id}`)
  const photo = { file, url: URL.createObjectURL(file) }
  const index = photos.value.findIndex((item) => item.url === photoToReplace.value?.url)

  if (index === -1) {
    photos.value.push(photo)
  } else {
    URL.revokeObjectURL(photos.value[index].url)
    photos.value.splice(index, 1, photo)
  }

  errorText.value = ''
  isDiscardAsked.value = false
}

const clearPhotos = () => {
  photos.value.forEach((photo) => URL.revokeObjectURL(photo.url))
  photos.value = []
  errorText.value = ''
  isDiscardAsked.value = false
}

const readError = (err) => {
  if (!err?.response) return 'لم تُحفظ الصورة، تحقق من الإنترنت ثم أعد المحاولة.'
  const firstField = Object.values(err.response.data?.errors || {})[0]
  return firstField?.[0] || err.response.data?.message || 'تعذر حفظ صورة الكرت.'
}

const save = async () => {
  if (saving.value) return
  saving.value = true
  errorText.value = ''
  isDiscardAsked.value = false

  const savedVisit = visit.value
  try {
    // ما نجح رفعه يخرج من القائمة، فلا تتكرر الصورة عند إعادة المحاولة
    while (photos.value.length > 0) {
      const [photo] = photos.value
      await medicalRecordStore.uploadRecord({
        patient_id: Number(savedVisit.patient_id),
        visit_id: Number(savedVisit.id),
        medical_center_id: Number(savedVisit.medical_center_id),
        doctor_id: Number(savedVisit.doctor_id),
        category: 'visit_card',
        title: 'كرت الزيارة',
        record_date: savedVisit.visit_date,
        file: photo.file,
      })
      URL.revokeObjectURL(photo.url)
      photos.value.shift()
    }

    toast.success(`تم حفظ كرت (${savedVisit.patient?.full_name || ''}).`)
    emit('saved', savedVisit)
  } catch (err) {
    errorText.value = readError(err)
  } finally {
    saving.value = false
  }
}

// تُستدعى داخل ضغطة المستخدم نفسها، وإلا منع المتصفح فتح الكاميرا
const capture = (targetVisit) => {
  clearPhotos()
  visit.value = targetVisit
  openCamera()
}

onBeforeUnmount(clearPhotos)

defineExpose({ capture })
</script>
