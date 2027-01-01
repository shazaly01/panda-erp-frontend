<!-- src/modules/clinic/views/doctors/components/DoctorModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="title"
    size="3xl"
    border-color="border-primary"
    :loading="isSaving || isInitialLoading"
  >
    <div
      v-if="isInitialLoading"
      class="py-12 text-center text-xs font-bold text-text-muted"
      dir="rtl"
    >
      جاري تحميل بيانات الطبيب والمراكز المرتبطة...
    </div>

    <DoctorForm
      v-else
      v-model="form"
      :is-edit-mode="isEditMode"
      :locked-user-label="lockedUserLabel"
      :user-options="userOptions"
      :users-loading="usersLoading"
      :specialty-options="specialtyOptions"
      :specialties-loading="specialtiesLoading"
      :center-options="centerOptions"
      :centers-loading="centersLoading"
    >
      <template v-if="clinicAuthStore.can('clinic.doctors.update')" #photo>
        <DoctorPhotoField
          v-model="photo"
          :saved-url="savedPhotoUrl"
          :name="previewName"
          :specialty="previewSpecialty"
          @busy="isPhotoBusy = $event"
        />
      </template>
    </DoctorForm>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving || isInitialLoading || isPhotoBusy">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{ isEditMode ? 'حفظ التعديلات' : 'إضافة ملف الطبيب' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { useDoctorStore } from '@/modules/clinic/stores/doctorStore'
import { useSpecialtyStore } from '@/modules/clinic/stores/specialtyStore'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'
import { useUserStore } from '@/stores/userStore'
import doctorService from '@/modules/clinic/services/doctor.service'

import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import DoctorForm from './DoctorForm.vue'
import DoctorPhotoField from './DoctorPhotoField.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  doctorToEdit: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const clinicAuthStore = useClinicAuthStore()
const doctorStore = useDoctorStore()
const specialtyStore = useSpecialtyStore()
const medicalCenterStore = useMedicalCenterStore()
const userStore = useUserStore()

const { allDoctors } = storeToRefs(doctorStore)
const { allSpecialties, loading: specialtiesLoading } = storeToRefs(specialtyStore)
const { allCenters, loading: centersLoading } = storeToRefs(medicalCenterStore)
const { users, loading: usersLoading } = storeToRefs(userStore)

const isSaving = ref(false)
const isInitialLoading = ref(false)
const isPhotoBusy = ref(false)
const isEditMode = computed(() => Boolean(props.doctorToEdit))

const title = computed(() =>
  isEditMode.value ? 'تعديل ملف الطبيب ومراكزه' : 'إضافة ملف طبيب جديد',
)

const lockedUserLabel = computed(() => {
  if (!props.doctorToEdit) return ''
  const name = props.doctorToEdit.full_name || `مستخدم #${props.doctorToEdit.user_id}`
  const phone = props.doctorToEdit.phone ? ` (${props.doctorToEdit.phone})` : ''
  return `${name}${phone}`
})

// استبعاد المستخدمين المسجلين كأطباء مسبقاً عند إنشاء طبيب جديد
const userOptions = computed(() => {
  const existingDoctorUserIds = new Set((allDoctors.value || []).map((doc) => Number(doc.user_id)))

  return (users.value || [])
    .filter((user) => !existingDoctorUserIds.has(Number(user.id)))
    .map((user) => {
      const name = user.full_name || user.name || user.username || `مستخدم #${user.id}`
      const usernameSuffix = user.username ? ` (@${user.username})` : ''
      return {
        id: Number(user.id),
        displayLabel: `${name}${usernameSuffix}`,
      }
    })
})

const specialtyOptions = computed(() =>
  (allSpecialties.value || []).map((spec) => ({
    id: Number(spec.id),
    displayLabel: spec.code ? `${spec.name} (${spec.code})` : spec.name,
  })),
)

const centerOptions = computed(() =>
  (allCenters.value || []).map((center) => ({
    id: Number(center.id),
    code: center.code,
    name: center.name,
    displayLabel: center.code ? `${center.name} (${center.code})` : center.name,
  })),
)

const defaultForm = () => ({
  user_id: null,
  specialty_id: null,
  license_number: '',
  title: '',
  bio: '',
  default_consultation_minutes: 15,
  return_consultation_minutes: 10,
  is_active: true,
  centers: [],
})

const form = ref(defaultForm())

// undefined دون تغيير، وnull للحذف، وملف للصورة الجديدة
const photo = ref(undefined)
const savedPhotoUrl = ref(null)

const previewName = computed(() =>
  isEditMode.value
    ? props.doctorToEdit.full_name || ''
    : (users.value || []).find((user) => Number(user.id) === Number(form.value.user_id))
        ?.full_name || '',
)

const previewSpecialty = computed(
  () =>
    (allSpecialties.value || []).find((spec) => Number(spec.id) === Number(form.value.specialty_id))
      ?.name || '',
)

const mapDoctorCentersToRows = (doctorObj) => {
  const rawCenters = Array.isArray(doctorObj?.medical_centers)
    ? doctorObj.medical_centers
    : Array.isArray(doctorObj?.medicalCenters)
      ? doctorObj.medicalCenters
      : []

  return rawCenters.map((center) => {
    const assignment = center.doctor_assignment || center.pivot || {}
    return {
      medical_center_id: Number(center.id),
      room_number: assignment.room_number || '',
      consultation_minutes:
        assignment.consultation_minutes !== null && assignment.consultation_minutes !== undefined
          ? Number(assignment.consultation_minutes)
          : '',
      max_daily_bookings:
        assignment.max_daily_bookings !== null && assignment.max_daily_bookings !== undefined
          ? Number(assignment.max_daily_bookings)
          : '',
      is_active: assignment.is_active ?? true,
    }
  })
}

const populateFormFromDoctor = (doctorObj) => {
  savedPhotoUrl.value = doctorService.photoUrl(doctorObj.photo_path)
  form.value = {
    user_id: Number(doctorObj.user_id),
    specialty_id: doctorObj.specialty_id ? Number(doctorObj.specialty_id) : null,
    license_number: doctorObj.license_number || '',
    title: doctorObj.title || '',
    bio: doctorObj.bio || '',
    default_consultation_minutes: Number(doctorObj.default_consultation_minutes ?? 15),
    return_consultation_minutes: Number(doctorObj.return_consultation_minutes ?? 10),
    is_active: doctorObj.is_active ?? true,
    centers: mapDoctorCentersToRows(doctorObj),
  }
}

const initializeModal = async () => {
  isInitialLoading.value = true
  photo.value = undefined
  savedPhotoUrl.value = null
  try {
    const baseTasks = [specialtyStore.fetchAllSpecialties(), medicalCenterStore.fetchAllCenters()]

    if (isEditMode.value) {
      populateFormFromDoctor(props.doctorToEdit)
      const [detailedDoctor] = await Promise.all([
        doctorStore.fetchDoctor(props.doctorToEdit.id),
        ...baseTasks,
      ])
      if (detailedDoctor) {
        populateFormFromDoctor(detailedDoctor)
      }
    } else {
      form.value = defaultForm()
      await Promise.all([
        ...baseTasks,
        userStore.fetchUsers(1, { search: '', status: 'active', per_page: 200 }),
        doctorStore.fetchAllDoctors(),
      ])
    }
  } catch {
    toast.error(doctorStore.error || 'فشل تحميل البيانات اللازمة لنموذج الطبيب.')
  } finally {
    isInitialLoading.value = false
  }
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      initializeModal()
    }
  },
  { immediate: true },
)

const close = () => {
  if (isSaving.value) return
  emit('update:modelValue', false)
}

const parseOptionalPositiveInt = (val) => {
  if (val === '' || val === null || val === undefined) return null
  const num = Number(val)
  return Number.isInteger(num) ? num : Math.round(num)
}

const extractErrorMessage = (err) => {
  const validationErrors = err?.response?.data?.errors
  if (validationErrors && typeof validationErrors === 'object') {
    const firstFieldErrors = Object.values(validationErrors)[0]
    if (Array.isArray(firstFieldErrors) && firstFieldErrors[0]) {
      return firstFieldErrors[0]
    }
  }
  return doctorStore.error || err?.response?.data?.message || 'حدث خطأ أثناء حفظ ملف الطبيب.'
}

// ملف الطبيب حُفظ قبلها، ففشل الصورة وحده لا يعيد إنشاءه
const savePhoto = async (doctorId) => {
  if (photo.value === undefined) return
  try {
    await doctorStore.savePhoto(doctorId, photo.value)
  } catch (err) {
    toast.warning(
      `حُفظ ملف الطبيب دون الصورة: ${extractErrorMessage(err)} افتح التعديل وأعد المحاولة.`,
    )
  }
}

const submit = async () => {
  if (!isEditMode.value && !form.value.user_id) {
    return toast.error('يجب اختيار حساب المستخدم المرتبط بالطبيب.')
  }
  if (!form.value.specialty_id) {
    return toast.error('التخصص الطبي مطلوب.')
  }

  const defaultMinutes = parseOptionalPositiveInt(form.value.default_consultation_minutes)
  if (defaultMinutes !== null && (defaultMinutes < 1 || defaultMinutes > 240)) {
    return toast.error('مدة الكشف الجديد يجب أن تكون بين 1 و 240 دقيقة.')
  }

  const returnMinutes = parseOptionalPositiveInt(form.value.return_consultation_minutes)
  if (returnMinutes !== null && (returnMinutes < 1 || returnMinutes > 240)) {
    return toast.error('مدة كشف المراجعة يجب أن تكون بين 1 و 240 دقيقة.')
  }

  const centersPayload = []
  for (const row of form.value.centers || []) {
    const centerMinutes = parseOptionalPositiveInt(row.consultation_minutes)
    if (centerMinutes !== null && (centerMinutes < 1 || centerMinutes > 240)) {
      return toast.error('مدة الكشف داخل المركز يجب أن تكون بين 1 و 240 دقيقة.')
    }

    const maxBookings = parseOptionalPositiveInt(row.max_daily_bookings)
    if (maxBookings !== null && (maxBookings < 1 || maxBookings > 500)) {
      return toast.error('الحد الأقصى للحجوزات اليومية يجب أن يكون بين 1 و 500.')
    }

    centersPayload.push({
      medical_center_id: Number(row.medical_center_id),
      room_number: row.room_number?.trim() || null,
      consultation_minutes: centerMinutes,
      max_daily_bookings: maxBookings,
      is_active: Boolean(row.is_active),
    })
  }

  const payload = {
    specialty_id: Number(form.value.specialty_id),
    license_number: form.value.license_number?.trim() || null,
    title: form.value.title?.trim() || null,
    bio: form.value.bio?.trim() || null,
    default_consultation_minutes: defaultMinutes ?? 15,
    return_consultation_minutes: returnMinutes ?? 10,
    is_active: Boolean(form.value.is_active),
    centers: centersPayload,
  }

  if (!isEditMode.value) {
    payload.user_id = Number(form.value.user_id)
  }

  isSaving.value = true
  try {
    if (isEditMode.value) {
      await doctorStore.updateDoctor(props.doctorToEdit.id, payload)
      await savePhoto(props.doctorToEdit.id)
      toast.success('تم تحديث ملف الطبيب ومراكزه بنجاح.')
    } else {
      const created = await doctorStore.createDoctor(payload)
      await savePhoto(created.data.id)
      toast.success('تم إنشاء ملف الطبيب بنجاح.')
    }

    emit('update:modelValue', false)
    emit('saved')
  } catch (err) {
    toast.error(extractErrorMessage(err))
  } finally {
    isSaving.value = false
  }
}
</script>
