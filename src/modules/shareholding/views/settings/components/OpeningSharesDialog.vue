<!-- src/modules/shareholding/views/settings/components/OpeningSharesDialog.vue -->
<!-- أسهم ما قبل النظام: لصق من Excel، ثم مراجعة، ثم حفظ دفعة واحدة -->
<template>
  <AppDialog
    :model-value="true"
    title="أسهم ما قبل النظام"
    size="5xl"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <div v-if="doneMessage" class="flex flex-col items-center gap-4 py-6 text-center" dir="rtl">
      <CheckCircleIcon class="h-14 w-14 text-success" />
      <p class="font-bold text-text-primary">{{ doneMessage }}</p>
      <AppButton @click="router.push({ name: 'ShareholdingMembers' })">عرض المساهمين</AppButton>
    </div>

    <!-- 1. اللصق -->
    <form v-else-if="!rows" id="opening-form" class="space-y-4" dir="rtl" @submit.prevent="review">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AppInput id="opening-date" v-model="asOf" type="date" label="الأرصدة حتى تاريخ" />
        <AppCurrencyInput
          id="opening-value"
          v-model="shareValue"
          label="قيمة السهم (لمن لا قيمة في صفه)"
        />
      </div>

      <div>
        <PartyPicker
          v-model:id="accountId"
          v-model:name="accountName"
          label="أين يظهر رأس مال المساهمين في الحسابات الآن؟"
          :types="['account']"
        />
        <p class="mt-1 text-xs text-text-muted">
          يُنقل المبلغ من هذا الحساب إلى حساب كل مساهم. اسأل المحاسب إذا لم تعرفه.
        </p>
      </div>

      <div>
        <p class="mb-2 text-sm font-bold text-text-primary">
          رتّب الأعمدة في Excel هكذا، ثم انسخ الصفوف والصقها هنا:
        </p>
        <div class="mb-2 flex flex-wrap gap-1.5">
          <AppBadge
            v-for="(column, index) in COLUMNS"
            :key="column"
            size="md"
            :variant="index < 2 ? 'primary' : 'neutral'"
          >
            {{ index + 1 }}. {{ column }}{{ index < 2 ? '' : ' (اختياري)' }}
          </AppBadge>
        </div>
        <AppTextarea id="opening-text" v-model="text" rows="8" placeholder="الصق هنا" />
        <p class="mt-1 text-xs text-text-muted">إذا تُرك «المدفوع» فارغاً فالأسهم مدفوعة كاملة.</p>
      </div>
      <AppFieldError :message="generalError" />
    </form>

    <!-- 2. المراجعة -->
    <div v-else class="space-y-4" dir="rtl">
      <p class="text-sm font-bold" :class="badRows.length ? 'text-danger' : 'text-text-primary'">
        <template v-if="badRows.length">
          عدد الصفوف التي فيها خطأ: {{ badRows.length }} من {{ rows.length }}. صححها في Excel ثم
          الصقها من جديد.
        </template>
        <template v-else>
          المساهمون: {{ rows.length }}، ولهم {{ sharesText(totals.shares) }} دفعوا فيها
          {{ formatCurrency(totals.paid) }}. راجعها ثم احفظ.
        </template>
      </p>
      <AppFieldError :message="generalError" />
      <AppTable :headers="HEADERS" :items="shownRows" :row-clickable="false">
        <template #cell-name="{ item }">
          <span class="font-bold text-text-primary">{{ item.member.name || '—' }}</span>
          <span v-if="item.error" class="block text-xs font-bold text-danger">
            {{ item.error }}
          </span>
        </template>
        <template #cell-shares="{ item }">{{ item.member.shares_count || '—' }}</template>
        <template #cell-value="{ item }">{{ formatCurrency(item.member.share_value) }}</template>
        <template #cell-paid="{ item }">{{ formatCurrency(item.member.paid_amount) }}</template>
        <template #cell-date="{ item }">
          {{ item.member.date ? formatDate(item.member.date) : '—' }}
        </template>
      </AppTable>
      <p
        v-if="badRows.length === 0 && rows.length > shownRows.length"
        class="text-center text-xs text-text-muted"
      >
        تظهر أول {{ shownRows.length }} من {{ rows.length }}، والمجموع أعلاه لكل الصفوف.
      </p>
    </div>

    <template v-if="!doneMessage" #footer>
      <template v-if="!rows">
        <AppButton variant="secondary" @click="$emit('close')">إلغاء</AppButton>
        <AppButton type="submit" form="opening-form" :disabled="!canReview">مراجعة</AppButton>
      </template>
      <template v-else>
        <AppButton variant="secondary" :disabled="saving" @click="rows = null">رجوع</AppButton>
        <AppButton :disabled="saving || badRows.length > 0" @click="save">
          {{ saving ? 'جارٍ الحفظ...' : 'حفظ الكل' }}
        </AppButton>
      </template>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CheckCircleIcon } from '@heroicons/vue/24/outline'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppTable from '@/components/ui/AppTable.vue'
import PartyPicker from '@/components/ui/PartyPicker.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { COLUMNS, parseOpeningShares } from '@/modules/shareholding/openingShares'
import { sharesText } from '@/modules/shareholding/shares'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { todayString } from '@/utils/dates'
import service from '@/modules/shareholding/services/shareholding.service'

const HEADERS = [
  { key: 'line', label: 'الصف' },
  { key: 'name', label: 'الاسم' },
  { key: 'shares', label: 'الأسهم' },
  { key: 'value', label: 'قيمة السهم' },
  { key: 'paid', label: 'المدفوع' },
  { key: 'date', label: 'عضو منذ' },
]
const MAX_SHOWN = 100

defineEmits(['close'])

const router = useRouter()
const asOf = ref(todayString())
const shareValue = ref(null)
const accountId = ref(null)
const accountName = ref('')
const text = ref('')
const rows = ref(null)
const saving = ref(false)
const doneMessage = ref('')
const { generalError, clearErrors, showErrors } = useFormErrors()

onMounted(async () => {
  try {
    const { data } = await service.summary()
    shareValue.value = data.data.shares.current_value
  } catch {
    // القيمة المقترحة فقط لا تتوفر لمن لا يرى الأرقام العامة، ويكتبها بنفسه
  }
})

const canReview = computed(
  () => asOf.value && Number(shareValue.value) > 0 && accountId.value && text.value.trim(),
)
const badRows = computed(() => rows.value.filter((row) => row.error))
const shownRows = computed(() =>
  (badRows.value.length ? badRows.value : rows.value)
    .slice(0, MAX_SHOWN)
    .map((row) => ({ ...row, id: row.line })),
)
const totals = computed(() => ({
  shares: rows.value.reduce((sum, row) => sum + row.member.shares_count, 0),
  paid: rows.value.reduce((sum, row) => sum + row.member.paid_amount, 0),
}))

const review = () => {
  clearErrors()
  const parsed = parseOpeningShares(text.value, {
    shareValue: Number(shareValue.value),
    asOf: asOf.value,
  })
  if (parsed.length > 2000) {
    generalError.value = 'أقصى عدد في المرة الواحدة 2000 صف. قسّمها على مرتين.'
    return
  }
  rows.value = parsed
}

// أخطاء الخادم تُكتب بجانب صفها
const placeRowErrors = (error) => {
  const serverErrors = error.response?.data?.errors || {}
  const others = {}
  Object.entries(serverErrors).forEach(([key, messages]) => {
    const match = key.match(/^members\.(\d+)/)
    if (match) rows.value[Number(match[1])].error = [].concat(messages)[0]
    else others[key] = messages
  })
  if (badRows.value.length === 0 || Object.keys(others).length > 0) {
    if (error.response?.data) error.response.data.errors = others
    showErrors(error)
  }
}

const save = async () => {
  if (saving.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.importOpening({
      as_of: asOf.value,
      offset_account_id: accountId.value,
      members: rows.value.map((row) => row.member),
    })
    doneMessage.value = data.message
  } catch (error) {
    placeRowErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
