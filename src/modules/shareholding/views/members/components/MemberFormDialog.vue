<!-- src/modules/shareholding/views/members/components/MemberFormDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    :title="member ? 'تعديل بيانات المساهم' : 'مساهم جديد'"
    size="lg"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <!-- بعد الإضافة: الخطوة التالية الطبيعية هي شراء الأسهم -->
    <div v-if="added" class="flex flex-col items-center gap-4 py-4 text-center" dir="rtl">
      <CheckCircleIcon class="h-14 w-14 text-success" />
      <div>
        <p class="text-base font-bold text-text-primary">تمت إضافة {{ added.name }}</p>
        <p class="mt-1 text-sm text-text-muted">رقم العضوية {{ added.member_number }}</p>
      </div>
      <div class="flex flex-wrap justify-center gap-3">
        <AppButton v-if="canBuy" @click="$emit('buy', added)">شراء أسهم الآن</AppButton>
        <AppButton variant="secondary" @click="$emit('close')">لاحقاً</AppButton>
      </div>
    </div>

    <form v-else id="member-form" class="space-y-4" dir="rtl" @submit.prevent="save">
      <AppSegmented v-model="form.type" :options="TYPES" />

      <div>
        <AppInput id="member-name" v-model="form.name" label="الاسم" />
        <AppFieldError :message="errors.name" />
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <AppInput id="member-phone" v-model="form.phone" label="الهاتف" dir="ltr" />
          <AppFieldError :message="errors.phone" />
        </div>
        <div>
          <AppInput
            id="member-national-id"
            v-model="form.national_id"
            :label="form.type === 'person' ? 'الرقم الوطني' : 'رقم التسجيل'"
            dir="ltr"
          />
          <AppFieldError :message="errors.national_id" />
        </div>
      </div>

      <div>
        <AppInput id="member-address" v-model="form.address" label="العنوان" />
        <AppFieldError :message="errors.address" />
      </div>

      <button
        v-if="!showMore"
        type="button"
        class="text-sm font-bold text-primary hover:underline"
        @click="showMore = true"
      >
        + بيانات إضافية (قرار القبول، ربط بموظف أو عميل)
      </button>

      <template v-else>
        <AppCheckbox id="member-founder" v-model="form.is_founder" label="من المؤسسين" />

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <AppInput id="member-ref" v-model="form.acceptance_ref" label="رقم قرار القبول" />
            <AppFieldError :message="errors.acceptance_ref" />
          </div>
          <div>
            <AppInput
              id="member-ref-date"
              v-model="form.acceptance_date"
              type="date"
              label="تاريخ القرار"
            />
            <AppFieldError :message="errors.acceptance_date" />
          </div>
        </div>

        <div>
          <AppInput
            id="member-email"
            v-model="form.email"
            type="email"
            label="البريد الإلكتروني"
            dir="ltr"
          />
          <AppFieldError :message="errors.email" />
        </div>

        <PartyPicker
          v-model:id="form.employee_id"
          v-model:name="names.employee"
          label="هو أيضاً موظف"
          :types="['employee']"
          :error="errors.employee_id"
        />
        <PartyPicker
          v-model:id="form.partner_id"
          v-model:name="names.partner"
          label="هو أيضاً عميل أو مورد"
          :types="['partner']"
          :error="errors.partner_id"
        />
        <p class="text-xs text-text-muted">الربط يُظهر ما عليه من ديون عند خروجه من العضوية.</p>

        <AppTextarea id="member-notes" v-model="form.notes" label="ملاحظات" rows="2" />
      </template>

      <AppFieldError :message="generalError" />
    </form>

    <template v-if="!added" #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="member-form" :disabled="saving || !form.name.trim()">
        {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from 'vue-toastification'
import { CheckCircleIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import PartyPicker from '@/components/ui/PartyPicker.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import service from '@/modules/shareholding/services/shareholding.service'

const TYPES = [
  { value: 'person', label: 'شخص' },
  { value: 'institution', label: 'جهة أو شركة' },
]

const TEXT_FIELDS = [
  'name',
  'phone',
  'national_id',
  'address',
  'acceptance_ref',
  'acceptance_date',
  'email',
  'notes',
]

const props = defineProps({
  member: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved', 'buy'])

const authStore = useAuthStore()
const toast = useToast()
const canBuy = authStore.can('shareholding.subscriptions.create')

const form = ref({
  type: props.member?.type || 'person',
  is_founder: props.member?.is_founder || false,
  employee_id: props.member?.employee_id || null,
  partner_id: props.member?.partner_id || null,
  ...Object.fromEntries(TEXT_FIELDS.map((field) => [field, props.member?.[field] || ''])),
})
const names = ref({
  employee: props.member?.employee_name || '',
  partner: props.member?.partner_name || '',
})
const showMore = ref(Boolean(props.member))
const saving = ref(false)
const added = ref(null)

const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  ...TEXT_FIELDS,
  'employee_id',
  'partner_id',
])

const save = async () => {
  if (saving.value) return

  clearErrors()
  saving.value = true
  try {
    const payload = Object.fromEntries(
      Object.entries(form.value).map(([key, value]) => [key, value === '' ? null : value]),
    )
    if (props.member) {
      const { data } = await service.updateMember(props.member.id, payload)
      toast.success(data.message)
      emit('saved', data.data)
      emit('close')
    } else {
      const { data } = await service.createMember(payload)
      added.value = data.data
      emit('saved', data.data)
    }
  } catch (error) {
    showErrors(error)
    // الخطأ قد يكون في حقل داخل البيانات الإضافية المطوية
    showMore.value = true
  } finally {
    saving.value = false
  }
}
</script>
