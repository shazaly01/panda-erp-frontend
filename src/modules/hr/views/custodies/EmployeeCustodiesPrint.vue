<!-- src/modules/hr/views/custodies/EmployeeCustodiesPrint.vue -->
<!-- ورقة واحدة: كشف بما عند الموظف من عهد، أو إخلاء طرف إذا لم يبق عنده شيء -->
<template>
  <div class="custody-print-page font-sans text-right" dir="rtl">
    <p v-if="loadFailed" class="text-center py-12 font-bold">
      تعذر تحميل بيانات الموظف. حدّث الصفحة للمحاولة مجدداً.
    </p>
    <p v-else-if="!clearance" class="text-center py-12">جاري التحميل...</p>

    <template v-else>
      <div class="screen-only flex justify-end mb-4">
        <AppButton size="sm" @click="printPage">طباعة</AppButton>
      </div>

      <header class="flex items-center justify-between gap-4 pb-3 mb-5 border-b-2 paper-line">
        <div class="flex items-center gap-3">
          <img
            :src="brandingStore.logoMiniUrl || '/MainLogo2.png'"
            :alt="brandingStore.appName"
            class="w-14 h-14 object-contain"
          />
          <strong class="text-base">{{ brandingStore.appName }}</strong>
        </div>
        <h1 class="text-xl font-black">
          {{ clearance.is_clear ? 'إخلاء طرف من العهد' : 'كشف عهد موظف' }}
        </h1>
        <span class="text-xs">التاريخ: {{ today }}</span>
      </header>

      <div class="grid grid-cols-2 gap-y-2 text-sm mb-5">
        <p>
          الموظف: <strong>{{ employee.full_name }}</strong>
        </p>
        <p>
          الرقم الوظيفي: <strong dir="ltr">{{ employee.employee_number || '---' }}</strong>
        </p>
        <p>
          القسم: <strong>{{ employee.department?.name || '---' }}</strong>
        </p>
        <p>
          الوظيفة: <strong>{{ employee.position?.name || employee.position?.title || '---' }}</strong>
        </p>
      </div>

      <template v-if="clearance.is_clear">
        <p class="text-base leading-8 py-4">
          نشهد بأن الموظف المذكور أعلاه لا توجد عنده أي عهدة عينية مسجلة في النظام حتى تاريخ
          {{ today }}<template v-if="losses.pieces"
            >، وأن مما كان عنده <strong>{{ losses.pieces }}</strong> قطعة سُجلت مفقودة أو تالفة<template
              v-if="losses.value"
            >
              بقيمة <strong>{{ formatCurrency(losses.value) }}</strong></template
            >
            كما في الجدول، وتسويتها بقرار الإدارة.</template
          ><template v-else>، وعليه تم إخلاء طرفه من العهد العينية.</template>
        </p>

        <template v-if="settlements.length">
          <h2 class="text-sm font-black mb-2">ما خرج من عهدته</h2>
          <table class="w-full text-sm">
            <thead>
              <tr>
                <th>#</th>
                <th>العهدة</th>
                <th>الرقم التسلسلي</th>
                <th>الكمية</th>
                <th>النتيجة</th>
                <th>التاريخ</th>
                <th>القيمة</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(log, index) in settlements" :key="log.id">
                <td>{{ index + 1 }}</td>
                <td class="font-bold">
                  {{ log.custody?.item_name }}
                  <span class="block text-[11px] font-normal">{{ log.custody?.code }}</span>
                </td>
                <td>{{ log.custody?.reference_number || '---' }}</td>
                <td class="font-black">{{ log.quantity }}</td>
                <td :class="{ 'font-black': isLoss(log) }">{{ describeSettlement(log) }}</td>
                <td>{{ log.action_date }}</td>
                <td>{{ formatCurrency(valueOf(log)) }}</td>
              </tr>
            </tbody>
            <tfoot v-if="losses.pieces">
              <tr class="font-black">
                <td colspan="3">إجمالي المفقود والتالف</td>
                <td>{{ losses.pieces }}</td>
                <td colspan="2"></td>
                <td>{{ formatCurrency(losses.value) }}</td>
              </tr>
            </tfoot>
          </table>
        </template>
      </template>

      <template v-else>
        <table class="w-full text-sm">
          <thead>
            <tr>
              <th>#</th>
              <th>العهدة</th>
              <th>الرقم التسلسلي</th>
              <th>الكمية</th>
              <th>الحالة</th>
              <th>تاريخ الاستلام</th>
              <th>القيمة</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(holding, index) in clearance.holdings" :key="holding.id">
              <td>{{ index + 1 }}</td>
              <td class="font-bold">
                {{ holding.custody.item_name }}
                <span class="block text-[11px] font-normal">{{ holding.custody.code }}</span>
              </td>
              <td>{{ holding.custody.reference_number || '---' }}</td>
              <td class="font-black">{{ holding.quantity }}</td>
              <td>{{ holding.condition_label }}</td>
              <td>{{ holding.received_date || '---' }}</td>
              <td>{{ formatCurrency(holding.custody.estimated_value * holding.quantity) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="font-black">
              <td colspan="3">الإجمالي</td>
              <td>{{ clearance.active_custodies_count }}</td>
              <td colspan="2"></td>
              <td>{{ formatCurrency(clearance.total_estimated_value) }}</td>
            </tr>
          </tfoot>
        </table>
        <p class="text-sm leading-7 mt-4">
          أقر بأن العهد المذكورة أعلاه في ذمتي، وألتزم بالمحافظة عليها وإعادتها عند الطلب أو عند
          انتهاء الخدمة.
        </p>
      </template>

      <footer class="signatures grid grid-cols-3 gap-6 text-center text-sm mt-14">
        <div v-for="signer in ['الموظف', 'مسؤول العهد', 'اعتماد الإدارة']" :key="signer">
          <p class="font-bold mb-12">{{ signer }}</p>
          <p class="border-t paper-line pt-1 text-xs">الاسم والتوقيع</p>
        </div>
      </footer>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useBrandingStore } from '@/stores/brandingStore'
import { useCustodyStore } from '@/modules/hr/stores/custodyStore'
import { useEmployeeStore } from '@/modules/hr/stores/employeeStore'
import { formatCurrency } from '@/utils/formatters'
import AppButton from '@/components/ui/AppButton.vue'
import { describeSettlement } from './custodyConstants'

const route = useRoute()
const brandingStore = useBrandingStore()
const custodyStore = useCustodyStore()
const employeeStore = useEmployeeStore()

const employee = ref(null)
const clearance = ref(null)
const loadFailed = ref(false)
const today = new Date().toLocaleDateString('en-GB')

// كل ما خرج من عهدة الموظف، والمفقود والتالف يظهر في الورقة ولو لم يبق عنده شيء
const settlements = computed(() => clearance.value?.settlements || [])
const isLoss = (log) => ['lost', 'damaged'].includes(log.action)
const valueOf = (log) => (log.custody?.estimated_value || 0) * log.quantity
const losses = computed(() => {
  const lost = settlements.value.filter(isLoss)
  return {
    pieces: lost.reduce((sum, log) => sum + log.quantity, 0),
    value: lost.reduce((sum, log) => sum + valueOf(log), 0),
  }
})

const printPage = () => window.print()

onMounted(async () => {
  try {
    const [person, custodies] = await Promise.all([
      employeeStore.fetchEmployeeById(route.params.id),
      custodyStore.fetchEmployeeClearance(route.params.id, { with_history: 1 }),
    ])
    employee.value = person
    clearance.value = custodies
    await nextTick()
    setTimeout(printPage, 500)
  } catch {
    loadFailed.value = true
  }
})
</script>

<style scoped>
/* الورقة بيضاء دائماً مهما كان الوضع الليلي في النظام */
.custody-print-page {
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

  .custody-print-page {
    position: static;
    overflow: visible;
    padding: 0;
  }

  .screen-only {
    display: none;
  }
}
</style>
