<!-- src/modules/hr/views/employee-actions/EmployeeActionPrint.vue -->
<!-- القرار على ورقة رسمية للتوقيع والحفظ في ملف الموظف -->
<template>
  <div class="action-print-page text-right font-sans" dir="rtl">
    <p v-if="loadError" class="py-12 text-center font-bold">{{ loadError }}</p>
    <p v-else-if="!action" class="py-12 text-center">جاري التحميل...</p>

    <template v-else>
      <div class="screen-only mb-4 flex justify-end">
        <AppButton size="sm" @click="printPage">طباعة</AppButton>
      </div>

      <header class="paper-line mb-6 flex items-center justify-between gap-4 border-b-2 pb-3">
        <div class="flex items-center gap-3">
          <img
            :src="brandingStore.logoMiniUrl || '/MainLogo2.png'"
            :alt="brandingStore.appName"
            class="h-14 w-14 object-contain"
          />
          <strong class="text-base">{{ brandingStore.appName }}</strong>
        </div>
        <h1 class="text-xl font-black">قرار {{ action.type_label }}</h1>
        <div class="text-sm">
          <p>
            الرقم: <strong dir="ltr">{{ action.number }}</strong>
          </p>
          <p>
            التاريخ: <strong>{{ action.approved_at || action.created_at }}</strong>
          </p>
        </div>
      </header>

      <p v-if="!isApproved" class="paper-line mb-5 border p-2 text-center text-sm font-black">
        {{ action.status_label }}
      </p>

      <div class="mb-5 grid grid-cols-2 gap-y-2 text-sm">
        <p>
          الموظف: <strong>{{ action.employee.name }}</strong>
        </p>
        <p>
          الرقم الوظيفي: <strong dir="ltr">{{ action.employee.employee_number || '---' }}</strong>
        </p>
        <p>
          {{ dateLabel(action.type) }}: <strong>{{ action.effective_date }}</strong>
        </p>
        <p v-if="action.exit_reason_label">
          السبب: <strong>{{ action.exit_reason_label }}</strong>
        </p>
        <p v-if="Number(action.gratuity_amount)">
          مكافأة نهاية الخدمة: <strong>{{ formatCurrency(action.gratuity_amount) }}</strong>
        </p>
      </div>

      <table v-if="action.changes.length" class="w-full text-sm">
        <thead>
          <tr>
            <th></th>
            <th>من</th>
            <th>إلى</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="change in action.changes" :key="change.label">
            <td class="font-bold">{{ change.label }}</td>
            <td>{{ changeText(change, 'from') }}</td>
            <td class="font-black">{{ changeText(change, 'to') }}</td>
          </tr>
        </tbody>
      </table>

      <p v-if="action.reason" class="mt-5 text-sm">
        ملاحظات: <strong>{{ action.reason }}</strong>
      </p>

      <footer class="signatures mt-16 grid grid-cols-3 gap-6 text-center text-sm">
        <div v-for="signer in SIGNERS" :key="signer">
          <p class="mb-12 font-bold">{{ signer }}</p>
          <p class="paper-line border-t pt-1 text-xs">الاسم والتوقيع</p>
        </div>
      </footer>
    </template>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { useBrandingStore } from '@/stores/brandingStore'
import service from '@/modules/hr/services/employeeAction.service'
import { formatCurrency } from '@/utils/formatters'
import { changeText, dateLabel } from './employeeActionConstants'

const SIGNERS = ['الموظف', 'الموارد البشرية', 'الإدارة']

const route = useRoute()
const brandingStore = useBrandingStore()

const action = ref(null)
const loadError = ref('')

// ما لم يُعتمد تظهر حالته على الورقة حتى لا تُحسب قراراً نافذاً
const isApproved = computed(() => ['approved', 'executed'].includes(action.value.status))

const printPage = () => window.print()

onMounted(async () => {
  try {
    const { data } = await service.find(route.params.id)
    action.value = data.data
    await nextTick()
    setTimeout(printPage, 500)
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل القرار. حدّث الصفحة للمحاولة مجدداً.')
  }
})
</script>

<style scoped>
/* الورقة بيضاء دائماً مهما كان الوضع الليلي في النظام */
.action-print-page {
  position: fixed;
  inset: 0;
  z-index: 999999;
  overflow-y: auto;
  padding: 24px max(24px, calc((100vw - 210mm) / 2));
  background: white;
  color: black;
}

.paper-line {
  border-color: gray;
}

th,
td {
  border: 1px solid gray;
  padding: 6px 8px;
  text-align: center;
}

tr,
.signatures {
  break-inside: avoid;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 12mm;
  }

  .action-print-page {
    position: static;
    overflow: visible;
    padding: 0;
  }

  .screen-only {
    display: none;
  }
}
</style>
