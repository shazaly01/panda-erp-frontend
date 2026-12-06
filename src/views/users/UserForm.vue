<template>
  <form @submit.prevent="handleSubmit" class="space-y-6 text-right">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
      <AppInput
        id="user-full-name"
        label="الاسم الكامل *"
        v-model="form.full_name"
        placeholder="الاسم الثلاثي للموظف..."
        required
      />

      <AppInput
        id="user-phone"
        label="رقم الهاتف الأساسي *"
        v-model="form.phone"
        placeholder="0500000000..."
        required
      />

      <AppInput
        id="user-username"
        label="اسم المستخدم (اختياري)"
        v-model="form.username"
        placeholder="اسم الدخول للنظام..."
      />

      <AppInput
        id="user-email"
        label="البريد الإلكتروني"
        type="email"
        v-model="form.email"
        placeholder="example@domain.com"
      />

      <AppDropdown
        id="user-role"
        label="الدور / الصلاحية الوظيفية *"
        v-model="form.roles[0]"
        :options="roles"
        option-label="name"
        option-value="name"
        placeholder="اختر الصلاحية..."
        required
      />
    </div>

    <div class="bg-surface-ground/30 p-5 rounded-xl border border-surface-border space-y-4">
      <div
        class="border-b border-surface-border pb-2 flex items-center gap-2 text-primary font-bold text-sm"
      >
        إعدادات العمليات الافتراضية للربط المحاسبي والمخزني
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AppDropdown
          id="user-default-cc"
          label="الفرع / المركز"
          v-model="form.default_cost_center_id"
          :options="activeCostCenters"
          option-label="name"
          option-value="id"
          placeholder="اختر الفرع..."
          :show-clear="true"
        />

        <WarehouseDropdown
          id="user-default-warehouse"
          label="المستودع الافتراضي"
          v-model="form.default_warehouse_id"
        />

        <AppDropdown
          id="user-default-box"
          label="الخزينة الافتراضية"
          v-model="form.default_box_id"
          :options="boxes"
          option-label="name"
          option-value="id"
          placeholder="اختر الخزينة..."
          :show-clear="true"
        />

        <AppDropdown
          id="user-default-bank"
          label="البنك الافتراضي"
          v-model="form.default_bank_account_id"
          :options="formattedBankAccounts"
          option-label="displayName"
          option-value="id"
          placeholder="اختر البنك..."
          :show-clear="true"
        />

        <div class="md:col-span-2">
          <AppDropdown
            id="user-default-pos-terminal"
            label="نقطة البيع الافتراضية (شاشة الكاشير)"
            v-model="form.default_pos_terminal_id"
            :options="formattedPosTerminals"
            option-label="displayName"
            option-value="id"
            placeholder="اختر شاشة الكاشير (مطعم / سوبرماركت) أو اتركه فارغاً للاختيار عند الدخول..."
            :loading="terminalsLoading"
            :show-clear="true"
          />
          <p class="text-[11px] text-text-muted mt-1">
            تحديد نقطة البيع هنا يجعل الكاشير يدخل مباشرة إلى شاشته المحددة (مطعم أو سوبرماركت) دون
            تشتيت. اتركه فارغاً للمشرفين الذين يعملون على أكثر من نشاط.
          </p>
        </div>
      </div>

      <div class="pt-3 border-t border-surface-border/60 flex items-center justify-between gap-4">
        <div>
          <label
            for="user-stock-control"
            class="text-sm font-bold text-text-primary cursor-pointer"
          >
            تفعيل الرقابة المخزنية (منع البيع عند عدم توفر رصيد)
          </label>
          <p class="text-xs text-text-muted mt-0.5">
            عند التفعيل، يُقيّد المستخدم بتوفر الكمية في المستودع قبل ترحيل فواتير المبيعات.
          </p>
        </div>

        <input
          id="user-stock-control"
          type="checkbox"
          v-model="form.stock_control"
          class="w-5 h-5 rounded border-surface-border text-primary focus:ring-primary cursor-pointer"
        />
      </div>
    </div>

    <div class="mt-8 flex justify-end gap-3 border-t border-surface-border pt-4">
      <AppButton type="submit" :disabled="isSaving" class="px-10">
        {{ isSaving ? 'جاري حفظ البيانات...' : 'حفظ التغييرات الوظيفية' }}
      </AppButton>
    </div>
  </form>
</template>

<script setup>
import { ref, watch, onMounted, computed } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import WarehouseDropdown from '@/modules/inventory/forms/WarehouseDropdown.vue'

import { useRoleStore } from '@/stores/roleStore'
import { useCostCenterStore } from '@/modules/accounting/stores/costCenterStore'
import { useBoxStore } from '@/modules/accounting/stores/boxStore'
import { useBankAccountStore } from '@/modules/accounting/stores/bankAccountStore'
import { usePosTerminalStore } from '@/modules/sales/stores/posTerminalStore'

const props = defineProps({
  initialData: { type: Object, default: () => ({}) },
  isSaving: { type: Boolean, default: false },
})

const emit = defineEmits(['submit'])

const roleStore = useRoleStore()
const costCenterStore = useCostCenterStore()
const boxStore = useBoxStore()
const bankAccountStore = useBankAccountStore()
const posTerminalStore = usePosTerminalStore()

const roles = computed(() => roleStore.roles || [])
const activeCostCenters = computed(() => costCenterStore.activeCostCenters || [])
const boxes = computed(() => boxStore.boxes || [])
const formattedBankAccounts = computed(() =>
  (bankAccountStore.bankAccounts || []).map((b) => ({
    ...b,
    displayName: `${b.bank_name} - ${b.account_number}`,
  })),
)
const terminalsLoading = computed(() => posTerminalStore.loading)
const formattedPosTerminals = computed(() =>
  (posTerminalStore.terminals || [])
    .filter((t) => t.is_active !== false && t.is_active !== 0)
    .map((t) => {
      const modeLabel = t.ui_mode === 'touch_menu' ? 'مطعم / منيو لمس' : 'سوبرماركت / باركود'
      const codePrefix = t.code ? `[${t.code}] ` : ''
      return {
        ...t,
        displayName: `${codePrefix}${t.name} (${modeLabel})`,
      }
    }),
)

onMounted(async () => {
  const tasks = []
  if (roleStore.roles?.length === 0) tasks.push(roleStore.fetchRoles())
  if (costCenterStore.costCenters?.length === 0) tasks.push(costCenterStore.fetchCostCenters())
  if (boxStore.boxes?.length === 0) tasks.push(boxStore.fetchBoxes())
  if (bankAccountStore.bankAccounts?.length === 0) tasks.push(bankAccountStore.fetchBankAccounts())
  if (posTerminalStore.terminals?.length === 0) {
    tasks.push(posTerminalStore.fetchTerminals(1, { per_page: 200, is_active: 1 }))
  }
  await Promise.allSettled(tasks)
})

const form = ref({
  id: null,
  full_name: '',
  username: '',
  phone: '',
  email: '',
  roles: [],
  default_cost_center_id: null,
  default_warehouse_id: null,
  default_box_id: null,
  default_bank_account_id: null,
  default_pos_terminal_id: null,
  stock_control: true,
})

watch(
  () => props.initialData,
  (newData) => {
    if (newData && newData.id) {
      form.value = {
        id: newData.id,
        full_name: newData.full_name || '',
        username: newData.username || '',
        phone: newData.phone || '',
        email: newData.email || '',
        roles: newData.roles ? newData.roles.map((r) => r.name) : [],
        default_cost_center_id: newData.default_cost_center_id || null,
        default_warehouse_id: newData.default_warehouse_id || null,
        default_box_id: newData.default_box_id || null,
        default_bank_account_id: newData.default_bank_account_id || null,
        default_pos_terminal_id: newData.default_pos_terminal_id || null,
        stock_control:
          newData.stock_control !== undefined && newData.stock_control !== null
            ? Boolean(newData.stock_control)
            : true,
      }
    } else {
      form.value = {
        id: null,
        full_name: '',
        username: '',
        phone: '',
        email: '',
        roles: [],
        default_cost_center_id: null,
        default_warehouse_id: null,
        default_box_id: null,
        default_bank_account_id: null,
        default_pos_terminal_id: null,
        stock_control: true,
      }
    }
  },
  { immediate: true, deep: true },
)

const handleSubmit = () => {
  emit('submit', {
    ...form.value,
    default_warehouse_id: form.value.default_warehouse_id || null,
    default_pos_terminal_id: form.value.default_pos_terminal_id || null,
    stock_control: Boolean(form.value.stock_control),
  })
}
</script>
