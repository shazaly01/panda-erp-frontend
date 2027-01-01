<!-- src/modules/clinic/views/doctors/components/DoctorPhotoField.vue -->
<!-- صورة الطبيب في تطبيق المرضى. القيمة: undefined دون تغيير، وnull للحذف، وملف للصورة الجديدة -->
<template>
  <div
    class="p-3.5 rounded-xl bg-surface-card/85 border border-surface-border flex flex-col sm:flex-row items-center gap-4"
  >
    <!-- معاينة بشكل بطاقة التطبيق: الرأس يخرج من أعلاها -->
    <div class="relative w-36 shrink-0 pt-7" aria-hidden="true">
      <div
        class="rounded-3xl bg-gradient-to-b from-info/25 to-points/20 border border-surface-border px-1.5 pb-1.5 pt-[68px]"
      >
        <div class="relative rounded-2xl bg-surface-section px-2 py-1.5 text-right">
          <p class="text-[11px] font-bold text-text-primary truncate">{{ name || 'اسم الطبيب' }}</p>
          <p class="text-[10px] text-text-muted truncate">{{ specialty || 'التخصص' }}</p>
        </div>
      </div>
      <img
        v-if="shownUrl"
        :src="shownUrl"
        alt=""
        class="absolute top-0 inset-x-0 mx-auto w-24 h-24 object-contain object-bottom drop-shadow-md"
      />
      <div
        v-else
        class="absolute top-8 inset-x-0 text-center text-[11px] font-semibold text-text-muted"
      >
        بلا صورة
      </div>
    </div>

    <div class="flex-1 space-y-2 text-right">
      <h4 class="text-xs font-bold text-text-primary">صورة الطبيب في تطبيق المرضى (اختياري)</h4>
      <p class="text-[11px] leading-5 text-text-muted">
        صورة بخلفية شفافة (PNG)، من الصدر إلى أعلى والرأس كاملاً. لإزالة الخلفية: اضغط مطولاً على
        الشخص في صور الهاتف ثم احفظه أو شاركه. خذ موافقة الطبيب أولاً، فالصورة يراها كل من يفتح
        التطبيق.
      </p>

      <p v-if="errorText" role="alert" class="text-xs font-bold text-danger">{{ errorText }}</p>

      <div class="flex flex-wrap gap-2">
        <input
          id="doctor-photo"
          ref="inputRef"
          type="file"
          accept="image/png,image/webp"
          class="hidden"
          @change="handleFile"
        />
        <AppButton
          type="button"
          variant="secondary"
          size="sm"
          :disabled="isPreparing"
          @click="inputRef.click()"
        >
          {{ isPreparing ? 'جاري تجهيز الصورة...' : shownUrl ? 'تغيير الصورة' : 'اختيار صورة' }}
        </AppButton>
        <AppButton
          v-if="shownUrl"
          type="button"
          variant="danger"
          size="sm"
          :disabled="isPreparing"
          @click="remove"
        >
          حذف الصورة
        </AppButton>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { prepareCutout, CutoutError } from '@/utils/cutoutImage'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps({
  modelValue: { type: [Object, null], default: undefined },
  savedUrl: { type: String, default: null },
  name: { type: String, default: '' },
  specialty: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'busy'])

const inputRef = ref(null)
const localUrl = ref(null)
const isPreparing = ref(false)
const errorText = ref('')

const shownUrl = computed(() => {
  if (props.modelValue === null) return null
  return localUrl.value || props.savedUrl
})

const setLocalUrl = (file) => {
  if (localUrl.value) URL.revokeObjectURL(localUrl.value)
  localUrl.value = file ? URL.createObjectURL(file) : null
}

const handleFile = async (event) => {
  const original = event.target.files?.[0]
  // اختيار الملف نفسه مرة أخرى يعمل أيضاً
  event.target.value = ''
  if (!original) return

  errorText.value = ''
  isPreparing.value = true
  emit('busy', true)
  try {
    const file = await prepareCutout(original, 'doctor')
    setLocalUrl(file)
    emit('update:modelValue', file)
  } catch (err) {
    errorText.value = err instanceof CutoutError ? err.message : 'تعذّر تجهيز الصورة.'
  } finally {
    isPreparing.value = false
    emit('busy', false)
  }
}

const remove = () => {
  errorText.value = ''
  setLocalUrl(null)
  // صورة لم تُحفظ بعد: لا شيء في الخادم ليُحذف
  emit('update:modelValue', props.savedUrl ? null : undefined)
}

onBeforeUnmount(() => setLocalUrl(null))
</script>
