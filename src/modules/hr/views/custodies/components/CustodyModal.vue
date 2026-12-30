<!-- src/modules/hr/views/custodies/components/CustodyModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="isEditMode ? 'تعديل بيانات العهدة' : 'إضافة عهدة إلى المخزن'"
    size="2xl"
    border-color="border-primary"
    :loading="isSaving"
  >
    <div class="space-y-4 text-right font-sans" dir="rtl">
      <!-- الأساسيات: الاسم والكمية -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div class="md:col-span-2">
          <AppInput
            id="custody-item-name"
            v-model="form.item_name"
            label="اسم العهدة *"
            placeholder="مثال: تيشيرت، أنبوبة غاز، لابتوب Dell"
            required
          />
        </div>

        <AppInput
          v-if="!isEditMode && !hasSerials"
          id="custody-quantity"
          v-model="form.quantity"
          label="الكمية *"
          type="number"
          placeholder="1"
        />
        <div v-else-if="!isEditMode" class="flex flex-col justify-end">
          <div
            class="h-[42px] rounded-lg border border-surface-border bg-surface-ground/60 px-3 flex items-center text-sm font-bold text-text-primary"
          >
            الكمية: {{ serialNumbers.length }}
          </div>
        </div>
        <div v-else class="flex flex-col justify-end">
          <div
            class="h-[42px] rounded-lg border border-surface-border bg-surface-ground/60 px-3 flex items-center text-sm font-bold text-text-primary"
          >
            الكمية: {{ custodyToEdit.quantity }}
          </div>
        </div>
      </div>

      <!-- الصنف مسجل من قبل: زيادة كميته بدل تكراره. تنبيه لا يمنع الإضافة -->
      <div
        v-if="similarCustodies.length"
        class="p-3 rounded-xl bg-warning/10 border border-warning/30 space-y-2 text-xs"
      >
        <p class="font-bold text-text-primary">هذا الصنف مسجل من قبل. هل تريد زيادة كميته؟</p>
        <div
          v-for="custody in similarCustodies"
          :key="custody.id"
          class="flex flex-wrap justify-between items-center gap-2"
        >
          <span class="text-text-secondary">
            <strong class="text-text-primary">{{ custody.item_name }}</strong>
            <span class="font-mono mx-1">{{ custody.code }}</span>
            — الكمية {{ custody.quantity }}، في المخزن {{ custody.quantities.available }}
          </span>
          <AppButton v-if="canUpdate" variant="outline" size="sm" @click="addToExisting(custody)">
            زيادة كميته
          </AppButton>
        </div>
      </div>

      <!-- الأجهزة المتشابهة: رقم لكل قطعة -->
      <div v-if="!isEditMode" class="space-y-2.5">
        <AppCheckbox
          id="custody-has-serials"
          v-model="hasSerials"
          label="لكل قطعة رقم تسلسلي (لابتوب، تليفون، جهاز...)"
        />
        <AppTextarea
          v-if="hasSerials"
          id="custody-serials"
          v-model="form.serials"
          label="اكتب الأرقام، كل رقم في سطر"
          placeholder="SN-001"
          dir="ltr"
          :rows="4"
        />
      </div>

      <!-- قسم التسليم الفوري -->
      <div
        v-if="!isEditMode"
        class="p-3.5 rounded-xl bg-surface-card border border-surface-border space-y-3"
      >
        <AppCheckbox
          id="custody-assign-now"
          v-model="assignNow"
          label="تسليمها لموظف الآن (بدونه تبقى في المخزن جاهزة للتسليم)"
        />

        <div v-if="assignNow" class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <AppDropdown
            id="custody-employee-id"
            v-model="form.employee_id"
            label="الموظف المستلم *"
            :options="employees"
            option-label="full_name"
            option-value="id"
            placeholder="اختر الموظف"
            :filter="true"
            filter-placeholder="ابحث بالاسم..."
          />

          <AppInput
            v-if="!hasSerials && quantity > 1"
            id="custody-assign-quantity"
            v-model="form.assign_quantity"
            :label="`الكمية المسلّمة له (من ${quantity})`"
            type="number"
            :placeholder="String(quantity)"
          />

          <AppInput
            id="custody-received-date"
            v-model="form.received_date"
            label="تاريخ الاستلام"
            type="date"
          />

          <AppInput
            id="custody-assign-notes"
            v-model="form.assign_notes"
            label="ملاحظات التسليم (اختياري)"
            placeholder="مثال: مع الشاحن والحقيبة"
          />
        </div>
      </div>

      <!-- تفاصيل إضافية اختيارية -->
      <button
        type="button"
        class="text-xs font-bold text-primary hover:underline cursor-pointer"
        :aria-expanded="showDetails"
        @click="showDetails = !showDetails"
      >
        {{ showDetails ? '− إخفاء التفاصيل الإضافية' : '+ تفاصيل إضافية (التصنيف، القيمة، الماركة...)' }}
      </button>

      <div v-if="showDetails" class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <AppDropdown
          id="custody-category"
          v-model="form.category_id"
          label="التصنيف"
          :options="categories"
          option-label="name"
          option-value="id"
          placeholder="اختر التصنيف (اختياري)"
          :show-clear="true"
        />

        <AppCurrencyInput
          id="custody-estimated-value"
          v-model="form.estimated_value"
          label="قيمة القطعة الواحدة"
          placeholder="0"
        />

        <AppInput
          id="custody-brand"
          v-model="form.brand"
          label="الماركة / الشركة المصنعة"
          placeholder="مثال: Dell, Bosch, Toyota"
        />

        <AppInput
          id="custody-model"
          v-model="form.model"
          label="الموديل"
          placeholder="مثال: 5540 أو GSR-180"
        />

        <AppInput
          v-if="isEditMode && custodyToEdit.quantity === 1"
          id="custody-reference"
          v-model="form.reference_number"
          label="الرقم التسلسلي / رقم اللوحة"
          placeholder="Serial Number / Plate"
          dir="ltr"
        />

        <AppInput
          id="custody-purchase-date"
          v-model="form.purchase_date"
          label="تاريخ الشراء"
          type="date"
        />

        <AppDropdown
          v-if="canEditCondition"
          id="custody-condition"
          v-model="form.condition"
          label="حالتها"
          :options="CUSTODY_CONDITION_OPTIONS"
          option-label="name"
          option-value="id"
          placeholder="اختر الحالة"
          :show-clear="false"
        />

        <div class="md:col-span-2">
          <AppTextarea
            id="custody-notes"
            v-model="form.notes"
            label="ملاحظات عامة"
            placeholder="أي تفاصيل أو مواصفات إضافية..."
            :rows="2"
          />
        </div>
      </div>
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSaving">
        إلغاء
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSaving">
        <span v-if="isSaving">جاري الحفظ...</span>
        <span v-else>{{
          isEditMode ? 'حفظ التعديلات' : assignNow ? 'إضافة وتسليم للموظف' : 'إضافة إلى المخزن'
        }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import { CUSTODY_CONDITION_OPTIONS } from '../custodyConstants'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  custodyToEdit: { type: Object, default: null },
  categories: { type: Array, default: () => [] },
  employees: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'saved', 'add-quantity'])

const toast = useToast()
const authStore = useAuthStore()
const custodyStore = useCustodyStore()
const canUpdate = computed(
  () => authStore.can('hr.custodies.update') || authStore.can('hr.custodies.manage'),
)

const isSaving = ref(false)
const assignNow = ref(false)
const hasSerials = ref(false)
const showDetails = ref(false)
const isEditMode = computed(() => !!props.custodyToEdit)

const todayStr = () => new Date().toISOString().split('T')[0]

const defaultForm = () => ({
  item_name: '',
  quantity: 1,
  serials: '',
  category_id: null,
  brand: '',
  model: '',
  reference_number: '',
  purchase_date: '',
  estimated_value: '',
  condition: 'new',
  employee_id: null,
  assign_quantity: '',
  received_date: todayStr(),
  assign_notes: '',
  notes: '',
})

const form = ref(defaultForm())

const quantity = computed(() => Number(form.value.quantity) || 0)
const serialNumbers = computed(() =>
  form.value.serials
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean),
)

// الكمية الموزعة لها أكثر من حالة، فتتغير بالحركات لا من هنا
const canEditCondition = computed(
  () => !isEditMode.value || (props.custodyToEdit?.holdings || []).length === 1,
)

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen) return
    hasSerials.value = false
    assignNow.value = false
    showDetails.value = isEditMode.value
    form.value = defaultForm()

    if (isEditMode.value) {
      const c = props.custodyToEdit
      form.value = {
        ...form.value,
        item_name: c.item_name || '',
        category_id: c.category_id || null,
        brand: c.brand || '',
        model: c.model || '',
        reference_number: c.reference_number || '',
        purchase_date: c.purchase_date || '',
        estimated_value: c.estimated_value ?? '',
        condition: c.condition || 'good',
        notes: c.notes || '',
      }
    }
  },
  { immediate: true },
)

// --- تنبيه الصنف المكرر ---
const similarCustodies = ref([])

let searchTimer = null
watch([() => form.value.item_name, hasSerials], () => {
  clearTimeout(searchTimer)
  similarCustodies.value = []
  const typed = form.value.item_name.trim()
  // القطع ذات الأرقام التسلسلية لا تُزاد كميتها، فكل رقم عهدة مستقلة
  if (isEditMode.value || hasSerials.value || typed.length < 3) return

  searchTimer = setTimeout(async () => {
    try {
      const found = await custodyStore.fetchSimilarCustodies(typed)
      if (typed !== form.value.item_name.trim() || hasSerials.value) return
      similarCustodies.value = found
    } catch {
      // التنبيه مساعدة فقط، وفشله لا يعطل الإضافة
    }
  }, 400)
})
onUnmounted(() => clearTimeout(searchTimer))

const addToExisting = (custody) => {
  emit('update:modelValue', false)
  emit('add-quantity', { custody, quantity: quantity.value > 1 ? quantity.value : null })
}

const close = () => {
  if (isSaving.value) return
  emit('update:modelValue', false)
}

const validationError = () => {
  if (!form.value.item_name?.trim()) return 'اسم العهدة مطلوب.'
  if (isEditMode.value) return null

  if (hasSerials.value) {
    if (!serialNumbers.value.length) return 'اكتب رقماً تسلسلياً واحداً على الأقل.'
    if (new Set(serialNumbers.value).size !== serialNumbers.value.length) {
      return 'يوجد رقم تسلسلي مكرر في القائمة.'
    }
  } else if (!Number.isInteger(quantity.value) || quantity.value < 1) {
    return 'الكمية يجب أن تكون رقماً صحيحاً، واحداً على الأقل.'
  }

  if (!assignNow.value) return null
  if (!form.value.employee_id) return 'اختر الموظف المستلم أو ألغِ التسليم الآن.'

  const assigned = Number(form.value.assign_quantity || quantity.value)
  if (!hasSerials.value && (!Number.isInteger(assigned) || assigned < 1 || assigned > quantity.value)) {
    return `الكمية المسلّمة يجب أن تكون بين 1 و ${quantity.value}.`
  }
  return null
}

const submit = async () => {
  const problem = validationError()
  if (problem) return toast.error(problem)

  isSaving.value = true
  try {
    const payload = {
      item_name: form.value.item_name.trim(),
      category_id: form.value.category_id || null,
      brand: form.value.brand?.trim() || null,
      model: form.value.model?.trim() || null,
      purchase_date: form.value.purchase_date || null,
      estimated_value: form.value.estimated_value === '' ? 0 : Number(form.value.estimated_value),
      notes: form.value.notes?.trim() || null,
    }
    if (canEditCondition.value) payload.condition = form.value.condition || 'good'

    if (isEditMode.value) {
      if (props.custodyToEdit.quantity === 1) {
        payload.reference_number = form.value.reference_number?.trim() || null
      }
      await custodyStore.updateCustody(props.custodyToEdit.id, payload)
      toast.success('تم تحديث بيانات العهدة بنجاح.')
    } else {
      if (hasSerials.value) payload.serial_numbers = serialNumbers.value
      else payload.quantity = quantity.value

      if (assignNow.value) {
        payload.employee_id = form.value.employee_id
        payload.received_date = form.value.received_date || todayStr()
        payload.assign_notes = form.value.assign_notes?.trim() || null
        if (!hasSerials.value) {
          payload.assign_quantity = Number(form.value.assign_quantity || quantity.value)
        }
      }
      await custodyStore.createCustody(payload)
      toast.success(assignNow.value ? 'تم إضافة العهدة وتسليمها بنجاح.' : 'تم إضافة العهدة إلى المخزن.')
    }

    emit('update:modelValue', false)
    emit('saved')
  } catch (err) {
    toast.error(err.response?.data?.message || 'حدث خطأ أثناء حفظ العهدة.')
  } finally {
    isSaving.value = false
  }
}
</script>
