<!-- src/modules/clinic/views/centers/components/CenterStaffModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="modalTitle"
    size="3xl"
    border-color="border-info"
    :loading="isSaving"
  >
    <div class="space-y-4 text-right font-sans" dir="rtl">
      <!-- شريط معلومات المركز وإحصائية الطاقم -->
      <div
        class="p-3.5 bg-surface-header rounded-xl border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div class="flex items-center gap-2.5">
          <AppBadge
            v-if="center?.code"
            variant="primary"
            size="sm"
            class="font-mono tracking-wider"
          >
            {{ center.code }}
          </AppBadge>
          <div>
            <h4 class="text-sm font-bold text-text-primary">
              {{ center?.name || 'المركز الصحي' }}
            </h4>
            <p class="text-[11px] text-text-muted">
              تحديد الموظفين المصرح لهم بالعمل على هذا المركز وأدوارهم التشغيلية.
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <AppBadge variant="info" size="xs" pill> الإجمالي: {{ staffRows.length }} </AppBadge>
          <AppBadge variant="success" size="xs" pill> النشطون: {{ activeStaffCount }} </AppBadge>
        </div>
      </div>

      <!-- شريط الإضافة السريعة لموظف جديد -->
      <div class="p-3.5 bg-surface-card/70 rounded-xl border border-surface-border space-y-2.5">
        <div class="text-xs font-bold text-text-secondary">إضافة موظف إلى طاقم المركز</div>

        <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div class="sm:col-span-6">
            <AppDropdown
              id="staff-user-select"
              label="اختر المستخدم *"
              v-model="selectedUserId"
              :options="availableUserOptions"
              option-label="displayLabel"
              option-value="id"
              placeholder="ابحث بالاسم أو اسم المستخدم..."
              filter-placeholder="اكتب اسم الموظف للبحث..."
              :loading="usersLoading"
              :disabled="isLoadingInitial || isSaving"
            />
          </div>

          <div class="sm:col-span-4">
            <AppDropdown
              id="staff-role-select"
              label="الدور داخل المركز *"
              v-model="newStaffRole"
              :options="staffRoleOptions"
              option-label="label"
              option-value="value"
              placeholder="اختر الدور..."
              :filter="false"
              :show-clear="false"
              :disabled="isLoadingInitial || isSaving"
            />
          </div>

          <div class="sm:col-span-2">
            <AppButton
              type="button"
              size="sm"
              class="w-full h-[42px] justify-center"
              :disabled="!selectedUserId || isLoadingInitial || isSaving"
              @click="addStaffMember"
            >
              + إضافة
            </AppButton>
          </div>
        </div>
      </div>

      <!-- حالة التحميل الأولي -->
      <div
        v-if="isLoadingInitial"
        class="py-10 text-center text-xs font-bold text-text-muted bg-surface-section rounded-xl border border-surface-border"
      >
        جاري تحميل بيانات طاقم المركز الصحي...
      </div>

      <!-- قائمة الطاقم المسند للمركز -->
      <div
        v-else-if="staffRows.length === 0"
        class="py-10 px-4 text-center bg-surface-section rounded-xl border border-dashed border-surface-border space-y-1"
      >
        <p class="text-sm font-bold text-text-secondary">
          لا يوجد موظفون مسندون لهذا المركز حالياً
        </p>
        <p class="text-xs text-text-muted">
          اختر مستخدماً من القائمة أعلاه وحدد دوره (مدير مركز، استقبال، أو معمل) ثم اضغط إضافة.
        </p>
      </div>

      <div v-else class="space-y-2 max-h-[340px] overflow-y-auto pr-0.5">
        <div
          v-for="member in staffRows"
          :key="member.user_id"
          class="p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          :class="
            member.is_active
              ? 'bg-surface-section border-surface-border'
              : 'bg-surface-ground/60 border-surface-border/70 opacity-80'
          "
        >
          <!-- بيانات الموظف -->
          <div class="flex items-start gap-2.5 min-w-0">
            <div
              class="w-9 h-9 rounded-lg bg-primary/10 border border-primary/25 text-primary font-bold text-xs flex items-center justify-center shrink-0 mt-0.5"
            >
              {{ getInitials(member.full_name) }}
            </div>

            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs sm:text-sm font-bold text-text-primary truncate">
                  {{ member.full_name }}
                </span>
                <span
                  v-if="member.username"
                  class="text-[11px] font-mono text-text-muted"
                  dir="ltr"
                >
                  @{{ member.username }}
                </span>
                <AppBadge
                  v-if="member.user_status && member.user_status !== 'active'"
                  variant="danger"
                  size="xs"
                >
                  حساب موقوف
                </AppBadge>
              </div>

              <div class="flex items-center gap-3 text-[11px] text-text-muted mt-0.5">
                <span v-if="member.phone" class="font-mono" dir="ltr">{{ member.phone }}</span>
                <span v-if="member.email" class="font-mono truncate" dir="ltr">
                  {{ member.email }}
                </span>
              </div>
            </div>
          </div>

          <!-- الدور داخل المركز + حالة التفعيل + الإزالة -->
          <div class="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
            <!-- اختيار الدور -->
            <div class="w-44">
              <AppDropdown
                :id="`member-role-${member.user_id}`"
                v-model="member.staff_role"
                :options="staffRoleOptions"
                option-label="label"
                option-value="value"
                :filter="false"
                :show-clear="false"
                :disabled="isSaving"
              />
            </div>

            <!-- تبديل التفعيل داخل المركز -->
            <button
              type="button"
              :disabled="isSaving"
              @click="member.is_active = !member.is_active"
              class="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer select-none"
              :class="
                member.is_active
                  ? 'bg-success/10 text-success border-success/30 hover:bg-success/15'
                  : 'bg-surface-card text-text-muted border-surface-border hover:text-text-primary'
              "
              :title="
                member.is_active
                  ? 'نشط في هذا المركز - اضغط للإيقاف'
                  : 'موقوف في هذا المركز - اضغط للتفعيل'
              "
            >
              <span
                class="w-2 h-2 rounded-full"
                :class="member.is_active ? 'bg-success' : 'bg-text-muted'"
              ></span>
              <span>{{ member.is_active ? 'نشط' : 'موقوف' }}</span>
            </button>

            <!-- زر إزالة الموظف من المركز -->
            <button
              type="button"
              :disabled="isSaving"
              @click="removeStaffMember(member.user_id)"
              class="p-2 text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              title="إزالة الموظف من هذا المركز"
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
      </div>
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء وتراجع
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isLoadingInitial || isSaving">
        <span v-if="isSaving">جاري حفظ الطاقم...</span>
        <span v-else>حفظ طاقم المركز</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useMedicalCenterStore } from '@/modules/clinic/stores/medicalCenterStore'
import { useUserStore } from '@/stores/userStore'

import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  center: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const medicalCenterStore = useMedicalCenterStore()
const userStore = useUserStore()

const { users, loading: usersLoading } = storeToRefs(userStore)

// أدوار طاقم المركز المطابقة لـ CenterStaffRole Enum
const staffRoleOptions = [
  { label: 'مدير مركز صحي', value: 'center_admin' },
  { label: 'موظف استقبال', value: 'reception' },
  { label: 'فني معمل / أشعة', value: 'lab' },
]

const isLoadingInitial = ref(false)
const isSaving = ref(false)

const staffRows = ref([])
const selectedUserId = ref(null)
const newStaffRole = ref('reception')

const modalTitle = computed(() =>
  props.center?.name ? `إدارة طاقم: ${props.center.name}` : 'إدارة طاقم المركز الصحي',
)

const activeStaffCount = computed(
  () => staffRows.value.filter((member) => Boolean(member.is_active)).length,
)

// قائمة المستخدمين المتاحين للإضافة (تستبعد المضافين مسبقاً لمنع التكرار)
const availableUserOptions = computed(() => {
  const assignedIds = new Set(staffRows.value.map((member) => Number(member.user_id)))

  return (users.value || [])
    .filter((user) => !assignedIds.has(Number(user.id)))
    .map((user) => {
      const name = user.full_name || user.name || user.username || `مستخدم #${user.id}`
      const usernameSuffix = user.username ? ` (@${user.username})` : ''
      return {
        id: Number(user.id),
        full_name: name,
        username: user.username || '',
        phone: user.phone || '',
        email: user.email || '',
        user_status: user.status || 'active',
        displayLabel: `${name}${usernameSuffix}`,
      }
    })
})

const getInitials = (name) => {
  const clean = String(name || '').trim()
  if (!clean) return '؟'
  const parts = clean.split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2)
  return `${parts[0][0] || ''}${parts[1][0] || ''}`
}

const loadModalData = async () => {
  if (!props.center?.id) return

  isLoadingInitial.value = true
  selectedUserId.value = null
  newStaffRole.value = 'reception'

  try {
    await Promise.all([
      medicalCenterStore.fetchCenter(props.center.id),
      userStore.fetchUsers(1, { search: '', status: 'active', per_page: 200 }),
    ])

    staffRows.value = medicalCenterStore.currentCenterStaff.map((member) => ({
      user_id: Number(member.user_id),
      full_name: member.full_name || member.username || `مستخدم #${member.user_id}`,
      username: member.username || '',
      phone: member.phone || '',
      email: member.email || '',
      user_status: member.user_status || 'active',
      staff_role: member.staff_role || 'reception',
      is_active: member.is_active ?? true,
    }))
  } catch {
    toast.error(medicalCenterStore.error || 'فشل تحميل بيانات طاقم المركز الصحي.')
  } finally {
    isLoadingInitial.value = false
  }
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      loadModalData()
    }
  },
  { immediate: true },
)

const addStaffMember = () => {
  const targetId = Number(selectedUserId.value)
  if (!targetId) return

  const alreadyExists = staffRows.value.some((member) => Number(member.user_id) === targetId)
  if (alreadyExists) {
    toast.warning('هذا الموظف مضاف مسبقاً إلى طاقم المركز.')
    selectedUserId.value = null
    return
  }

  const userObj = (users.value || []).find((u) => Number(u.id) === targetId)
  if (!userObj) return

  staffRows.value.unshift({
    user_id: targetId,
    full_name: userObj.full_name || userObj.name || userObj.username || `مستخدم #${targetId}`,
    username: userObj.username || '',
    phone: userObj.phone || '',
    email: userObj.email || '',
    user_status: userObj.status || 'active',
    staff_role: newStaffRole.value || 'reception',
    is_active: true,
  })

  selectedUserId.value = null
}

const removeStaffMember = (userId) => {
  staffRows.value = staffRows.value.filter((member) => Number(member.user_id) !== Number(userId))
}

const close = () => {
  if (isSaving.value) return
  emit('update:modelValue', false)
}

const extractErrorMessage = (err) => {
  const validationErrors = err?.response?.data?.errors
  if (validationErrors && typeof validationErrors === 'object') {
    const firstFieldErrors = Object.values(validationErrors)[0]
    if (Array.isArray(firstFieldErrors) && firstFieldErrors[0]) {
      return firstFieldErrors[0]
    }
  }
  return (
    medicalCenterStore.error || err?.response?.data?.message || 'حدث خطأ أثناء حفظ طاقم المركز.'
  )
}

const submit = async () => {
  if (!props.center?.id) return

  const invalidRoleRow = staffRows.value.find((row) => !row.staff_role)
  if (invalidRoleRow) {
    return toast.error(`يرجى تحديد دور الموظف (${invalidRoleRow.full_name}) داخل المركز.`)
  }

  const payload = {
    staff: staffRows.value.map((row) => ({
      user_id: Number(row.user_id),
      staff_role: row.staff_role,
      is_active: Boolean(row.is_active),
    })),
  }

  isSaving.value = true
  try {
    await medicalCenterStore.syncCenterStaff(props.center.id, payload)
    toast.success('تم تحديث طاقم المركز الصحي بنجاح.')
    emit('update:modelValue', false)
    emit('saved')
  } catch (err) {
    toast.error(extractErrorMessage(err))
  } finally {
    isSaving.value = false
  }
}
</script>
