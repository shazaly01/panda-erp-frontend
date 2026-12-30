<!-- src/modules/hr/views/custodies/components/CustodyFromIssueModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    @update:model-value="close"
    title="تسجيل عهدة من إذن صرف مخزني"
    size="3xl"
    border-color="border-info"
    :loading="isSubmitting"
  >
    <div class="space-y-4 text-right font-sans" dir="rtl">
      <div class="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200 dark:border-sky-500/30 text-xs text-sky-900 dark:text-sky-200">
        اختر إذن الصرف المخزني المؤكد لتسجيل بنوده بكمياتها في العهد دون خصم مزدوج، مع إمكانية إرجاعها لمخزن البضاعة مستقبلاً. اترك الموظف فارغاً لتبقى في مخزن العهد وتوزّعها لاحقاً.
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <AppDropdown
          id="issue-select"
          v-model="selectedIssueId"
          label="إذن الصرف المخزني (المُرحّل) *"
          :options="issuedList"
          option-label="display_label"
          option-value="id"
          placeholder="اختر إذن الصرف"
          :filter="true"
          :loading="issuesLoading"
          :disabled="!!preselectedIssue"
        />

        <AppDropdown
          id="issue-employee-id"
          v-model="form.employee_id"
          label="الموظف المستلم للعهدة (اختياري)"
          :options="employees"
          option-label="full_name"
          option-value="id"
          placeholder="في مخزن العهد، توزَّع لاحقاً"
          :filter="true"
          filter-placeholder="ابحث بالاسم..."
        />

        <AppDropdown
          id="issue-category-id"
          v-model="form.category_id"
          label="تصنيف العهدة"
          :options="categories"
          option-label="name"
          option-value="id"
          placeholder="اختر التصنيف (اختياري)"
          :show-clear="true"
        />

        <div class="grid grid-cols-2 gap-2.5">
          <AppInput
            id="issue-received-date"
            v-model="form.received_date"
            label="تاريخ الاستلام"
            type="date"
          />
          <AppDropdown
            id="issue-condition"
            v-model="form.condition"
            label="الحالة"
            :options="CUSTODY_CONDITION_OPTIONS"
            option-label="name"
            option-value="id"
          />
        </div>
      </div>

      <!-- معاينة واختيار بنود إذن الصرف -->
      <div v-if="issueDetails" class="rounded-xl border border-surface-border overflow-hidden">
        <div class="px-4 py-2.5 bg-surface-ground border-b border-surface-border flex justify-between items-center text-xs">
          <span class="font-bold text-text-primary">
            بنود الإذن ({{ issueDetails.items?.length || 0 }}) — المخزن: {{ issueDetails.warehouse?.name || '---' }}
          </span>
          <span class="text-text-muted">حدّد البنود المراد تسجيلها كعهدة</span>
        </div>

        <div v-if="issueDetailsLoading" class="p-6 text-center text-xs text-text-muted">
          جاري تحميل تفاصيل البنود...
        </div>

        <div v-else class="divide-y divide-surface-border max-h-56 overflow-y-auto bg-surface-section">
          <label
            v-for="item in issueDetails.items || []"
            :key="item.id"
            class="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-surface-ground/50 cursor-pointer text-xs"
          >
            <div class="flex items-center gap-2.5">
              <input
                type="checkbox"
                :value="item.id"
                v-model="form.item_ids"
                class="w-4 h-4 text-primary border-surface-border rounded focus:ring-primary"
              />
              <div>
                <p class="font-bold text-text-primary">{{ item.product?.name || `صنف #${item.product_id}` }}</p>
                <p v-if="item.serials?.length" class="text-[11px] font-mono text-sky-600 dark:text-sky-400">
                  سيريالات: {{ item.serials.map((s) => s.serial?.serial_number || s.serial_id).join(', ') }}
                </p>
              </div>
            </div>
            <div class="text-left font-mono">
              <span class="font-bold text-text-primary">الكمية: {{ Number(item.quantity) }}</span>
              <span class="block text-[11px] text-text-muted">التكلفة: {{ formatCurrency(item.unit_cost || 0) }}</span>
            </div>
          </label>
        </div>
      </div>

      <AppTextarea
        id="issue-custody-notes"
        v-model="form.notes"
        label="ملاحظات"
        placeholder="ملاحظات إضافية على التسليم..."
        :rows="2"
      />
    </div>

    <template #footer>
      <AppButton variant="secondary" size="sm" @click="close" :disabled="isSubmitting">
        إلغاء
      </AppButton>
      <AppButton size="sm" @click="submit" :disabled="isSubmitting || !selectedIssueId">
        <span v-if="isSubmitting">جاري التسجيل...</span>
        <span v-else>{{ form.employee_id ? 'تسجيل كعهدة موظف' : 'إدخال إلى مخزن العهد' }}</span>
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import purchaseIssueService from '@/modules/purchasing/services/purchaseIssue.service'
import { formatCurrency } from '@/utils/formatters'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import { CUSTODY_CONDITION_OPTIONS } from '../custodyConstants'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  preselectedIssue: { type: Object, default: null },
  categories: { type: Array, default: () => [] },
  employees: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'created'])

const toast = useToast()
const custodyStore = useCustodyStore()

const isSubmitting = ref(false)
const issuesLoading = ref(false)
const issueDetailsLoading = ref(false)
const rawIssues = ref([])
const selectedIssueId = ref(null)
const issueDetails = ref(null)

const todayStr = () => new Date().toISOString().split('T')[0]

const form = ref({
  employee_id: null,
  category_id: null,
  received_date: todayStr(),
  condition: 'new',
  item_ids: [],
  notes: '',
})

const issuedList = computed(() =>
  rawIssues.value.map((i) => ({
    ...i,
    display_label: `${i.issue_number || `#${i.id}`} — ${i.warehouse?.name || ''} (${i.issue_date || ''})`,
  })),
)

const loadIssuedList = async () => {
  issuesLoading.value = true
  try {
    const res = await purchaseIssueService.get({ status: 'issued', per_page: 50 })
    rawIssues.value = res.data?.data || []
  } catch (err) {
    console.error(err)
  } finally {
    issuesLoading.value = false
  }
}

watch(selectedIssueId, async (id) => {
  if (!id) {
    issueDetails.value = null
    form.value.item_ids = []
    return
  }
  issueDetailsLoading.value = true
  try {
    const res = await purchaseIssueService.find(id)
    issueDetails.value = res.data?.data || null
    form.value.item_ids = (issueDetails.value?.items || []).map((item) => item.id)
    if (issueDetails.value?.issue_date) {
      form.value.received_date = String(issueDetails.value.issue_date).substring(0, 10)
    }
  } catch (err) {
    toast.error('فشل جلب تفاصيل إذن الصرف.')
  } finally {
    issueDetailsLoading.value = false
  }
})

watch(
  () => props.modelValue,
  async (isOpen) => {
    if (!isOpen) return
    form.value = {
      employee_id: null,
      category_id: null,
      received_date: todayStr(),
      condition: 'new',
      item_ids: [],
      notes: '',
    }

    if (props.preselectedIssue) {
      rawIssues.value = [props.preselectedIssue]
      selectedIssueId.value = props.preselectedIssue.id
    } else {
      selectedIssueId.value = null
      issueDetails.value = null
      await loadIssuedList()
    }
  },
  { immediate: true },
)

const close = () => {
  if (isSubmitting.value) return
  emit('update:modelValue', false)
}

const submit = async () => {
  if (!selectedIssueId.value) return toast.error('يرجى اختيار إذن الصرف.')
  if (!form.value.item_ids.length) return toast.error('يرجى تحديد بند واحد على الأقل.')

  isSubmitting.value = true
  try {
    const created = await custodyStore.createFromPurchaseIssue({
      purchase_issue_id: selectedIssueId.value,
      employee_id: form.value.employee_id || null,
      category_id: form.value.category_id || null,
      received_date: form.value.received_date || todayStr(),
      condition: form.value.condition,
      item_ids: form.value.item_ids,
      notes: form.value.notes?.trim() || null,
    })

    const pieces = created.reduce((sum, custody) => sum + custody.quantity, 0)
    toast.success(`تم تسجيل عدد (${pieces}) قطعة عهدة بنجاح.`)
    emit('update:modelValue', false)
    emit('created', created)
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر تسجيل العهدة من إذن الصرف.')
  } finally {
    isSubmitting.value = false
  }
}
</script>
