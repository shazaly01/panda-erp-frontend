<!-- src/modules/hr/views/appraisals/AppraisalPrint.vue -->
<!-- ورقة تقييم موظف واحد للتوقيع، أو كشف نتائج الشهر لكل الموظفين -->
<template>
  <div class="appraisal-print-page text-right font-sans" dir="rtl">
    <p v-if="loadError" class="py-12 text-center font-bold">{{ loadError }}</p>
    <p v-else-if="!isReady" class="py-12 text-center">جاري التحميل...</p>

    <template v-else>
      <div class="screen-only mb-4 flex justify-end">
        <AppButton size="sm" @click="printPage">طباعة</AppButton>
      </div>

      <header class="paper-line mb-5 flex items-center justify-between gap-4 border-b-2 pb-3">
        <div class="flex items-center gap-3">
          <img
            :src="brandingStore.logoMiniUrl || '/MainLogo2.png'"
            :alt="brandingStore.appName"
            class="h-14 w-14 object-contain"
          />
          <strong class="text-base">{{ brandingStore.appName }}</strong>
        </div>
        <h1 class="text-xl font-black">
          {{ result ? 'تقييم أداء موظف' : 'نتائج تقييم الأداء' }}
        </h1>
        <span class="text-sm font-bold">{{ monthLabel(month) }}</span>
      </header>

      <!-- ورقة الموظف -->
      <template v-if="result">
        <div class="mb-5 grid grid-cols-2 gap-y-2 text-sm">
          <p>
            الموظف: <strong>{{ result.employee.full_name }}</strong>
          </p>
          <p>
            الرقم الوظيفي: <strong dir="ltr">{{ result.employee.employee_number || '---' }}</strong>
          </p>
          <p>
            القسم: <strong>{{ result.employee.department || '---' }}</strong>
          </p>
          <p>
            الوظيفة: <strong>{{ result.employee.position || '---' }}</strong>
          </p>
        </div>

        <table class="w-full text-sm">
          <thead>
            <tr>
              <th>الجزء</th>
              <th>الدرجة</th>
              <th>التفصيل</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="part in shownParts" :key="part.key">
              <td class="font-bold">{{ part.label }}</td>
              <td class="whitespace-nowrap font-black">
                {{
                  result.parts[part.key].applies ? scoreText(result.parts[part.key]) : 'لم يُحسب'
                }}
              </td>
              <td>{{ describe(part.key) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="font-black">
              <td>الدرجة النهائية</td>
              <td class="whitespace-nowrap">{{ result.total ?? '---' }} من 100</td>
              <td>{{ result.grade_label || STATUSES[result.status].label }}</td>
            </tr>
          </tfoot>
        </table>

        <template v-if="result.parts.system.lines?.length">
          <h2 class="mb-2 mt-5 text-sm font-black">خصومات النظام</h2>
          <table class="w-full text-sm">
            <tbody>
              <tr v-for="(line, index) in result.parts.system.lines" :key="index">
                <td>{{ line.date }}</td>
                <td>{{ line.label }}</td>
                <td dir="ltr">-{{ line.points }}</td>
              </tr>
            </tbody>
          </table>
        </template>

        <footer class="signatures mt-14 grid grid-cols-3 gap-6 text-center text-sm">
          <div v-for="signer in ['الموظف', 'المدير', 'الموارد البشرية']" :key="signer">
            <p class="mb-12 font-bold">{{ signer }}</p>
            <p class="paper-line border-t pt-1 text-xs">الاسم والتوقيع</p>
          </div>
        </footer>
      </template>

      <!-- كشف الشهر -->
      <table v-else class="w-full text-sm">
        <thead>
          <tr>
            <th>#</th>
            <th>الموظف</th>
            <th>القسم</th>
            <th v-for="part in PARTS" :key="part.key">{{ part.label }}</th>
            <th>الدرجة</th>
            <th>التقدير</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) in items" :key="item.employee.id">
            <td>{{ index + 1 }}</td>
            <td class="font-bold">{{ item.employee.full_name }}</td>
            <td>{{ item.employee.department || '---' }}</td>
            <td v-for="part in PARTS" :key="part.key">{{ item.parts[part.key].score ?? '---' }}</td>
            <td class="font-black">{{ item.total ?? '---' }}</td>
            <td>{{ item.grade_label || STATUSES[item.status].label }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { useBrandingStore } from '@/stores/brandingStore'
import service from '@/modules/hr/services/appraisal.service'
import { PARTS, STATUSES, monthLabel, scoreText, workingMonth } from './appraisalConstants'

const route = useRoute()
const brandingStore = useBrandingStore()

const month = route.query.month || workingMonth()
const result = ref(null) // عند طباعة موظف واحد
const items = ref([])
const isReady = ref(false)
const loadError = ref('')

const shownParts = computed(() => PARTS.filter((part) => result.value.parts[part.key].weight))

const describe = (key) => {
  const part = result.value.parts[key]
  if (!part.applies) return part.reason
  if (key === 'supervisor') {
    return part.is_daily ? `متوسط ${part.rated_days} يوم مُقيَّم` : part.grade_label || '---'
  }
  if (key === 'system') {
    return part.lines.length ? 'حسب الخصومات أدناه' : 'لا يوجد أي خصم'
  }
  return part.points.map((point) => `${point.point}: ${point.grade_label}`).join('، ') || '---'
}

const printPage = () => window.print()

onMounted(async () => {
  try {
    if (route.params.id) {
      const { data } = await service.employeeResult(route.params.id, month)
      result.value = data.data
    } else {
      const { data } = await service.results({
        month,
        department_id: route.query.department_id || undefined,
      })
      items.value = data.data.items
    }
    isReady.value = true
    await nextTick()
    setTimeout(printPage, 500)
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل التقييم. حدّث الصفحة للمحاولة مجدداً.')
  }
})
</script>

<style scoped>
/* الورقة بيضاء دائماً مهما كان الوضع الليلي في النظام */
.appraisal-print-page {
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

  .appraisal-print-page {
    position: static;
    overflow: visible;
    padding: 0;
  }

  .screen-only {
    display: none;
  }
}
</style>
