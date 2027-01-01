<!-- src/modules/clinic/views/doctors/components/DoctorForm.vue -->
<template>
  <div
    class="-m-3 p-4 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-3.5 text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <slot name="photo" />

    <!-- الصف الأول: حساب المستخدم + التخصص الطبي -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <AppDropdown
          v-if="!isEditMode"
          id="doctor-user-id"
          label="حساب المستخدم (الطبيب) *"
          :model-value="modelValue.user_id"
          @update:model-value="updateField('user_id', $event)"
          :options="userOptions"
          option-label="displayLabel"
          option-value="id"
          placeholder="اختر حساب المستخدم..."
          filter-placeholder="ابحث بالاسم أو اسم المستخدم..."
          :loading="usersLoading"
          required
        />
        <AppInput
          v-else
          id="doctor-user-locked"
          type="text"
          label="حساب المستخدم المرتبط"
          :model-value="lockedUserLabel"
          disabled
        />
      </div>

      <div>
        <AppDropdown
          id="doctor-specialty-id"
          label="التخصص الطبي *"
          :model-value="modelValue.specialty_id"
          @update:model-value="updateField('specialty_id', $event)"
          :options="specialtyOptions"
          option-label="displayLabel"
          option-value="id"
          placeholder="اختر التخصص الطبي..."
          filter-placeholder="ابحث باسم التخصص أو الكود..."
          :loading="specialtiesLoading"
          required
        />
      </div>
    </div>

    <!-- الصف الثاني: الدرجة العلمية / اللقب + رقم الترخيص الطبي -->
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
      <div class="sm:col-span-7 space-y-1.5">
        <AppInput
          id="doctor-title"
          type="text"
          label="الدرجة العلمية / اللقب (اختياري)"
          :model-value="modelValue.title"
          @update:model-value="updateField('title', $event)"
          placeholder="مثال: استشاري، أخصائي، طبيب عام..."
          maxlength="100"
        />

        <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span class="text-[11px] font-semibold text-text-muted ml-1">اختيار سريع:</span>
          <button
            v-for="preset in titlePresets"
            :key="preset"
            type="button"
            @click="updateField('title', preset)"
            class="px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer"
            :class="
              modelValue.title === preset
                ? 'bg-primary/15 text-primary border-primary/50'
                : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/40'
            "
          >
            {{ preset }}
          </button>
        </div>
      </div>

      <div class="sm:col-span-5">
        <AppInput
          id="doctor-license-number"
          type="text"
          label="رقم الترخيص الطبي"
          :model-value="modelValue.license_number"
          @update:model-value="updateField('license_number', $event)"
          placeholder="مثال: MED-2026-104"
          maxlength="50"
          dir="ltr"
        />
      </div>
    </div>

    <!-- الصف الثالث: مدد الكشف الافتراضية -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <AppInput
          id="doctor-default-minutes"
          type="number"
          label="مدة الكشف الجديد الافتراضية (بالدقائق)"
          :model-value="modelValue.default_consultation_minutes"
          @update:model-value="updateMinutesField('default_consultation_minutes', $event)"
          placeholder="15"
          min="1"
          max="240"
          dir="ltr"
        />
      </div>

      <div>
        <AppInput
          id="doctor-return-minutes"
          type="number"
          label="مدة كشف المراجعة الافتراضية (بالدقائق)"
          :model-value="modelValue.return_consultation_minutes"
          @update:model-value="updateMinutesField('return_consultation_minutes', $event)"
          placeholder="10"
          min="1"
          max="240"
          dir="ltr"
        />
      </div>
    </div>

    <!-- الصف الرابع: النبذة التعريفية -->
    <div class="flex flex-col space-y-1">
      <label for="doctor-bio" class="text-xs font-bold text-text-secondary pr-1">
        نبذة تعريفية عن الطبيب (اختياري)
      </label>
      <textarea
        id="doctor-bio"
        rows="2"
        :value="modelValue.bio"
        @input="updateField('bio', $event.target.value)"
        placeholder="الخبرات العملية، الشهادات، أو مجالات الاهتمام الدقيق..."
        class="w-full px-3 py-2 bg-surface-card border border-surface-border rounded-lg text-xs font-semibold text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
      ></textarea>
    </div>

    <!-- القسم الخامس: ربط الطبيب بالمراكز الصحية والغرف -->
    <div class="p-3.5 rounded-xl bg-surface-card/85 border border-surface-border space-y-3">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h4 class="text-xs font-bold text-text-primary">
            المراكز الصحية والغرف التي يعمل بها الطبيب
          </h4>
          <p class="text-[11px] text-text-muted">
            حدد المركز الصحي ورقم الغرفة أو العيادة، ويمكنك تخصيص مدة الكشف والحد اليومي للحجوزات
            لكل مركز.
          </p>
        </div>

        <AppBadge variant="info" size="xs" pill>
          المراكز المرتبطة: {{ modelValue.centers.length }}
        </AppBadge>
      </div>

      <!-- شريط إضافة مركز صحي جديد للطبيب -->
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div class="sm:col-span-9">
          <AppDropdown
            id="doctor-add-center-select"
            label="إضافة مركز صحي"
            v-model="selectedCenterIdToAdd"
            :options="availableCenterOptions"
            option-label="displayLabel"
            option-value="id"
            placeholder="اختر مركزاً صحياً لربطه بالطبيب..."
            filter-placeholder="ابحث باسم المركز أو الكود..."
            :loading="centersLoading"
          />
        </div>

        <div class="sm:col-span-3">
          <AppButton
            type="button"
            size="sm"
            class="w-full h-[42px] justify-center"
            :disabled="!selectedCenterIdToAdd"
            @click="addCenterRow"
          >
            + ربط المركز
          </AppButton>
        </div>
      </div>

      <!-- قائمة المراكز المرتبطة -->
      <div
        v-if="modelValue.centers.length === 0"
        class="py-5 px-3 text-center rounded-lg bg-surface-section border border-dashed border-surface-border text-xs text-text-muted font-semibold"
      >
        لم يتم ربط الطبيب بأي مركز صحي بعد. اختر مركزاً من القائمة أعلاه لإضافته.
      </div>

      <div v-else class="space-y-2.5 max-h-[260px] overflow-y-auto pr-0.5">
        <div
          v-for="(row, index) in modelValue.centers"
          :key="row.medical_center_id"
          class="p-3 rounded-lg bg-surface-section border border-surface-border space-y-2.5"
        >
          <!-- ترويسة بطاقة المركز -->
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <AppBadge
                v-if="getCenterMeta(row.medical_center_id)?.code"
                variant="primary"
                size="xs"
                class="font-mono"
              >
                {{ getCenterMeta(row.medical_center_id).code }}
              </AppBadge>
              <span class="text-xs font-bold text-text-primary truncate">
                {{ getCenterMeta(row.medical_center_id)?.name || `مركز #${row.medical_center_id}` }}
              </span>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                @click="updateCenterRow(index, 'is_active', !row.is_active)"
                class="inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer"
                :class="
                  row.is_active
                    ? 'bg-success/10 text-success border-success/30'
                    : 'bg-surface-card text-text-muted border-surface-border'
                "
              >
                <span
                  class="w-1.5 h-1.5 rounded-full"
                  :class="row.is_active ? 'bg-success' : 'bg-text-muted'"
                ></span>
                <span>{{ row.is_active ? 'نشط بالمركز' : 'موقوف بالمركز' }}</span>
              </button>

              <button
                type="button"
                @click="removeCenterRow(index)"
                class="p-1.5 text-danger hover:bg-danger/10 rounded-md transition-colors cursor-pointer"
                title="إلغاء ربط المركز"
              >
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>
          </div>

          <!-- حقول الغرفة ومدة الكشف والحد اليومي -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <AppInput
                :id="`center-room-${row.medical_center_id}`"
                type="text"
                label="رقم الغرفة / العيادة"
                :model-value="row.room_number"
                @update:model-value="updateCenterRow(index, 'room_number', $event)"
                placeholder="مثال: غرفة 3، عيادة B1"
                maxlength="30"
              />
            </div>

            <div>
              <AppInput
                :id="`center-minutes-${row.medical_center_id}`"
                type="number"
                label="مدة الكشف بالمركز (دقيقة)"
                :model-value="row.consultation_minutes"
                @update:model-value="updateCenterRow(index, 'consultation_minutes', $event)"
                placeholder="الافتراضي"
                min="1"
                max="240"
                dir="ltr"
              />
            </div>

            <div>
              <AppInput
                :id="`center-max-bookings-${row.medical_center_id}`"
                type="number"
                label="الحد الأقصى للحجوزات/يوم"
                :model-value="row.max_daily_bookings"
                @update:model-value="updateCenterRow(index, 'max_daily_bookings', $event)"
                placeholder="غير محدد"
                min="1"
                max="500"
                dir="ltr"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- الصف السادس: حالة تفعيل ملف الطبيب -->
    <div
      class="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-card border border-surface-border"
    >
      <label class="relative inline-flex items-center cursor-pointer select-none">
        <input
          type="checkbox"
          :checked="modelValue.is_active"
          @change="updateField('is_active', $event.target.checked)"
          class="sr-only peer"
        />
        <div
          class="w-10 h-5 bg-surface-border peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/25 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-surface-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"
        ></div>
        <span class="ms-2.5 text-xs font-bold text-text-primary">
          {{ modelValue.is_active ? 'ملف الطبيب نشط (متاح للورديات والحجز)' : 'ملف الطبيب موقوف' }}
        </span>
      </label>

      <span
        class="text-[10px] font-bold px-2 py-0.5 rounded-full border"
        :class="
          modelValue.is_active
            ? 'bg-success/10 text-success border-success/30'
            : 'bg-danger/10 text-danger border-danger/30'
        "
      >
        {{ modelValue.is_active ? 'مفعّل' : 'معطّل' }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
  isEditMode: { type: Boolean, default: false },
  lockedUserLabel: { type: String, default: '' },
  userOptions: { type: Array, default: () => [] },
  usersLoading: { type: Boolean, default: false },
  specialtyOptions: { type: Array, default: () => [] },
  specialtiesLoading: { type: Boolean, default: false },
  centerOptions: { type: Array, default: () => [] },
  centersLoading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const titlePresets = ['استشاري', 'أخصائي', 'طبيب عام', 'بروفيسور']
const selectedCenterIdToAdd = ref(null)

const availableCenterOptions = computed(() => {
  const assignedIds = new Set(
    (props.modelValue.centers || []).map((row) => Number(row.medical_center_id)),
  )
  return (props.centerOptions || []).filter((center) => !assignedIds.has(Number(center.id)))
})

const getCenterMeta = (centerId) => {
  return (props.centerOptions || []).find((c) => Number(c.id) === Number(centerId)) || null
}

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}

const updateMinutesField = (field, value) => {
  if (value === '' || value === null || value === undefined) {
    updateField(field, '')
    return
  }
  const parsed = Number(value)
  updateField(field, Number.isFinite(parsed) ? parsed : '')
}

const addCenterRow = () => {
  const targetId = Number(selectedCenterIdToAdd.value)
  if (!targetId) return

  const currentCenters = Array.isArray(props.modelValue.centers)
    ? [...props.modelValue.centers]
    : []
  if (currentCenters.some((row) => Number(row.medical_center_id) === targetId)) {
    selectedCenterIdToAdd.value = null
    return
  }

  currentCenters.push({
    medical_center_id: targetId,
    room_number: '',
    consultation_minutes: '',
    max_daily_bookings: '',
    is_active: true,
  })

  updateField('centers', currentCenters)
  selectedCenterIdToAdd.value = null
}

const updateCenterRow = (index, field, value) => {
  const currentCenters = [...(props.modelValue.centers || [])]
  if (!currentCenters[index]) return

  currentCenters[index] = {
    ...currentCenters[index],
    [field]: value,
  }
  updateField('centers', currentCenters)
}

const removeCenterRow = (index) => {
  const currentCenters = [...(props.modelValue.centers || [])]
  currentCenters.splice(index, 1)
  updateField('centers', currentCenters)
}
</script>
