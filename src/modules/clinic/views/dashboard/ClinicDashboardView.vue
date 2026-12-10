<!-- src/modules/clinic/views/dashboard/ClinicDashboardView.vue -->
<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12" dir="rtl">
    <!-- 1. الترويسة الزجاجية وشريط الفلاتر -->
    <DashboardHeroHeader
      title="لوحة تحكم العيادات والأرشفة الطبية"
      subtitle="متابعة لحظية لحركة الطابور، حالة الورديات اليومية، والمرفقات الطبية حسب المركز الصحي."
      :badge="selectedCenterBadge"
      :icon="HeartIcon"
      :loading="loading"
      :show-reset="hasCustomFilters"
      @refresh="fetchDashboard"
      @reset="resetFilters"
    >
      <template #meta-badges>
        <span
          class="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface-card/85 px-3 py-1.5 text-xs font-bold text-text-secondary"
        >
          <CalendarDaysIcon class="h-4 w-4 text-primary" />
          <span class="font-mono" dir="ltr">{{ dashboard.date }}</span>
        </span>

        <span
          class="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface-card/85 px-3 py-1.5 text-xs font-bold text-text-secondary"
        >
          <BuildingOfficeIcon class="h-4 w-4 text-info" />
          <span>المراكز المتاحة: {{ accessibleCenters.length }}</span>
        </span>
      </template>

      <template #filters>
        <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          <!-- اختيار المركز الصحي من المراكز المصرح بها للمستخدم -->
          <div class="md:col-span-5 flex flex-col space-y-1.5">
            <label for="clinic-dashboard-center" class="text-xs font-bold text-text-secondary pr-1">
              المركز الصحي
            </label>
            <div
              class="relative w-full h-[42px] bg-surface-card border border-surface-border rounded-lg flex items-center transition-all duration-200 hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs"
            >
              <select
                id="clinic-dashboard-center"
                v-model="filters.medical_center_id"
                @change="fetchDashboard"
                class="block w-full h-full pr-3 pl-8 bg-transparent text-text-primary focus:outline-none text-xs font-bold appearance-none cursor-pointer"
              >
                <option :value="null" class="bg-surface-section text-text-primary">
                  جميع المراكز الصحية المتاحة ({{ accessibleCenters.length }})
                </option>
                <option
                  v-for="center in accessibleCenters"
                  :key="center.id"
                  :value="center.id"
                  class="bg-surface-section text-text-primary"
                >
                  {{ center.code ? `${center.name} (${center.code})` : center.name }}
                </option>
              </select>
              <span class="absolute left-3 text-text-muted pointer-events-none text-[10px]">▼</span>
            </div>
          </div>

          <!-- اختيار التاريخ -->
          <div class="md:col-span-3 flex flex-col space-y-1.5">
            <label for="clinic-dashboard-date" class="text-xs font-bold text-text-secondary pr-1">
              التاريخ
            </label>
            <input
              id="clinic-dashboard-date"
              type="date"
              v-model="filters.date"
              @change="fetchDashboard"
              dir="ltr"
              class="block w-full h-[42px] rounded-lg px-3 bg-surface-card border border-surface-border text-text-primary text-xs font-bold font-mono text-center shadow-2xs hover:border-primary/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </div>

          <!-- أزرار الاختصار السريع للتاريخ -->
          <div class="md:col-span-4 flex items-center gap-2">
            <button
              type="button"
              @click="setQuickDate(yesterdayDateStr)"
              class="flex-1 h-[42px] rounded-lg border text-xs font-bold transition-all cursor-pointer"
              :class="
                filters.date === yesterdayDateStr
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50'
              "
            >
              أمس
            </button>

            <button
              type="button"
              @click="setQuickDate(todayDateStr)"
              class="flex-1 h-[42px] rounded-lg border text-xs font-bold transition-all cursor-pointer"
              :class="
                filters.date === todayDateStr
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50'
              "
            >
              اليوم
            </button>

            <button
              type="button"
              @click="setQuickDate(tomorrowDateStr)"
              class="flex-1 h-[42px] rounded-lg border text-xs font-bold transition-all cursor-pointer"
              :class="
                filters.date === tomorrowDateStr
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50'
              "
            >
              غداً
            </button>
          </div>
        </div>
      </template>
    </DashboardHeroHeader>

    <!-- 2. هيكل التحميل الأولي -->
    <DashboardSkeleton v-if="loading && !hasLoadedOnce" />

    <template v-else>
      <!-- 3. صف بطاقات المؤشرات الرئيسية (4 بطاقات KPI) -->
      <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <DashboardKpiCard
          title="إجمالي زيارات اليوم"
          :subtitle="`مؤكدة: ${dashboard.visits.confirmed} • محجوزة: ${dashboard.visits.booked}`"
          :value="dashboard.visits.total"
          suffix="زيارة"
          :icon="UsersIcon"
          variant="primary"
          :stagger-index="1"
          comparison-label="تشمل كافة الحالات المسجلة"
        />

        <DashboardKpiCard
          title="المرضى في الطابور والعيادة"
          :subtitle="`انتظار: ${dashboard.visits.waiting} • بالعيادة: ${dashboard.visits.in_consultation} • مراجعة: ${dashboard.visits.ready_for_review}`"
          :value="activeQueueCount"
          suffix="مريض"
          :icon="ClockIcon"
          variant="amber"
          :stagger-index="2"
          comparison-label="في مسار الكشف النشط حالياً"
        />

        <DashboardKpiCard
          title="الزيارات المكتملة"
          :subtitle="`ملغاة: ${dashboard.visits.cancelled} • لم يحضر: ${dashboard.visits.no_show}`"
          :value="dashboard.visits.completed"
          suffix="مكتملة"
          :growth-percentage="completionRate"
          comparison-label="نسبة الإنجاز من إجمالي اليوم"
          :icon="CheckBadgeIcon"
          variant="emerald"
          :stagger-index="3"
        />

        <DashboardKpiCard
          title="الورديات النشطة الآن"
          :subtitle="`من إجمالي ${dashboard.shifts.total} وردية (${dashboard.shifts.paused} متوقفة مؤقتاً)`"
          :value="dashboard.shifts.active"
          suffix="وردية"
          :icon="CalendarDaysIcon"
          variant="sky"
          :stagger-index="4"
          comparison-label="ورديات مفتوحة وتستقبل المرضى"
        />
      </section>

      <!-- 4. صف كبسولات التنبيهات التشغيلية السريعة (3 كبسولات قابلة للنقر) -->
      <section class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <DashboardAlertPill
          title="مرفقات طبية بانتظار الاعتماد"
          :count="dashboard.medical_records.pending_verification"
          active-description="مستندات مرفوعة من المرضى تحتاج مراجعة واعتماد"
          empty-description="جميع المرفقات الطبية تمت مراجعتها"
          variant="amber"
          :icon="DocumentCheckIcon"
          :stagger-index="5"
          @click="navigateTo('ClinicMedicalRecordsList')"
        />

        <DashboardAlertPill
          title="مرضى بانتظار المعمل / الأشعة"
          :count="dashboard.visits.pending_lab"
          active-description="زيارات محولة للفحوصات وتنتظر رفع النتيجة"
          empty-description="لا يوجد مرضى معلقون في المعمل حالياً"
          variant="sky"
          :icon="BeakerIcon"
          :stagger-index="6"
          @click="navigateTo('ClinicMedicalRecordsList')"
        />

        <DashboardAlertPill
          title="ورديات مجدولة لم تُفتح بعد"
          :count="dashboard.shifts.scheduled"
          active-description="ورديات مجدولة لليوم بانتظار بدء التشغيل"
          empty-description="تم فتح جميع الورديات المجدولة"
          variant="rose"
          :icon="ExclamationTriangleIcon"
          :stagger-index="7"
          @click="navigateTo('ClinicShiftsList')"
        />
      </section>

      <!-- 5. قسم التحليل التفصيلي لحالات الطابور والورديات -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <!-- البطاقة اليمنى (7 أعمدة): التوزيع التفصيلي لحالات الزيارات -->
        <DashboardChartCard
          class="lg:col-span-7"
          title="توزيع حالات الزيارات والطابور"
          :subtitle="`تفصيل جميع الزيارات المسجلة بتاريخ ${dashboard.date}`"
          :icon="QueueListIcon"
          accent-rgb="255, 125, 20"
          height-class="min-h-[300px]"
          :empty="dashboard.visits.total === 0"
          empty-title="لا توجد زيارات مسجلة في هذا التاريخ"
          empty-message="ستظهر نسب وتوزيع حالات الحضور والكشف والانتظار تلقائياً عند تسجيل أول زيارة."
          :stagger-index="8"
        >
          <div class="w-full space-y-2.5 py-1">
            <div
              v-for="item in visitBreakdownItems"
              :key="item.key"
              class="p-2.5 rounded-xl bg-surface-section/75 border border-surface-border/70 space-y-1.5"
            >
              <div class="flex items-center justify-between gap-2 text-xs">
                <div class="flex items-center gap-2">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="item.dotClass"></span>
                  <span class="font-bold text-text-primary">{{ item.label }}</span>
                </div>

                <div class="flex items-center gap-2 font-mono" dir="ltr">
                  <span class="text-[11px] font-semibold text-text-muted">
                    {{ item.percentage }}%
                  </span>
                  <span
                    class="px-2 py-0.5 rounded-md text-xs font-extrabold"
                    :class="item.badgeClass"
                  >
                    {{ item.count }}
                  </span>
                </div>
              </div>

              <div class="w-full h-2 rounded-full bg-surface-ground overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-500"
                  :class="item.barClass"
                  :style="{ width: `${item.percentage}%` }"
                ></div>
              </div>
            </div>
          </div>

          <template #footer>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span>
                متأخرون عن الدور (Skipped):
                <strong class="font-mono text-warning">{{ dashboard.visits.skipped_late }}</strong>
              </span>
              <span>
                إجمالي الحالات:
                <strong class="font-mono text-text-primary">{{ dashboard.visits.total }}</strong>
              </span>
            </div>
          </template>
        </DashboardChartCard>

        <!-- البطاقة اليسرى (5 أعمدة): ملخص الورديات والأرشفة الطبية -->
        <DashboardChartCard
          class="lg:col-span-5"
          title="موقف الورديات والأرشفة الطبية"
          :subtitle="`حالة ورديات الأطباء وحركة المرفقات ليوم ${dashboard.date}`"
          :icon="ChartPieIcon"
          accent-rgb="14, 165, 233"
          height-class="min-h-[300px]"
          :stagger-index="9"
        >
          <template #default="{ theme }">
            <div class="w-full flex flex-col justify-between h-full gap-4 py-1">
              <!-- رسم حلقي لحالات الورديات -->
              <div class="flex flex-col sm:flex-row items-center justify-around gap-4">
                <div class="relative w-36 h-36 shrink-0">
                  <svg viewBox="0 0 140 140" class="w-full h-full -rotate-90">
                    <circle
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      :stroke="theme.gridColor"
                      stroke-width="16"
                    />
                    <circle
                      v-for="seg in shiftDonutSegments"
                      :key="seg.key"
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      :stroke="seg.colorHex"
                      stroke-width="16"
                      stroke-linecap="butt"
                      :stroke-dasharray="seg.dashArray"
                      :stroke-dashoffset="seg.dashOffset"
                      class="transition-all duration-500"
                    />
                  </svg>

                  <div
                    class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none"
                  >
                    <span class="text-2xl font-black text-text-primary tabular-nums">
                      {{ dashboard.shifts.total }}
                    </span>
                    <span class="text-[10px] font-bold text-text-muted">إجمالي الورديات</span>
                  </div>
                </div>

                <!-- دليل حالات الورديات -->
                <div class="w-full sm:flex-1 space-y-2">
                  <div
                    v-for="st in shiftBreakdownItems"
                    :key="st.key"
                    class="flex items-center justify-between px-3 py-1.5 rounded-lg bg-surface-section/80 border border-surface-border/70 text-xs"
                  >
                    <div class="flex items-center gap-2">
                      <span
                        class="w-2.5 h-2.5 rounded-full shrink-0"
                        :style="{ backgroundColor: st.colorHex }"
                      ></span>
                      <span class="font-bold text-text-secondary">{{ st.label }}</span>
                    </div>
                    <span class="font-mono font-extrabold text-text-primary">{{ st.count }}</span>
                  </div>
                </div>
              </div>

              <!-- بطاقة إحصائية الأرشيف الطبي لليوم -->
              <div
                class="p-3.5 rounded-xl bg-surface-header/75 border border-surface-border space-y-2.5"
              >
                <div class="flex items-center justify-between">
                  <span class="text-xs font-extrabold text-text-primary">
                    نشاط الأرشيف الطبي والمرفقات
                  </span>
                  <button
                    type="button"
                    @click="navigateTo('ClinicMedicalRecordsList')"
                    class="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                  >
                    فتح الأرشيف ←
                  </button>
                </div>

                <div class="grid grid-cols-2 gap-2.5">
                  <div
                    class="p-2.5 rounded-lg bg-surface-card border border-surface-border text-center"
                  >
                    <span class="block text-[11px] font-semibold text-text-muted">
                      مرفقات بتاريخ اليوم
                    </span>
                    <span class="text-lg font-black font-mono text-info">
                      {{ dashboard.medical_records.uploaded_on_date }}
                    </span>
                  </div>

                  <div
                    class="p-2.5 rounded-lg bg-surface-card border border-surface-border text-center"
                  >
                    <span class="block text-[11px] font-semibold text-text-muted">
                      بانتظار الاعتماد
                    </span>
                    <span
                      class="text-lg font-black font-mono"
                      :class="
                        dashboard.medical_records.pending_verification > 0
                          ? 'text-warning'
                          : 'text-success'
                      "
                    >
                      {{ dashboard.medical_records.pending_verification }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </DashboardChartCard>
      </section>
    </template>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import clinicDashboardService from '@/modules/clinic/services/clinicDashboard.service'

import DashboardHeroHeader from '@/components/dashboard/DashboardHeroHeader.vue'
import DashboardKpiCard from '@/components/dashboard/DashboardKpiCard.vue'
import DashboardAlertPill from '@/components/dashboard/DashboardAlertPill.vue'
import DashboardChartCard from '@/components/dashboard/DashboardChartCard.vue'
import DashboardSkeleton from '@/components/dashboard/DashboardSkeleton.vue'

import {
  HeartIcon,
  UsersIcon,
  ClockIcon,
  CheckBadgeIcon,
  CalendarDaysIcon,
  DocumentCheckIcon,
  BeakerIcon,
  ExclamationTriangleIcon,
  ChartPieIcon,
  QueueListIcon,
  BuildingOfficeIcon,
} from '@heroicons/vue/24/outline'

const router = useRouter()
const toast = useToast()

const formatLocalDate = (dateObj) => {
  const year = dateObj.getFullYear()
  const month = String(dateObj.getMonth() + 1).padStart(2, '0')
  const day = String(dateObj.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const todayDateStr = computed(() => formatLocalDate(new Date()))

const yesterdayDateStr = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return formatLocalDate(d)
})

const tomorrowDateStr = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return formatLocalDate(d)
})

const loading = ref(false)
const hasLoadedOnce = ref(false)

const filters = reactive({
  date: todayDateStr.value,
  medical_center_id: null,
})

const createEmptyDashboard = () => ({
  date: todayDateStr.value,
  medical_center_id: null,
  accessible_centers: [],
  shifts: {
    total: 0,
    scheduled: 0,
    active: 0,
    paused: 0,
    closed: 0,
  },
  visits: {
    total: 0,
    booked: 0,
    confirmed: 0,
    waiting: 0,
    in_consultation: 0,
    pending_lab: 0,
    ready_for_review: 0,
    skipped_late: 0,
    completed: 0,
    cancelled: 0,
    no_show: 0,
  },
  medical_records: {
    pending_verification: 0,
    uploaded_on_date: 0,
  },
})

const dashboard = ref(createEmptyDashboard())

const accessibleCenters = computed(() => dashboard.value.accessible_centers || [])

const selectedCenterBadge = computed(() => {
  if (!filters.medical_center_id) return 'كافة المراكز الصحية'
  const found = accessibleCenters.value.find(
    (c) => Number(c.id) === Number(filters.medical_center_id),
  )
  return found ? found.name : 'مركز محدد'
})

const hasCustomFilters = computed(
  () => filters.date !== todayDateStr.value || filters.medical_center_id !== null,
)

// المرضى النشطون حالياً في مسار الكشف والطابور
const activeQueueCount = computed(() => {
  const v = dashboard.value.visits
  return (
    Number(v.waiting || 0) +
    Number(v.in_consultation || 0) +
    Number(v.ready_for_review || 0) +
    Number(v.pending_lab || 0)
  )
})

// نسبة إنجاز الزيارات المكتملة من إجمالي زيارات اليوم
const completionRate = computed(() => {
  const total = Number(dashboard.value.visits.total || 0)
  if (total <= 0) return null
  const completed = Number(dashboard.value.visits.completed || 0)
  return (completed / total) * 100
})

// تفصيل حالات الزيارات الـ 10 المطابقة لـ ClinicDashboardController
const visitBreakdownItems = computed(() => {
  const v = dashboard.value.visits
  const total = Number(v.total || 0)

  const definitions = [
    {
      key: 'waiting',
      label: 'في قاعة الانتظار',
      count: Number(v.waiting || 0),
      dotClass: 'bg-amber-500',
      barClass: 'bg-amber-500',
      badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    {
      key: 'in_consultation',
      label: 'داخل غرفة الكشف',
      count: Number(v.in_consultation || 0),
      dotClass: 'bg-primary',
      barClass: 'bg-primary',
      badgeClass: 'bg-primary/15 text-primary',
    },
    {
      key: 'pending_lab',
      label: 'بانتظار المعمل / الأشعة',
      count: Number(v.pending_lab || 0),
      dotClass: 'bg-sky-500',
      barClass: 'bg-sky-500',
      badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    {
      key: 'ready_for_review',
      label: 'جاهز لمراجعة الطبيب',
      count: Number(v.ready_for_review || 0),
      dotClass: 'bg-indigo-500',
      barClass: 'bg-indigo-500',
      badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    },
    {
      key: 'confirmed',
      label: 'حجز مؤكد بالاستقبال',
      count: Number(v.confirmed || 0),
      dotClass: 'bg-teal-500',
      barClass: 'bg-teal-500',
      badgeClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
    },
    {
      key: 'booked',
      label: 'حجز مبدئي (تطبيق / هاتف)',
      count: Number(v.booked || 0),
      dotClass: 'bg-slate-400',
      barClass: 'bg-slate-400',
      badgeClass: 'bg-slate-500/15 text-text-secondary',
    },
    {
      key: 'completed',
      label: 'زيارة مكتملة',
      count: Number(v.completed || 0),
      dotClass: 'bg-emerald-500',
      barClass: 'bg-emerald-500',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    {
      key: 'cancelled_no_show',
      label: 'ملغاة أو لم يحضر',
      count: Number(v.cancelled || 0) + Number(v.no_show || 0),
      dotClass: 'bg-rose-500',
      barClass: 'bg-rose-500',
      badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
  ]

  return definitions.map((item) => ({
    ...item,
    percentage: total > 0 ? Math.round((item.count / total) * 100) : 0,
  }))
})

// تفصيل حالات الورديات
const shiftBreakdownItems = computed(() => {
  const s = dashboard.value.shifts
  return [
    { key: 'active', label: 'ورديات نشطة', count: Number(s.active || 0), colorHex: '#10b981' },
    {
      key: 'scheduled',
      label: 'ورديات مجدولة',
      count: Number(s.scheduled || 0),
      colorHex: '#0ea5e9',
    },
    {
      key: 'paused',
      label: 'متوقفة مؤقتاً',
      count: Number(s.paused || 0),
      colorHex: '#f59e0b',
    },
    { key: 'closed', label: 'ورديات مغلقة', count: Number(s.closed || 0), colorHex: '#64748b' },
  ]
})

// حساب مقاطع الرسم الحلقي SVG Donut
const shiftDonutSegments = computed(() => {
  const total = Number(dashboard.value.shifts.total || 0)
  if (total <= 0) return []

  const radius = 52
  const circumference = 2 * Math.PI * radius
  let accumulated = 0

  return shiftBreakdownItems.value
    .filter((item) => item.count > 0)
    .map((item) => {
      const segmentLength = (item.count / total) * circumference
      const segment = {
        key: item.key,
        colorHex: item.colorHex,
        dashArray: `${segmentLength.toFixed(2)} ${(circumference - segmentLength).toFixed(2)}`,
        dashOffset: (-accumulated).toFixed(2),
      }
      accumulated += segmentLength
      return segment
    })
})

const fetchDashboard = async () => {
  loading.value = true
  try {
    const response = await clinicDashboardService.get({
      date: filters.date,
      medical_center_id: filters.medical_center_id,
    })

    const data = response.data?.data ?? response.data ?? {}
    dashboard.value = {
      ...createEmptyDashboard(),
      ...data,
      shifts: {
        ...createEmptyDashboard().shifts,
        ...(data.shifts || {}),
      },
      visits: {
        ...createEmptyDashboard().visits,
        ...(data.visits || {}),
      },
      medical_records: {
        ...createEmptyDashboard().medical_records,
        ...(data.medical_records || {}),
      },
    }
    hasLoadedOnce.value = true
  } catch (err) {
    const message = err?.response?.data?.message || 'حدث خطأ أثناء تحميل بيانات لوحة تحكم العيادات.'
    toast.error(message)
  } finally {
    loading.value = false
  }
}

const setQuickDate = (dateValue) => {
  filters.date = dateValue
  fetchDashboard()
}

const resetFilters = () => {
  filters.date = todayDateStr.value
  filters.medical_center_id = null
  fetchDashboard()
}

const navigateTo = (routeName) => {
  if (router.hasRoute(routeName)) {
    router.push({ name: routeName })
  }
}

onMounted(() => {
  fetchDashboard()
})
</script>
