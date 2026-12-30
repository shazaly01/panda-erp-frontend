<!-- src/modules/hr/views/custodies/components/EmployeeAssignModal.vue -->
<!-- تسليم عدة أصناف لموظف واحد في مرة واحدة -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    :title="`تسليم عهد: ${employeeName}`"
    size="3xl"
    border-color="border-primary"
    :loading="isSaving"
  >
    <div class="space-y-4 text-right font-sans" dir="rtl">
      <AppInput
        id="assign-search"
        v-model="search"
        label="ابحث في مخزن العهد"
        placeholder="اسم العهدة أو الكود أو السيريال..."
      />

      <div class="rounded-xl border border-surface-border divide-y divide-surface-border max-h-56 overflow-y-auto">
        <p v-if="loading && !results.length" class="p-5 text-center text-xs text-text-muted">
          جاري البحث...
        </p>
        <p v-else-if="loadFailed" class="p-5 text-center text-xs font-bold text-danger">
          تعذر تحميل ما في المخزن. غيّر كلمة البحث للمحاولة مجدداً.
        </p>
        <p v-else-if="!results.length" class="p-5 text-center text-xs text-text-muted">
          لا يوجد في المخزن ما يطابق البحث.
        </p>

        <button
          v-for="row in results"
          :key="row.holding_id"
          type="button"
          :disabled="isPicked(row)"
          class="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-right text-xs transition-colors enabled:hover:bg-surface-ground/60 enabled:cursor-pointer disabled:opacity-50"
          @click="pick(row)"
        >
          <span>
            <span class="block text-sm font-bold text-text-primary">{{ row.name }}</span>
            <span class="text-[11px] text-text-muted">
              <span class="font-mono">{{ row.code }}</span>
              <span v-if="row.serial" class="font-mono"> • SN: {{ row.serial }}</span>
              • {{ row.condition_label }}
            </span>
          </span>
          <span class="font-bold text-text-secondary whitespace-nowrap">
            {{ isPicked(row) ? 'أُضيفت' : `المتاح ${row.available}` }}
          </span>
        </button>
      </div>

      <div v-if="lines.length" class="space-y-2">
        <h5 class="text-xs font-black text-text-primary">سيُسلَّم له</h5>
        <div
          v-for="line in lines"
          :key="line.holding_id"
          class="p-3 rounded-xl bg-surface-card border border-surface-border flex flex-wrap items-center justify-between gap-3"
        >
          <span class="text-sm font-bold text-text-primary">
            {{ line.name }}
            <span class="block text-[11px] font-normal text-text-muted">
              {{ line.serial ? `SN: ${line.serial}` : `المتاح ${line.available}` }}
            </span>
          </span>
          <div class="flex items-center gap-2">
            <AppInput
              v-if="line.available > 1"
              :id="`assign-quantity-${line.holding_id}`"
              v-model="line.quantity"
              type="number"
              input-class="w-24 text-center"
            />
            <button
              type="button"
              class="p-2 text-xs font-bold text-danger hover:bg-danger/10 rounded-lg cursor-pointer"
              @click="lines = lines.filter((other) => other !== line)"
            >
              حذف
            </button>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <AppInput id="assign-date" v-model="actionDate" label="تاريخ التسليم" type="date" />
        <AppInput id="assign-notes" v-model="notes" label="ملاحظات (اختياري)" />
      </div>
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" :disabled="isSaving" @click="close">إلغاء</AppButton>
      <AppButton size="sm" :disabled="isSaving || !lines.length" @click="submit">
        {{ isSaving ? 'جاري التسليم...' : 'تأكيد التسليم' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { useToast } from 'vue-toastification'
import custodyService from '@/modules/hr/services/custody.service'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppInput from '@/components/ui/AppInput.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  employeeId: { type: Number, required: true },
  employeeName: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const toast = useToast()
const custodyStore = useCustodyStore()

const search = ref('')
const results = ref([])
const loading = ref(false)
const loadFailed = ref(false)
const lines = ref([])
const actionDate = ref(new Date().toISOString().split('T')[0])
const notes = ref('')
const isSaving = ref(false)

// كل سطر جزء موجود في المخزن بحالة واحدة: الجديدة والمستعملة من نفس الصنف سطران
const toRows = (custodies) =>
  custodies.flatMap((custody) =>
    custody.holdings
      .filter((holding) => holding.status === 'available')
      .map((holding) => ({
        custody_id: custody.id,
        holding_id: holding.id,
        code: custody.code,
        name: custody.item_name,
        serial: custody.reference_number,
        condition_label: holding.condition_label,
        available: holding.quantity,
      })),
  )

let lastRequest = 0
const load = async () => {
  const request = ++lastRequest
  loading.value = true
  loadFailed.value = false
  try {
    const response = await custodyService.get({
      status: 'available',
      search: search.value.trim() || undefined,
      per_page: 30,
    })
    if (request === lastRequest) results.value = toRows(response.data?.data || [])
  } catch {
    if (request === lastRequest) {
      results.value = []
      loadFailed.value = true
    }
  } finally {
    if (request === lastRequest) loading.value = false
  }
}
load()

let debounceTimer = null
watch(search, () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(load, 300)
})
onBeforeUnmount(() => clearTimeout(debounceTimer))

const isPicked = (row) => lines.value.some((line) => line.holding_id === row.holding_id)
const pick = (row) => {
  if (!isPicked(row)) lines.value.push({ ...row, quantity: 1 })
}

const close = () => {
  if (isSaving.value) return
  emit('update:modelValue', false)
}

const submit = async () => {
  for (const line of lines.value) {
    const quantity = Number(line.quantity)
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > line.available) {
      return toast.error(`كمية «${line.name}» يجب أن تكون بين 1 و ${line.available}.`)
    }
  }

  isSaving.value = true
  try {
    await custodyStore.assignToEmployee(props.employeeId, {
      lines: lines.value.map((line) => ({
        custody_id: line.custody_id,
        holding_id: line.holding_id,
        quantity: Number(line.quantity),
      })),
      action_date: actionDate.value || null,
      notes: notes.value.trim() || null,
    })
    toast.success('تم تسليم العهد للموظف.')
    emit('update:modelValue', false)
    emit('saved')
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر تسليم العهد.')
  } finally {
    isSaving.value = false
  }
}
</script>
