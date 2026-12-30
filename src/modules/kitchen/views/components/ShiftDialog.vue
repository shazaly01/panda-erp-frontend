<!-- src/modules/kitchen/views/components/ShiftDialog.vue -->
<!-- تفاصيل وردية واحدة: ما استلمه الطباخ وما صرفه وما بقي والفرق، وتصحيح جردها أو طباخها -->
<template>
  <AppDialog
    :model-value="true"
    :title="shift ? `${shift.section.name} — ${shift.cook.name}` : 'تفاصيل الوردية'"
    size="6xl"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <p v-if="!shift" class="py-10 text-center text-text-muted">
      {{ loadError || 'جارٍ التحميل...' }}
    </p>

    <div v-else class="space-y-5" dir="rtl">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-text-secondary">
          من {{ dateTimeText(shift.opened_at) }}
          <template v-if="shift.closed_at">إلى {{ dateTimeText(shift.closed_at) }}</template>
          <span v-else class="font-bold text-success"> — مستلم الآن</span>
          <span v-if="shift.closed_by" class="text-text-muted"> · سجّله {{ shift.closed_by }}</span>
        </p>
        <p v-if="shift.closed_at" class="text-lg font-bold" :class="varianceClass(totalVariance)">
          {{ varianceText(totalVariance) }}
        </p>
      </div>
      <p v-if="shift.notes" class="text-sm text-text-secondary">ملاحظة: {{ shift.notes }}</p>

      <div v-if="isChangingCook" class="flex flex-wrap items-end gap-2">
        <div class="w-64">
          <AppDropdown
            id="shift-cook"
            v-model="cookId"
            label="الطباخ الصحيح"
            :options="cooks"
            placeholder="اختر الطباخ"
          />
        </div>
        <AppButton :disabled="saving || !cookId" @click="changeCook">حفظ</AppButton>
        <AppButton variant="secondary" :disabled="saving" @click="isChangingCook = false">
          تراجع
        </AppButton>
      </div>

      <AppTable :headers="headers" :items="rows" :row-clickable="false">
        <template #cell-product_name="{ item }">
          <span class="block font-bold text-text-primary">{{ item.product_name }}</span>
          <span class="text-xs text-text-muted">{{ item.unit_name }}</span>
        </template>
        <template #cell-opening="{ item }">
          <span class="text-text-secondary">{{ usedText(item.opening) }}</span>
          <span v-if="item.gap" class="block text-xs text-warning">
            {{ varianceText(item.gap, quantityText) }} قبل استلامه
          </span>
        </template>
        <template #cell-issued="{ item }">{{ usedText(item.issued) }}</template>
        <template #cell-consumed="{ item }">{{ usedText(item.consumed) }}</template>
        <template #cell-lost="{ item }">
          {{ usedText(item.waste + item.hospitality + item.returned) }}
        </template>
        <template #cell-expected="{ item }">
          <span class="font-bold text-text-primary">{{ quantityText(item.expected) }}</span>
        </template>
        <template #cell-counted="{ item }">
          <AppInput
            v-if="isCorrecting"
            :id="`correct-${item.product_id}`"
            v-model="counts[item.product_id]"
            class="w-28"
            type="number"
            min="0"
            step="any"
            placeholder="لم يُجرد"
          />
          <span v-else class="font-bold text-text-primary">{{ quantityText(item.counted) }}</span>
        </template>
        <template #cell-variance="{ item }">
          <span class="font-bold" :class="varianceClass(item.variance)">
            {{ varianceText(item.variance, quantityText) }}
          </span>
          <span v-if="item.variance_value" class="block text-xs text-text-muted">
            بقيمة {{ formatCurrency(Math.abs(item.variance_value)) }}
          </span>
          <span v-if="item.is_shared" class="block text-xs text-warning">
            مشترك مع من قبله (لم تُجرد عند الاستلام)
          </span>
        </template>
      </AppTable>
      <AppFieldError :message="generalError" />
    </div>

    <template v-if="shift && canCorrect" #footer>
      <template v-if="isCorrecting">
        <AppButton variant="secondary" :disabled="saving" @click="isCorrecting = false">
          تراجع
        </AppButton>
        <AppButton :disabled="saving || changedCounts.length === 0" @click="correct">
          {{ saving ? 'جارٍ الحفظ...' : 'حفظ التصحيح' }}
        </AppButton>
      </template>
      <AppButton v-else-if="shift.closed_at" variant="outline" @click="startCorrecting">
        تصحيح الجرد
      </AppButton>
      <AppButton v-else-if="!isChangingCook" variant="outline" @click="startChangingCook">
        تغيير الطباخ
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppTable from '@/components/ui/AppTable.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import { formatCurrency } from '@/utils/formatters'
import {
  dateTimeText,
  quantityText,
  usedText,
  varianceClass,
  varianceText,
} from '@/modules/kitchen/format'
import service from '@/modules/kitchen/services/kitchen.service'

const props = defineProps({
  shiftId: { type: Number, required: true },
})

const emit = defineEmits(['close', 'saved'])

const authStore = useAuthStore()
const toast = useToast()

const shift = ref(null)
const lines = ref([])
const loadError = ref('')
const saving = ref(false)
const isCorrecting = ref(false)
const counts = ref({})
const isChangingCook = ref(false)
const cooks = ref([])
const cookId = ref(null)
const { generalError, clearErrors, showErrors } = useFormErrors()

const canCorrect = computed(() => authStore.can('kitchen.shifts.correct'))

// الجرد والفرق لا معنى لهما قبل التسليم
const headers = computed(() => [
  { key: 'product_name', label: 'المادة' },
  { key: 'opening', label: 'استلم' },
  { key: 'issued', label: 'صُرف له' },
  { key: 'consumed', label: 'استهلاك المبيعات' },
  { key: 'lost', label: 'تالف وضيافة وإرجاع' },
  { key: 'expected', label: 'المتوقع' },
  ...(shift.value?.closed_at
    ? [
        { key: 'counted', label: 'الباقي' },
        { key: 'variance', label: 'الفرق' },
      ]
    : []),
])
const rows = computed(() => lines.value.map((line) => ({ ...line, id: line.product_id })))
const totalVariance = computed(
  () =>
    Math.round(lines.value.reduce((sum, line) => sum + (line.variance_value || 0), 0) * 100) / 100,
)

const show = (data) => {
  shift.value = data.shift
  lines.value = data.lines
}

onMounted(async () => {
  try {
    const { data } = await service.findShift(props.shiftId)
    show(data.data)
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل الوردية.')
  }
})

const startCorrecting = () => {
  clearErrors()
  counts.value = Object.fromEntries(
    lines.value.map((line) => [line.product_id, line.counted ?? '']),
  )
  isCorrecting.value = true
}
const changedCounts = computed(() =>
  lines.value
    .filter((line) => String(counts.value[line.product_id] ?? '') !== String(line.counted ?? ''))
    .map((line) => {
      const value = counts.value[line.product_id]
      return {
        product_id: line.product_id,
        product_unit_id: line.unit_id,
        quantity: value === '' ? null : Number(value),
      }
    }),
)

const run = async (request) => {
  clearErrors()
  saving.value = true
  try {
    const { data } = await request()
    toast.success(data.message)
    emit('saved')
    return data.data
  } catch (error) {
    showErrors(error)
    return null
  } finally {
    saving.value = false
  }
}

const correct = async () => {
  const result = await run(() => service.correctCounts(props.shiftId, changedCounts.value))
  if (!result) return
  show(result)
  isCorrecting.value = false
}

const startChangingCook = async () => {
  try {
    const { data } = await service.cooks({ is_active: 1, per_page: 200 })
    cooks.value = data.data.filter((cook) => cook.id !== shift.value.cook_id)
    isChangingCook.value = true
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل الطباخين.'))
  }
}
const changeCook = async () => {
  const result = await run(() => service.changeCook(props.shiftId, cookId.value))
  if (!result) return
  shift.value = { ...shift.value, cook_id: result.cook_id, cook: result.cook }
  isChangingCook.value = false
}
</script>
