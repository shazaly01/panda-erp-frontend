<!-- src/modules/sales/views/pos/components/PosTablesGrid.vue -->
<template>
  <div class="h-full flex flex-col gap-3 min-h-0" dir="rtl">
    <!-- 1. شريط التوجيه السياقي الذكي (يوضح للـ Cashier ماذا ستفعل الضغطة القادمة) -->
    <div
      class="rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0 transition-colors"
      :class="contextBannerClasses"
    >
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="contextDotClass"></span>
        <p class="text-xs font-extrabold leading-snug">{{ contextBannerText }}</p>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <button
          v-if="transferMode"
          type="button"
          class="px-2.5 py-1 rounded-lg bg-white/90 hover:bg-white text-slate-800 border border-slate-300 text-[11px] font-extrabold cursor-pointer"
          @click="$emit('cancel-transfer')"
        >
          إلغاء النقل
        </button>

        <button
          type="button"
          class="px-2.5 py-1 rounded-lg bg-surface-card hover:border-primary border border-surface-border text-text-secondary hover:text-primary text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
          :disabled="loading"
          @click="$emit('refresh')"
        >
          <ArrowPathIcon class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" />
          <span>تحديث</span>
        </button>
      </div>
    </div>

    <!-- 2. شريط فلاتر الحالة والأقسام (يظهر فقط عند وجود طاولات) -->
    <div
      v-if="tables.length > 0"
      class="flex flex-wrap items-center justify-between gap-2 shrink-0"
    >
      <!-- فلاتر الحالة -->
      <div class="inline-flex items-center bg-surface-ground p-1 rounded-xl border border-surface-border gap-1">
        <button
          type="button"
          class="px-3 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer"
          :class="
            statusFilter === 'all'
              ? 'bg-surface-card text-primary shadow-2xs'
              : 'text-text-secondary hover:text-text-primary'
          "
          @click="statusFilter = 'all'"
        >
          الكل ({{ tables.length }})
        </button>
        <button
          type="button"
          class="px-3 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer"
          :class="
            statusFilter === 'free'
              ? 'bg-emerald-500 text-white shadow-2xs'
              : 'text-text-secondary hover:text-text-primary'
          "
          @click="statusFilter = 'free'"
        >
          متاحة ({{ freeCount }})
        </button>
        <button
          type="button"
          class="px-3 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer"
          :class="
            statusFilter === 'occupied'
              ? 'bg-amber-500 text-white shadow-2xs'
              : 'text-text-secondary hover:text-text-primary'
          "
          @click="statusFilter = 'occupied'"
        >
          مشغولة ({{ occupiedCount }})
        </button>
      </div>

      <!-- فلاتر الأقسام / الصالات (تظهر تلقائياً عند وجود أكثر من قسم) -->
      <div
        v-if="sections.length > 1"
        class="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar"
      >
        <button
          type="button"
          class="px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors"
          :class="
            sectionFilter === ''
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-surface-border bg-surface-card text-text-secondary hover:border-primary/50'
          "
          @click="sectionFilter = ''"
        >
          كل الأقسام
        </button>
        <button
          v-for="sec in sections"
          :key="sec"
          type="button"
          class="px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors"
          :class="
            sectionFilter === sec
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-surface-border bg-surface-card text-text-secondary hover:border-primary/50'
          "
          @click="sectionFilter = sec"
        >
          {{ sec }}
        </button>
      </div>
    </div>

    <!-- 3. حالات التحميل / الفراغ / الشبكة -->
    <div
      v-if="loading && tables.length === 0"
      class="flex-1 flex flex-col items-center justify-center gap-2 text-text-muted py-12"
    >
      <ArrowPathIcon class="w-8 h-8 text-primary animate-spin" />
      <p class="text-sm font-bold">جاري تحميل خريطة الطاولات...</p>
    </div>

    <!-- حالة عدم تعريف طاولات بعد لنقطة البيع -->
    <div
      v-else-if="tables.length === 0"
      class="flex-1 flex flex-col items-center justify-center gap-3 text-center py-10 px-4"
    >
      <div
        class="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center"
      >
        <Squares2X2Icon class="w-7 h-7" />
      </div>
      <div class="space-y-1 max-w-sm">
        <h3 class="text-sm font-black text-text-primary">
          لم يتم تعريف طاولات لنقطة البيع هذه بعد
        </h3>
        <p class="text-xs text-text-muted leading-relaxed">
          يمكنك توليد طاولات الصالة الآن بضغطة واحدة أو تخصيصها بالأقسام من شاشة إعدادات نقاط البيع.
        </p>
      </div>

      <div class="flex items-center gap-2 flex-wrap justify-center pt-1">
        <AppButton
          v-if="canManageTables"
          :disabled="generatingQuickTables"
          @click="$emit('quick-generate-tables', 15)"
        >
          {{ generatingQuickTables ? 'جاري التوليد...' : 'توليد 15 طاولة الآن' }}
        </AppButton>
        <AppButton variant="secondary" @click="$emit('back-to-menu')">العودة للمنيو</AppButton>
      </div>
    </div>

    <!-- لا توجد طاولات تطابق الفلتر -->
    <div
      v-else-if="filteredTables.length === 0"
      class="flex-1 flex flex-col items-center justify-center gap-2 text-text-muted py-10"
    >
      <p class="text-sm font-bold text-text-secondary">لا توجد طاولات مطابقة للتصفية الحالية.</p>
      <button
        type="button"
        class="text-xs font-bold text-primary hover:underline cursor-pointer"
        @click="resetLocalFilters"
      >
        عرض كل الطاولات
      </button>
    </div>

    <!-- 4. شبكة بطاقات الطاولات اللمسية -->
    <div
      v-else
      class="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5 content-start pb-2 custom-scrollbar"
    >
      <div
        v-for="table in filteredTables"
        :key="table.id"
        role="button"
        tabindex="0"
        class="group relative rounded-2xl border-2 p-3 text-right transition-all duration-150 flex flex-col justify-between gap-2 min-h-[126px] select-none"
        :class="getTableCardClasses(table)"
        @click="onCardClick(table)"
        @keydown.enter.prevent="onCardClick(table)"
      >
        <!-- الصف العلوي: اسم الطاولة + شارة الحالة -->
        <div class="flex items-start justify-between gap-1.5">
          <div class="min-w-0">
            <div class="text-sm font-black leading-tight truncate" :class="getTableTitleClass(table)">
              {{ table.name }}
            </div>
            <div v-if="table.section" class="text-[10px] font-bold text-text-muted truncate mt-0.5">
              {{ table.section }}
            </div>
          </div>

          <span
            class="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0"
            :class="getStatusPillClass(table)"
          >
            {{ getStatusPillLabel(table) }}
          </span>
        </div>

        <!-- الوسط: بيانات الطلب المفتوح أو رسالة متاحة -->
        <div v-if="table.is_occupied && table.active_order" class="space-y-1">
          <div class="text-base font-mono font-black text-amber-700 dark:text-amber-300 leading-none">
            {{ formatCurrency(table.active_order.total_amount || 0) }}
            <span v-if="beforeOffers" class="font-sans text-[10px] font-bold text-text-muted">
              قبل العروض
            </span>
          </div>
          <div class="flex items-center justify-between gap-1 text-[10px] font-bold text-text-muted">
            <span>{{ table.active_order.items_count || 0 }} أصناف</span>
            <span class="font-mono">{{ formatElapsed(table.active_order.elapsed_minutes) }}</span>
          </div>
        </div>

        <div v-else class="flex items-center justify-between text-[11px] text-text-muted py-1">
          <span class="font-bold text-emerald-600 dark:text-emerald-400">
            {{ hasPendingCartItems ? 'اضغط لفتح الطاولة' : 'جاهزة للاستقبال' }}
          </span>
          <span class="text-[10px] font-mono">{{ table.capacity }} مقاعد</span>
        </div>

        <!-- الذيل: إجراء سريع حسب الحالة -->
        <div
          class="pt-2 border-t flex items-center justify-between gap-1.5"
          :class="
            table.is_occupied
              ? 'border-amber-300/60 dark:border-amber-500/30'
              : 'border-surface-border/70'
          "
        >
          <!-- حالة: السلة بها أصناف جديدة (إضافة سريعة) -->
          <template v-if="hasPendingCartItems && !isEditingDraft">
            <span
              class="w-full text-center py-1 rounded-lg text-[11px] font-black"
              :class="
                table.is_occupied
                  ? 'bg-amber-500 text-white'
                  : 'bg-primary text-white'
              "
            >
              {{ table.is_occupied ? '+ إضافة للطاولة' : 'فتح وتسكين الطلب' }}
            </span>
          </template>

          <!-- حالة: وضع نقل الطاولة -->
          <template v-else-if="transferMode">
            <span
              class="w-full text-center py-1 rounded-lg text-[11px] font-black"
              :class="
                table.is_occupied
                  ? 'bg-surface-ground text-text-muted'
                  : 'bg-emerald-600 text-white'
              "
            >
              {{
                Number(table.id) === Number(activeTableId)
                  ? 'الطاولة الحالية'
                  : table.is_occupied
                    ? 'مشغولة'
                    : 'نقل إلى هنا ↵'
              }}
            </span>
          </template>

          <!-- حالة: طاولة مشغولة عادية (استدعاء + تحصيل فوري) -->
          <template v-else-if="table.is_occupied">
            <span class="text-[10px] font-bold text-text-secondary truncate">
              {{
                Number(table.id) === Number(activeTableId) ? 'مفتوحة بالسلة' : 'اضغط للتفاصيل'
              }}
            </span>
            <button
              type="button"
              :disabled="busy"
              class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black transition-colors cursor-pointer shrink-0 shadow-2xs disabled:opacity-50"
              title="تحصيل وإغلاق الطاولة مباشرة"
              @click.stop="$emit('quick-checkout-table', table)"
            >
              تحصيل
            </button>
          </template>

          <!-- حالة: طاولة متاحة والسلة فارغة -->
          <template v-else>
            <span class="text-[10px] font-bold text-text-muted">اضغط لبدء طلب</span>
            <span v-if="table.code" class="text-[10px] font-mono text-text-muted" dir="ltr">
              {{ table.code }}
            </span>
          </template>
        </div>

        <!-- غطاء تحميل عند تنفيذ العملية على هذه الطاولة -->
        <div
          v-if="busy && busyTableId === table.id"
          class="absolute inset-0 rounded-2xl bg-surface-card/80 backdrop-blur-[1px] flex items-center justify-center"
        >
          <ArrowPathIcon class="w-6 h-6 text-primary animate-spin" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ArrowPathIcon, Squares2X2Icon } from '@heroicons/vue/24/outline'
import { formatCurrency } from '@/utils/formatters'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps({
  tables: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
  busyTableId: { type: [Number, String, null], default: null },
  activeTableId: { type: [Number, String, null], default: null },
  activeDraftId: { type: [Number, String, null], default: null },
  cartItemsCount: { type: Number, default: 0 },
  cartGrandTotal: { type: Number, default: 0 },
  transferMode: { type: Boolean, default: false },
  canManageTables: { type: Boolean, default: false },
  generatingQuickTables: { type: Boolean, default: false },
  beforeOffers: { type: Boolean, default: false },
})

const emit = defineEmits([
  'select-table',
  'quick-checkout-table',
  'refresh',
  'cancel-transfer',
  'quick-generate-tables',
  'back-to-menu',
])

const statusFilter = ref('all')
const sectionFilter = ref('')

const isEditingDraft = computed(() => Boolean(props.activeDraftId))
const hasPendingCartItems = computed(() => props.cartItemsCount > 0)

const occupiedCount = computed(() => props.tables.filter((t) => t.is_occupied).length)
const freeCount = computed(() => props.tables.length - occupiedCount.value)

const sections = computed(() => {
  const set = new Set()
  props.tables.forEach((t) => {
    if (t.section && String(t.section).trim()) {
      set.add(String(t.section).trim())
    }
  })
  return Array.from(set)
})

const filteredTables = computed(() => {
  return props.tables.filter((t) => {
    if (props.transferMode && t.is_occupied && Number(t.id) !== Number(props.activeTableId)) {
      return false
    }
    if (statusFilter.value === 'free' && t.is_occupied) return false
    if (statusFilter.value === 'occupied' && !t.is_occupied) return false
    if (sectionFilter.value && (t.section || '').trim() !== sectionFilter.value) return false
    return true
  })
})

const contextBannerText = computed(() => {
  if (props.transferMode) {
    return 'وضع نقل الطاولة: اختر أي طاولة متاحة (فارغة) لنقل الطلب المفتوح إليها فوراً.'
  }
  if (hasPendingCartItems.value && !isEditingDraft.value) {
    return `السلة بها (${props.cartItemsCount} أصناف — ${formatCurrency(props.cartGrandTotal)}): اضغط على طاولة متاحة لفتحها، أو على طاولة مشغولة للإضافة عليها مباشرة.`
  }
  if (isEditingDraft.value) {
    return 'أنت تستعرض طاولة مفتوحة حالياً: اضغط على نفس الطاولة لحفظ التعديلات، أو على طاولة فارغة لنقل الطلب.'
  }
  return 'اختر طاولة مشغولة لاستعراضها أو تحصيلها مباشرة، أو طاولة متاحة لبدء طلب جديد.'
})

const contextBannerClasses = computed(() => {
  if (props.transferMode) {
    return 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-500/40 text-blue-800 dark:text-blue-200'
  }
  if (hasPendingCartItems.value && !isEditingDraft.value) {
    return 'bg-primary/10 border-primary/40 text-primary'
  }
  return 'bg-surface-card border-surface-border text-text-secondary'
})

const contextDotClass = computed(() => {
  if (props.transferMode) return 'bg-blue-500 animate-pulse'
  if (hasPendingCartItems.value && !isEditingDraft.value) return 'bg-primary animate-pulse'
  return 'bg-emerald-500'
})

const getTableCardClasses = (table) => {
  if (props.busy) {
    return 'opacity-70 pointer-events-none bg-surface-card border-surface-border'
  }
  const isCurrent = Number(table.id) === Number(props.activeTableId)
  if (isCurrent) {
    return 'bg-primary/10 border-primary ring-2 ring-primary/25 shadow-md cursor-pointer'
  }
  if (table.is_occupied) {
    return 'bg-amber-50/75 dark:bg-amber-950/30 border-amber-400/80 dark:border-amber-500/50 hover:border-amber-500 hover:shadow-md cursor-pointer active:scale-[0.98]'
  }
  return 'bg-surface-card border-surface-border hover:border-primary/70 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/15 hover:shadow-sm cursor-pointer active:scale-[0.98]'
}

const getTableTitleClass = (table) => {
  if (Number(table.id) === Number(props.activeTableId)) return 'text-primary'
  if (table.is_occupied) return 'text-amber-900 dark:text-amber-200'
  return 'text-text-primary'
}

const getStatusPillClass = (table) => {
  if (Number(table.id) === Number(props.activeTableId)) {
    return 'bg-primary text-white'
  }
  if (table.is_occupied) {
    return 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-400/50'
  }
  return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40'
}

const getStatusPillLabel = (table) => {
  if (Number(table.id) === Number(props.activeTableId)) return 'نشطة'
  return table.is_occupied ? 'مشغولة' : 'متاحة'
}

const formatElapsed = (minutes) => {
  const mins = Number(minutes) || 0
  if (mins < 1) return 'الآن'
  if (mins < 60) return `منذ ${mins} د`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m > 0 ? `منذ ${h} س ${m} د` : `منذ ${h} س`
}

const resetLocalFilters = () => {
  statusFilter.value = 'all'
  sectionFilter.value = ''
}

const onCardClick = (table) => {
  if (props.busy) return
  emit('select-table', table)
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: rgb(var(--color-surface-border));
  border-radius: 20px;
}
</style>
