<!-- src/modules/hr/views/custodies/components/CustodyReceiveModal.vue -->
<!-- نافذة الاستلام الوحيدة: كل عهد موظف، أو صنف واحد ممن هو عندهم. لكل سطر نتيجته، ويُقسَّم إذا اختلفت -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="title"
    size="4xl"
    border-color="border-success"
    :loading="isSaving"
  >
    <div class="space-y-4 text-right font-sans" dir="rtl">
      <p v-if="custody && lines.length > 1" class="text-sm font-bold text-text-secondary">
        حدّد الموظف الذي تستلم منه.
      </p>

      <div class="space-y-2 max-h-[50vh] overflow-y-auto">
        <div
          v-for="line in lines"
          :key="line.holding_id"
          class="p-3 rounded-xl bg-surface-card border border-surface-border grid grid-cols-1 md:grid-cols-12 items-start gap-3"
          :class="{ 'opacity-60': !line.selected }"
        >
          <label
            class="md:col-span-5 md:min-h-[42px] flex items-center gap-2.5"
            :class="{ 'cursor-pointer': lines.length > 1 }"
          >
            <input
              v-if="lines.length > 1"
              :id="`receive-select-${line.holding_id}`"
              v-model="line.selected"
              type="checkbox"
              class="w-4 h-4 text-primary border-surface-border rounded focus:ring-primary"
            />
            <span class="text-sm font-bold text-text-primary">
              {{ line.name }}
              <span class="block text-[11px] font-normal text-text-muted">
                <span class="font-mono">{{ line.code }}</span>
                <span v-if="line.serial" class="font-mono"> • SN: {{ line.serial }}</span>
                <span v-if="line.received_date">
                  • استلمها في <span class="font-mono">{{ line.received_date }}</span>
                </span>
              </span>
            </span>
          </label>

          <div class="md:col-span-7 space-y-2">
            <div v-for="(part, index) in line.parts" :key="index" class="flex items-center gap-2">
              <div v-if="line.held > 1" class="w-16 md:w-24 shrink-0">
                <AppInput
                  :id="`receive-quantity-${line.holding_id}-${index}`"
                  :model-value="part.quantity"
                  @update:model-value="setQuantity(line, part, $event)"
                  type="number"
                  input-class="text-center"
                  :disabled="!line.selected"
                />
              </div>
              <span class="w-12 shrink-0 text-xs font-bold text-text-secondary whitespace-nowrap">
                {{ line.held === 1 ? 'قطعة' : index === 0 ? `من ${line.held}` : '' }}
              </span>
              <div class="flex-1 min-w-0">
                <AppDropdown
                  :id="`receive-outcome-${line.holding_id}-${index}`"
                  v-model="part.outcome"
                  :options="line.outcomes"
                  option-label="name"
                  option-value="id"
                  placeholder="اختر النتيجة"
                  :filter="false"
                  :show-clear="false"
                  :disabled="!line.selected"
                />
              </div>
              <button
                v-if="index > 0"
                type="button"
                class="w-7 h-7 shrink-0 rounded-lg text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                aria-label="حذف هذا الجزء"
                @click="removePart(line, index)"
              >
                ✕
              </button>
            </div>

            <button
              v-if="line.selected && canSplit(line)"
              type="button"
              class="text-xs font-bold text-primary hover:underline cursor-pointer"
              @click="split(line)"
            >
              + تقسيم (جزء منها نتيجته مختلفة)
            </button>
          </div>
        </div>
      </div>

      <p v-if="selectedLines.length && remaining > 0" class="text-xs font-bold text-warning">
        سيبقى {{ remaining }} قطعة لم تُستلم من هذه القائمة.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <AppInput id="receive-date" v-model="actionDate" label="تاريخ الاستلام" type="date" />
        <AppInput id="receive-notes" v-model="notes" label="ملاحظات (اختياري)" />
      </div>
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" :disabled="isSaving" @click="close">إلغاء</AppButton>
      <AppButton
        variant="success"
        size="sm"
        :disabled="isSaving || !selectedLines.length"
        @click="submit"
      >
        {{ isSaving ? 'جاري الاستلام...' : 'تأكيد الاستلام' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useToast } from 'vue-toastification'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppInput from '@/components/ui/AppInput.vue'
import { CUSTODY_RECEIVE_OUTCOMES, conditionAfterUse, getActionHoldings } from '../custodyConstants'

// إما موظف مع ما يُستلم منه (employeeId + holdings)، أو صنف واحد (custody) مع جزء محدد منه عند الحاجة (holdingId)
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  employeeId: { type: Number, default: null },
  employeeName: { type: String, default: '' },
  holdings: { type: Array, default: () => [] },
  custody: { type: Object, default: null },
  holdingId: { type: Number, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const custodyStore = useCustodyStore()

const isSaving = ref(false)
const actionDate = ref(new Date().toISOString().split('T')[0])
const notes = ref('')

const outcomesFor = (custody) => {
  if (!custody.can_return_to_warehouse || !custody.warehouse_id) return CUSTODY_RECEIVE_OUTCOMES
  // ما صُرف من مخزن البضاعة يمكن أن يرجع إليه
  const warehouseName = custody.warehouse_name || custody.warehouse?.name
  return [
    ...CUSTODY_RECEIVE_OUTCOMES,
    {
      id: 'returned_to_warehouse',
      name: `ترجع لمخزن البضاعة${warehouseName ? ` (${warehouseName})` : ''}`,
    },
  ]
}

const sources = props.custody
  ? getActionHoldings(props.custody, 'receive')
      .filter((holding) => !props.holdingId || holding.id === props.holdingId)
      .map((holding) => ({
        holding,
        custody: props.custody,
        name: holding.employee?.full_name || `موظف #${holding.employee_id}`,
      }))
  : props.holdings.map((holding) => ({
      holding,
      custody: holding.custody,
      name: holding.custody.item_name,
    }))

const lines = ref(
  sources.map(({ holding, custody, name }) => ({
    holding_id: holding.id,
    name,
    code: custody.code,
    serial: custody.reference_number,
    received_date: holding.received_date,
    condition: conditionAfterUse(holding.condition),
    held: holding.quantity,
    // صنف عند أكثر من موظف: يختار المستخدم بنفسه، فلا يُستلم من موظف آخر بالخطأ
    selected: !props.custody || sources.length === 1,
    parts: [{ quantity: holding.quantity, outcome: 'available' }],
    outcomes: outcomesFor(custody),
  })),
)

const title = computed(() => {
  if (!props.custody) return `استلام عهد: ${props.employeeName}`
  return sources.length === 1
    ? `استلام ${props.custody.item_name} من ${sources[0].name}`
    : `استلام ${props.custody.item_name}`
})

const receivedOf = (line) =>
  line.parts.reduce((sum, part) => sum + (Number(part.quantity) || 0), 0)

// --- التقسيم: 3 قطع، منها 2 سليمة وواحدة مفقودة ---
const biggestPart = (line) =>
  line.parts.reduce((big, part) => (Number(part.quantity) > Number(big.quantity) ? part : big))

const canSplit = (line) =>
  line.held > 1 && (receivedOf(line) < line.held || Number(biggestPart(line).quantity) > 1)

const split = (line) => {
  const free = line.held - receivedOf(line)
  if (free <= 0) {
    const donor = biggestPart(line)
    donor.quantity = Number(donor.quantity) - 1
  }
  // النتيجة تُترك للمستخدم، فلا يُحفظ الجزء المختلف «سليماً» بالخطأ
  line.parts.push({ quantity: Math.max(1, free), outcome: null })
}

// ما يُكتب في جزء يُخصم من الجزء الأول ما دامت الكمية كلها تُستلم
const setQuantity = (line, part, value) => {
  const wasAll = receivedOf(line) >= line.held
  part.quantity = value
  const first = line.parts[0]
  if (part === first || !wasAll) return
  const others = receivedOf(line) - (Number(first.quantity) || 0)
  first.quantity = Math.max(1, line.held - others)
}

const removePart = (line, index) => {
  const [removed] = line.parts.splice(index, 1)
  const first = line.parts[0]
  first.quantity = Math.min(
    line.held,
    (Number(first.quantity) || 0) + (Number(removed.quantity) || 0),
  )
}

const selectedLines = computed(() => lines.value.filter((line) => line.selected))
const remaining = computed(() =>
  lines.value.reduce((sum, line) => sum + line.held - (line.selected ? receivedOf(line) : 0), 0),
)

const close = () => {
  if (isSaving.value) return
  emit('update:modelValue', false)
}

const validationError = () => {
  for (const line of selectedLines.value) {
    for (const part of line.parts) {
      const quantity = Number(part.quantity)
      if (!Number.isInteger(quantity) || quantity < 1) {
        return `اكتب كمية صحيحة لـ«${line.name}»، واحداً على الأقل.`
      }
      if (!part.outcome) return `اختر النتيجة لكل جزء من «${line.name}».`
    }
    if (receivedOf(line) > line.held) {
      return `مجموع كميات «${line.name}» أكبر من الموجود (${line.held}).`
    }
  }
  return null
}

const submit = async () => {
  const problem = validationError()
  if (problem) return toast.error(problem)

  const payload = {
    lines: selectedLines.value.flatMap((line) =>
      line.parts.map((part) => ({
        holding_id: line.holding_id,
        quantity: Number(part.quantity),
        outcome: part.outcome,
        condition: line.condition,
      })),
    ),
    action_date: actionDate.value || null,
    notes: notes.value.trim() || null,
  }

  isSaving.value = true
  try {
    if (props.custody) await custodyStore.receiveCustody(props.custody.id, payload)
    else await custodyStore.receiveFromEmployee(props.employeeId, payload)
    toast.success('تم الاستلام.')
    emit('update:modelValue', false)
    emit('saved')
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر الاستلام.')
  } finally {
    isSaving.value = false
  }
}
</script>
