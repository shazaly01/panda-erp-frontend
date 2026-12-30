<!-- src/modules/kitchen/views/components/HandoverDialog.vue -->
<!-- الاستلام والتسليم والجرد وإنهاء العمل: عدّ الباقي ثم اختيار من يستلم -->
<template>
  <AppDialog
    :model-value="true"
    :title="title"
    size="2xl"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <form id="handover-form" class="space-y-5" dir="rtl" @submit.prevent="save">
      <div v-if="!countOnly" class="space-y-3">
        <AppSegmented v-if="openShift" v-model="next" :options="NEXT_OPTIONS" />
        <div v-if="next === 'cook'">
          <AppDropdown
            id="handover-cook"
            v-model="cookId"
            label="من يستلم؟"
            :options="cooks"
            placeholder="اختر الطباخ"
          />
          <AppFieldError :message="errors.cook_id" />
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-text-primary">
          {{ openShift ? `الباقي عند ${openShift.cook?.name}` : 'الموجود في القسم الآن' }}
        </p>
        <p class="text-xs text-text-muted">
          {{
            openShift
              ? 'اكتب صفراً لما نفد، واترك ما لم تعدّه فارغاً.'
              : 'اختياري. اتركه فارغاً ليستلم الباقي المسجّل من آخر تسليم.'
          }}
        </p>
      </div>

      <p v-if="loading" class="py-6 text-center text-sm text-text-muted">جارٍ التحميل...</p>
      <p v-else-if="rows.length === 0" class="py-4 text-center text-sm text-text-muted">
        لا توجد مواد في القسم بعد. تظهر هنا بعد أول صرف له.
      </p>
      <div v-else class="space-y-2" @keydown.enter="focusNext">
        <div
          v-for="row in visibleRows"
          :key="row.product_id"
          class="grid grid-cols-1 items-center gap-2 rounded-lg border border-surface-border bg-surface-ground px-3 py-2 sm:grid-cols-[1fr_8rem_8rem]"
        >
          <div>
            <span class="text-sm font-bold text-text-primary">{{ row.product_name }}</span>
            <span v-if="row.is_required && openShift" class="text-danger"> *</span>
            <p v-if="row.expected !== null" class="text-xs text-text-muted">
              المتوقع {{ quantityText(expectedIn(row), unitName(row)) }}
            </p>
          </div>
          <AppInput
            :id="`count-${row.product_id}`"
            v-model="row.quantity"
            type="number"
            min="0"
            step="any"
            placeholder="الكمية"
            input-class="count-input"
          />
          <AppDropdown
            v-if="row.units.length > 1"
            :id="`count-unit-${row.product_id}`"
            v-model="row.unit_id"
            :options="row.units"
            :filter="false"
            :show-clear="false"
          />
          <span v-else class="text-sm text-text-secondary">{{ unitName(row) }}</span>
        </div>
        <button
          v-if="hiddenCount > 0"
          type="button"
          class="text-sm font-bold text-primary hover:underline"
          @click="showAll = true"
        >
          + مواد أخرى ({{ hiddenCount }})
        </button>
      </div>
      <AppFieldError :message="errors.counts" />

      <AppInput id="handover-notes" v-model="notes" label="ملاحظة (اختياري)" />
      <AppFieldError :message="generalError" />
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="handover-form" :disabled="saving || loading || !canSave">
        {{ saving ? 'جارٍ الحفظ...' : saveLabel }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { quantityText } from '@/modules/kitchen/format'
import service from '@/modules/kitchen/services/kitchen.service'

const NEXT_OPTIONS = [
  { value: 'cook', label: 'يستلم طباخ آخر' },
  { value: 'none', label: 'انتهى العمل اليوم' },
]

const props = defineProps({
  section: { type: Object, required: true },
  countOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const openShift = props.section.open_shift

const next = ref('cook')
const cookId = ref(null)
const allCooks = ref([])
const rows = ref([])
const showAll = ref(false)
const notes = ref('')
const loading = ref(true)
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(['cook_id', 'counts'])

const title = computed(() => {
  if (props.countOnly) return `جرد قسم ${props.section.name}`
  return `${openShift ? 'تسليم' : 'استلام'} قسم ${props.section.name}`
})
const saveLabel = computed(() => {
  if (props.countOnly) return 'حفظ الجرد'
  if (!openShift) return 'استلام'
  return next.value === 'none' ? 'إنهاء العمل' : 'تسليم'
})

// طباخو القسم أولاً، ومن يستلم الآن ليس خياراً لأن جرده له زر مستقل
const cooks = computed(() =>
  allCooks.value
    .filter((cook) => cook.id !== openShift?.cook_id)
    .sort(
      (a, b) =>
        Number(b.section_id === props.section.id) - Number(a.section_id === props.section.id),
    ),
)

// المواد المهمة وحدها ظاهرة إن حُددت، والباقي بضغطة
const requiredRows = computed(() => rows.value.filter((row) => row.is_required))
const visibleRows = computed(() =>
  showAll.value || requiredRows.value.length === 0 ? rows.value : requiredRows.value,
)
const hiddenCount = computed(() => rows.value.length - visibleRows.value.length)

const unitOf = (row, id) => row.units.find((unit) => unit.id === id)
const unitName = (row) => unitOf(row, row.unit_id)?.name || ''
const expectedIn = (row) =>
  (row.expected * (unitOf(row, row.default_unit_id)?.factor || 1)) /
  (unitOf(row, row.unit_id)?.factor || 1)

onMounted(async () => {
  try {
    const [sheet, cookList] = await Promise.all([
      service.countSheet(props.section.id),
      props.countOnly ? null : service.cooks({ is_active: 1, per_page: 200 }),
    ])
    rows.value = sheet.data.data.map((row) => ({
      ...row,
      default_unit_id: row.unit_id,
      quantity: '',
    }))
    allCooks.value = cookList?.data.data || []
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل مواد القسم.'))
    emit('close')
  } finally {
    loading.value = false
  }
})

// Enter ينتقل للمادة التالية بدل حفظ جرد ناقص
const focusNext = (event) => {
  if (!event.target.classList.contains('count-input')) return
  event.preventDefault()
  const inputs = [...event.currentTarget.querySelectorAll('.count-input')]
  inputs[inputs.indexOf(event.target) + 1]?.focus()
}

const receiverId = computed(() => {
  if (props.countOnly) return openShift.cook_id
  return next.value === 'cook' ? cookId.value : null
})
const canSave = computed(() =>
  openShift && next.value === 'none' ? true : Boolean(receiverId.value),
)

const save = async () => {
  if (saving.value || !canSave.value) return

  clearErrors()
  saving.value = true
  try {
    const { data } = await service.handover(props.section.id, {
      cook_id: receiverId.value,
      notes: notes.value.trim() || null,
      counts: rows.value
        .filter((row) => row.quantity !== '')
        .map((row) => ({
          product_id: row.product_id,
          product_unit_id: row.unit_id,
          quantity: Number(row.quantity),
        })),
    })
    toast.success(data.message)
    emit('close')
    emit('saved', data.data)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
