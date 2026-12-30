<!-- src/modules/hr/views/appraisals/AppraisalPolicyPage.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-3xl space-y-5 pb-12">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">إعداد تقييم الأداء</h1>
        <p class="mt-1 text-sm text-text-muted">
          درجة الموظف من 100 كل شهر. أغلق أي جزء لا تستخدمه شركتك.
        </p>
      </div>

      <p v-if="loading" class="py-12 text-center text-text-muted">جارٍ التحميل...</p>
      <AppCard v-else-if="loadError">
        <div class="space-y-3 text-center">
          <p class="text-sm font-bold text-danger">{{ loadError }}</p>
          <AppButton variant="outline" size="sm" @click="load">إعادة المحاولة</AppButton>
        </div>
      </AppCard>

      <form v-else class="space-y-5" @submit.prevent="save">
        <!-- المشرف -->
        <AppCard>
          <div class="space-y-4">
            <PolicyPartHeader
              id="supervisor"
              v-model:weight="form.supervisor_weight"
              label="المشرف المباشر"
              hint="مشرف القسم يقيّم فريقه"
              @toggle="togglePart('supervisor_weight', $event)"
            />
            <AppSegmented
              v-if="form.supervisor_weight > 0"
              v-model="form.supervisor_frequency"
              :options="FREQUENCIES"
            />
            <AppFieldError :message="errors.supervisor_weight" />
          </div>
        </AppCard>

        <!-- النظام -->
        <AppCard>
          <div class="space-y-4">
            <PolicyPartHeader
              id="system"
              v-model:weight="form.system_weight"
              label="النظام"
              hint="تُحسب وحدها: تبدأ الدرجة كاملة ثم يُخصم منها"
              @toggle="togglePart('system_weight', $event)"
            />
            <template v-if="form.system_weight > 0">
              <div class="space-y-3">
                <AppCheckbox
                  id="uses-attendance"
                  v-model="form.uses_attendance"
                  label="الحضور والغياب"
                />
                <div v-if="form.uses_attendance" class="grid grid-cols-2 gap-3">
                  <div v-for="field in ATTENDANCE_FIELDS" :key="field.key">
                    <AppInput
                      :id="field.key"
                      v-model="form[field.key]"
                      type="number"
                      :label="field.label"
                    />
                    <AppFieldError :message="errors[field.key]" />
                  </div>
                </div>
              </div>
              <div class="space-y-3">
                <AppCheckbox
                  id="uses-penalties"
                  v-model="form.uses_penalties"
                  label="المخالفات والجزاءات المعتمدة"
                />
                <template v-if="form.uses_penalties">
                  <div class="grid grid-cols-2 gap-3">
                    <div v-for="field in PENALTY_FIELDS" :key="field.key">
                      <AppInput
                        :id="field.key"
                        v-model="form[field.key]"
                        type="number"
                        :label="field.label"
                      />
                      <AppFieldError :message="errors[field.key]" />
                    </div>
                  </div>
                  <p v-if="form.uses_attendance" class="text-xs text-text-muted">
                    الجزاء الناتج عن تأخير أو غياب لا يُخصم مرة ثانية.
                  </p>
                </template>
              </div>
            </template>
            <AppFieldError :message="errors.system_weight" />
          </div>
        </AppCard>

        <!-- المدير -->
        <AppCard>
          <div class="space-y-4">
            <PolicyPartHeader
              id="manager"
              v-model:weight="form.manager_weight"
              label="المدير"
              hint="يقيّم مرة كل شهر على هذه النقاط"
              @toggle="togglePart('manager_weight', $event)"
            />
            <template v-if="form.manager_weight > 0">
              <div v-for="(point, index) in form.manager_points" :key="index">
                <div class="flex items-center gap-2">
                  <AppInput
                    :id="`manager-point-${index}`"
                    v-model="form.manager_points[index]"
                    class="flex-1"
                    placeholder="اسم النقطة"
                  />
                  <button
                    v-if="form.manager_points.length > 1"
                    type="button"
                    class="min-h-[42px] px-2 text-xs font-bold text-danger"
                    :aria-label="`حذف النقطة ${index + 1}`"
                    @click="form.manager_points.splice(index, 1)"
                  >
                    حذف
                  </button>
                </div>
                <AppFieldError :message="errors[`manager_points.${index}`]" />
              </div>
              <AppButton
                v-if="form.manager_points.length < MAX_POINTS"
                type="button"
                variant="outline"
                size="sm"
                @click="form.manager_points.push('')"
              >
                إضافة نقطة
              </AppButton>
            </template>
            <AppFieldError :message="errors.manager_weight" />
          </div>
        </AppCard>

        <div
          class="sticky bottom-0 z-10 space-y-2 rounded-xl border border-surface-border bg-surface-section p-3 shadow-lg"
        >
          <AppFieldError :message="generalError" />
          <div class="flex items-center justify-between gap-3">
            <p class="text-sm font-bold" :class="total === 100 ? 'text-success' : 'text-danger'">
              المجموع {{ total }} من 100
            </p>
            <AppButton type="submit" :disabled="saving || total !== 100">
              <template v-if="saving">جارٍ الحفظ...</template>
              <template v-else>{{ isConfigured ? 'حفظ' : 'حفظ وبدء التقييم' }}</template>
            </AppButton>
          </div>
          <p v-if="isConfigured" class="text-xs text-text-muted">
            التغيير يسري على الأشهر غير المقفلة، ولا يغيّر نتيجة مقفلة.
          </p>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import PolicyPartHeader from './components/PolicyPartHeader.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import service from '@/modules/hr/services/appraisal.service'

const MAX_POINTS = 5
const FREQUENCIES = [
  { value: 'daily', label: 'كل يوم' },
  { value: 'monthly', label: 'مرة آخر الشهر' },
]
const ATTENDANCE_FIELDS = [
  { key: 'late_deduction', label: 'خصم كل تأخير' },
  { key: 'absence_deduction', label: 'خصم كل يوم غياب' },
]
const PENALTY_FIELDS = [
  { key: 'warning_deduction', label: 'خصم كل إنذار' },
  { key: 'penalty_deduction', label: 'خصم كل جزاء مالي أو إيقاف' },
]
const NUMBERS = [
  'supervisor_weight',
  'system_weight',
  'manager_weight',
  ...ATTENDANCE_FIELDS.map((field) => field.key),
  ...PENALTY_FIELDS.map((field) => field.key),
]
// النسبة المعتادة بين الأجزاء، ويُعاد التوزيع عليها عند فتح جزء أو إغلاقه
const USUAL_WEIGHTS = { supervisor_weight: 40, system_weight: 40, manager_weight: 20 }

const toast = useToast()
const form = ref(null)
const isConfigured = ref(false)
const loading = ref(true)
const loadError = ref('')
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  ...NUMBERS,
  ...Array.from({ length: MAX_POINTS }, (_, index) => `manager_points.${index}`),
])

const total = computed(() =>
  Object.keys(USUAL_WEIGHTS).reduce((sum, key) => sum + Number(form.value[key]), 0),
)

// المجموع يبقى 100 دون حساب من المستخدم، وله أن يعدّل الأوزان بعدها
const togglePart = (key, isOn) => {
  const active = Object.keys(USUAL_WEIGHTS).filter((part) =>
    part === key ? isOn : Number(form.value[part]) > 0,
  )
  const sum = active.reduce((value, part) => value + USUAL_WEIGHTS[part], 0)
  Object.keys(USUAL_WEIGHTS).forEach((part) => {
    form.value[part] = active.includes(part) ? Math.round((USUAL_WEIGHTS[part] / sum) * 20) * 5 : 0
  })
  if (active.length) form.value[active[0]] += 100 - total.value
}

const fill = (policy) => {
  const { is_configured: configured, ...values } = policy
  isConfigured.value = configured
  form.value = { ...values, manager_points: [...values.manager_points] }
}

const load = async () => {
  loading.value = true
  loadError.value = ''
  try {
    const { data } = await service.policy()
    fill(data.data)
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل الإعداد. حاول مرة أخرى.')
  } finally {
    loading.value = false
  }
}

const save = async () => {
  if (saving.value || total.value !== 100) return
  clearErrors()
  // النقطة الفارغة لا تُحفظ، والخصم الفارغ يعني بلا خصم
  form.value.manager_points = form.value.manager_points.filter((point) => point.trim())
  saving.value = true
  try {
    const { data } = await service.savePolicy({
      ...form.value,
      ...Object.fromEntries(NUMBERS.map((key) => [key, Number(form.value[key])])),
    })
    fill(data.data)
    toast.success(data.message)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
