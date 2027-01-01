<!-- src/modules/clinic/components/DoctorAvatar.vue -->
<!-- صورة الطبيب بجانب اسمه، وأول حرف من الاسم لمن لا صورة له أو تعذّر تحميلها. المقاس من الكلاس عند الاستخدام -->
<template>
  <span
    class="inline-flex items-center justify-center shrink-0 rounded-full overflow-hidden border border-surface-border bg-gradient-to-b from-info/25 to-points/20 select-none"
    aria-hidden="true"
  >
    <img
      v-if="photoUrl && !hasFailed"
      :src="photoUrl"
      alt=""
      loading="lazy"
      class="w-full h-full object-cover object-top"
      @error="hasFailed = true"
    />
    <span v-else class="text-sm font-extrabold text-info">{{
      doctorInitial(doctor?.full_name)
    }}</span>
  </span>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import doctorService from '@/modules/clinic/services/doctor.service'
import { doctorInitial } from '@/modules/clinic/doctorName'

const props = defineProps({
  doctor: { type: Object, default: null },
})

const hasFailed = ref(false)
const photoUrl = computed(() => doctorService.photoUrl(props.doctor?.photo_path))

watch(photoUrl, () => {
  hasFailed.value = false
})
</script>
