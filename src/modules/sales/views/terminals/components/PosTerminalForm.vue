<!-- src/modules/sales/views/terminals/components/PosTerminalForm.vue -->
<template>
  <div class="space-y-5">
    <!-- شريط التبويبات -->
    <div
      class="flex items-center gap-2 p-1.5 rounded-xl bg-surface-ground border border-surface-border"
      role="tablist"
    >
      <button
        type="button"
        role="tab"
        :aria-selected="currentTab === 'basic'"
        :aria-pressed="currentTab === 'basic'"
        class="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer border"
        :class="
          currentTab === 'basic'
            ? 'bg-surface-section text-primary border-primary/40 shadow-sm'
            : 'bg-transparent text-text-secondary border-transparent hover:text-text-primary'
        "
        @click="setActiveTab('basic')"
      >
        <ComputerDesktopIcon class="w-4 h-4 shrink-0" />
        <span>الأساسيات والربط المالي</span>
        <span
          v-if="hasBasicErrors"
          class="w-2 h-2 rounded-full bg-danger shrink-0"
          title="توجد حقول تحتاج مراجعة في هذا التبويب"
        ></span>
      </button>

      <button
        type="button"
        role="tab"
        :aria-selected="currentTab === 'advanced'"
        :aria-pressed="currentTab === 'advanced'"
        class="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer border"
        :class="
          currentTab === 'advanced'
            ? 'bg-surface-section text-primary border-primary/40 shadow-sm'
            : 'bg-transparent text-text-secondary border-transparent hover:text-text-primary'
        "
        @click="setActiveTab('advanced')"
      >
        <AdjustmentsHorizontalIcon class="w-4 h-4 shrink-0" />
        <span>العزل والخصائص المتقدمة</span>
        <span
          v-if="hasAdvancedErrors"
          class="w-2 h-2 rounded-full bg-danger shrink-0"
          title="توجد حقول تحتاج مراجعة في هذا التبويب"
        ></span>
      </button>
    </div>

    <!-- =================================================== -->
    <!-- التبويب الأول: الأساسيات والربط المالي              -->
    <!-- =================================================== -->
    <div v-show="currentTab === 'basic'" class="space-y-5">
      <!-- اختيار وضع تشغيل الكاشير -->
      <div class="space-y-2">
        <label class="block text-sm font-bold text-text-secondary"> وضع تشغيل شاشة الكاشير </label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            :aria-pressed="modelValue.ui_mode === 'retail_barcode'"
            class="flex items-start gap-3 p-3.5 rounded-xl border text-right transition-all cursor-pointer"
            :class="
              modelValue.ui_mode === 'retail_barcode'
                ? 'border-primary bg-primary/5 ring-1 ring-primary/25'
                : 'border-surface-border bg-surface-card hover:border-primary/50'
            "
            @click="selectUiMode('retail_barcode')"
          >
            <div
              class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
              :class="
                modelValue.ui_mode === 'retail_barcode'
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-ground text-text-muted'
              "
            >
              <QrCodeIcon class="w-5 h-5" />
            </div>
            <div class="min-w-0">
              <div class="text-sm font-bold text-text-primary">سوبرماركت / باركود</div>
              <p class="text-[11px] text-text-muted mt-0.5 leading-relaxed">
                تركيز دائم على مسح الباركود، جدول سلة سريع، ولوحة أصناف سريعة اختيارية.
              </p>
            </div>
          </button>

          <button
            type="button"
            :aria-pressed="modelValue.ui_mode === 'touch_menu'"
            class="flex items-start gap-3 p-3.5 rounded-xl border text-right transition-all cursor-pointer"
            :class="
              modelValue.ui_mode === 'touch_menu'
                ? 'border-primary bg-primary/5 ring-1 ring-primary/25'
                : 'border-surface-border bg-surface-card hover:border-primary/50'
            "
            @click="selectUiMode('touch_menu')"
          >
            <div
              class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
              :class="
                modelValue.ui_mode === 'touch_menu'
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-ground text-text-muted'
              "
            >
              <Squares2X2Icon class="w-5 h-5" />
            </div>
            <div class="min-w-0">
              <div class="text-sm font-bold text-text-primary">مطعم / منيو لمس</div>
              <p class="text-[11px] text-text-muted mt-0.5 leading-relaxed">
                تبويبات تصنيفات وبطاقات لمس كبيرة، مع دعم الطاولات وأنواع الطلب والتوصيل.
              </p>
            </div>
          </button>
        </div>
        <p v-if="getFieldError('ui_mode')" class="text-xs font-medium text-danger">
          {{ getFieldError('ui_mode') }}
        </p>
      </div>

      <!-- الحقول الأساسية -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- اسم نقطة البيع -->
        <div>
          <AppInput
            id="terminal-name"
            type="text"
            label="اسم نقطة البيع *"
            :model-value="modelValue.name"
            placeholder="مثال: كاشير السوبرماركت 1، كاشير المطعم..."
            required
            @update:model-value="updateField('name', $event)"
          />
          <p v-if="getFieldError('name')" class="mt-1 text-xs font-medium text-danger">
            {{ getFieldError('name') }}
          </p>
        </div>

        <!-- رمز/كود نقطة البيع -->
        <div>
          <AppInput
            id="terminal-code"
            type="text"
            label="كود النقطة (اختياري)"
            :model-value="modelValue.code"
            placeholder="مثال: POS-01"
            dir="ltr"
            input-class="font-mono"
            @update:model-value="updateField('code', $event)"
          />
          <p v-if="getFieldError('code')" class="mt-1 text-xs font-medium text-danger">
            {{ getFieldError('code') }}
          </p>
        </div>

        <!-- المستودع (إجباري) -->
        <div>
          <AppDropdown
            id="terminal-warehouse"
            label="المستودع المرتبط *"
            :model-value="modelValue.warehouse_id"
            :options="warehouseOptions"
            option-label="name"
            option-value="id"
            placeholder="اختر المستودع..."
            :loading="warehouseLoading"
            :show-clear="false"
            required
            @update:model-value="updateField('warehouse_id', $event)"
          />
          <p v-if="getFieldError('warehouse_id')" class="mt-1 text-xs font-medium text-danger">
            {{ getFieldError('warehouse_id') }}
          </p>
          <p v-else class="mt-1 text-[11px] text-text-muted">
            تُخصم المبيعات وتُفحص الأرصدة تلقائياً من هذا المستودع.
          </p>
        </div>

        <!-- العميل الافتراضي -->
        <div>
          <CustomerDropdown
            id="terminal-default-partner"
            label="العميل الافتراضي (البيع النقدي)"
            :model-value="modelValue.default_partner_id"
            placeholder="اختر العميل النقدي الافتراضي..."
            :show-clear="true"
            @update:model-value="updateField('default_partner_id', $event || null)"
          />
          <p
            v-if="getFieldError('default_partner_id')"
            class="mt-1 text-xs font-medium text-danger"
          >
            {{ getFieldError('default_partner_id') }}
          </p>
        </div>

        <!-- الصندوق النقدي -->
        <div>
          <AppDropdown
            id="terminal-box"
            label="الصندوق النقدي (الخزينة)"
            :model-value="modelValue.box_id"
            :options="boxOptions"
            option-label="displayName"
            option-value="id"
            placeholder="اختر الصندوق النقدي..."
            :loading="boxLoading"
            :show-clear="true"
            @update:model-value="updateField('box_id', $event || null)"
          />
          <p v-if="getFieldError('box_id')" class="mt-1 text-xs font-medium text-danger">
            {{ getFieldError('box_id') }}
          </p>
        </div>

        <!-- الحساب البنكي -->
        <div>
          <AppDropdown
            id="terminal-bank-account"
            label="الحساب البنكي (الشبكة / التحويل)"
            :model-value="modelValue.bank_account_id"
            :options="bankAccountOptions"
            option-label="displayName"
            option-value="id"
            placeholder="اختر الحساب البنكي..."
            :loading="bankAccountLoading"
            :show-clear="true"
            @update:model-value="updateField('bank_account_id', $event || null)"
          />
          <p v-if="getFieldError('bank_account_id')" class="mt-1 text-xs font-medium text-danger">
            {{ getFieldError('bank_account_id') }}
          </p>
        </div>
      </div>

      <!-- حالة تفعيل نقطة البيع -->
      <div
        class="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-surface-ground/70 border border-surface-border"
      >
        <div>
          <div class="text-sm font-bold text-text-primary">تفعيل نقطة البيع</div>
          <p class="text-xs text-text-muted mt-0.5">
            إيقاف التفعيل يمنع فتح ورديات جديدة على هذه النقطة دون حذف سجلها التاريخي.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          :aria-checked="Boolean(modelValue.is_active)"
          class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/30"
          :class="modelValue.is_active ? 'bg-primary' : 'bg-surface-border'"
          @click="updateField('is_active', !modelValue.is_active)"
        >
          <span
            class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200"
            :class="modelValue.is_active ? '-translate-x-6' : '-translate-x-1'"
          ></span>
        </button>
      </div>
    </div>

    <!-- =================================================== -->
    <!-- التبويب الثاني: العزل والخصائص المتقدمة              -->
    <!-- =================================================== -->
    <div v-show="currentTab === 'advanced'" class="space-y-5">
      <!-- مركز التكلفة وقائمة الأسعار -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <AppDropdown
            id="terminal-cost-center"
            label="مركز التكلفة"
            :model-value="modelValue.cost_center_id"
            :options="costCenterOptions"
            option-label="displayName"
            option-value="id"
            placeholder="اختر مركز التكلفة (لتحليل أرباح النشاط)..."
            :loading="costCenterLoading"
            :show-clear="true"
            @update:model-value="updateField('cost_center_id', $event || null)"
          />
          <p v-if="getFieldError('cost_center_id')" class="mt-1 text-xs font-medium text-danger">
            {{ getFieldError('cost_center_id') }}
          </p>
          <p v-else class="mt-1 text-[11px] text-text-muted">
            يُمرَّر تلقائياً لحسابات قائمة الدخل لفصل ربحية السوبرماركت عن المطعم.
          </p>
        </div>

        <div>
          <AppDropdown
            id="terminal-price-list"
            label="قائمة الأسعار"
            :model-value="modelValue.price_list_id"
            :options="priceListOptions"
            option-label="name"
            option-value="id"
            placeholder="الافتراضية (السعر الأساسي للأصناف)"
            :loading="priceListLoading"
            :show-clear="true"
            @update:model-value="updateField('price_list_id', $event || null)"
          />
          <p v-if="getFieldError('price_list_id')" class="mt-1 text-xs font-medium text-danger">
            {{ getFieldError('price_list_id') }}
          </p>
        </div>
      </div>

      <!-- عزل التصنيفات والمستخدمين -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <AppCategoryTreeSelect
            id="terminal-allowed-categories"
            label="التصنيفات المسموحة للبيع"
            multiple
            :model-value="modelValue.allowed_category_ids || []"
            :categories="categoryOptions"
            placeholder="كل التصنيفات (اتركه فارغاً للسماح بالكل)"
            search-placeholder="ابحث باسم التصنيف أو الكود..."
            :loading="categoryLoading"
            :error="getFieldError('allowed_category_ids')"
            hint="ترك الحقل فارغاً يعني إتاحة جميع الأصناف القابلة للبيع (مناسب للأنشطة البسيطة)."
            @update:model-value="updateField('allowed_category_ids', $event)"
          />
        </div>

        <div>
          <AppMultiSelect
            id="terminal-allowed-users"
            label="المستخدمون المصرّح لهم بالتشغيل"
            :model-value="modelValue.allowed_user_ids || []"
            :options="userOptions"
            option-label="displayName"
            option-value="id"
            placeholder="كل المستخدمين (اتركه فارغاً للسماح بالكل)"
            filter-placeholder="ابحث باسم المستخدم..."
            :loading="usersLoading"
            :error="getFieldError('allowed_user_ids')"
            hint="ترك الحقل فارغاً يسمح لأي كاشير لديه صلاحية بفتح وردية على هذه النقطة."
            @update:model-value="updateField('allowed_user_ids', $event)"
          />
        </div>
      </div>

      <!-- الرقابة المخزنية ومستودع خصم مكونات الوصفات (BOM) -->
      <div class="rounded-xl border border-surface-border bg-surface-ground/50 p-4 space-y-3.5">
        <div class="pb-2 border-b border-surface-border/70">
          <h4 class="text-sm font-bold text-text-primary">
            الرقابة المخزنية ومستودع المواد الأولية (BOM)
          </h4>
          <p class="text-[11px] text-text-muted mt-0.5">
            تحكّم بمرونة في سلوك نقطة البيع عند نقص الرصيد (للمطاعم والسوبرماركت معاً) ومكان خصم
            خامات الوصفات.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <button
            v-for="modeOpt in stockEnforcementOptions"
            :key="modeOpt.value"
            type="button"
            :aria-pressed="currentStockEnforcementMode === modeOpt.value"
            class="p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col gap-1"
            :class="
              currentStockEnforcementMode === modeOpt.value
                ? 'border-primary bg-primary/8 ring-1 ring-primary/25 shadow-2xs'
                : 'border-surface-border bg-surface-section hover:border-primary/50'
            "
            @click="updateSetting('stock_enforcement_mode', modeOpt.value)"
          >
            <div class="flex items-center justify-between gap-1.5">
              <span
                class="text-xs font-extrabold"
                :class="
                  currentStockEnforcementMode === modeOpt.value
                    ? 'text-primary'
                    : 'text-text-primary'
                "
              >
                {{ modeOpt.label }}
              </span>
              <span
                v-if="modeOpt.badge"
                class="text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0"
                :class="
                  currentStockEnforcementMode === modeOpt.value
                    ? 'bg-primary text-white'
                    : 'bg-surface-ground text-text-muted border border-surface-border'
                "
              >
                {{ modeOpt.badge }}
              </span>
            </div>
            <p class="text-[11px] text-text-muted leading-snug">{{ modeOpt.description }}</p>
          </button>
        </div>

        <p v-if="getFieldError('settings.stock_enforcement_mode')" class="text-xs font-medium text-danger">
          {{ getFieldError('settings.stock_enforcement_mode') }}
        </p>

        <div>
          <AppDropdown
            id="terminal-bom-warehouse"
            label="مستودع خصم المواد الأولية للوصفات BOM (اختياري)"
            :model-value="modelValue.bom_warehouse_id"
            :options="warehouseOptions"
            option-label="name"
            option-value="id"
            placeholder="نفس المستودع الرئيسي لنقطة البيع (افتراضي)"
            :loading="warehouseLoading"
            :show-clear="true"
            @update:model-value="updateField('bom_warehouse_id', $event || null)"
          />
          <p v-if="getFieldError('bom_warehouse_id')" class="mt-1 text-xs font-medium text-danger">
            {{ getFieldError('bom_warehouse_id') }}
          </p>
          <p v-else class="mt-1 text-[11px] text-text-muted">
            مفيد عند فصل مخزن الصالة (للمشروبات المعلبة) عن مخزن المطبخ (للمواد الخام). اتركه
            فارغاً للخصم من نفس المستودع الرئيسي للنقطة.
          </p>
        </div>
      </div>

      <!-- مفاتيح تبديل خصائص شاشة الكاشير (settings) -->
      <div class="rounded-xl border border-surface-border bg-surface-ground/50 p-4 space-y-3">
        <div
          class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-surface-border/70"
        >
          <div>
            <h4 class="text-sm font-bold text-text-primary">خصائص واجهة الكاشير</h4>
            <p class="text-[11px] text-text-muted mt-0.5">
              تحكّم في الخيارات التي تظهر للكاشير لتبقى الشاشة نظيفة ومناسبة لطبيعة النشاط.
            </p>
          </div>

          <button
            type="button"
            class="text-xs font-bold text-primary hover:text-primary-dark transition-colors cursor-pointer"
            @click="applyModeDefaults(modelValue.ui_mode)"
          >
            استعادة افتراضيات الوضع الحالي
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            v-for="item in settingDefinitions"
            :key="item.key"
            class="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-section border border-surface-border/80"
          >
            <div class="min-w-0">
              <div class="text-xs font-bold text-text-primary">{{ item.label }}</div>
              <p class="text-[11px] text-text-muted mt-0.5 leading-snug">{{ item.description }}</p>
            </div>

            <button
              type="button"
              role="switch"
              :aria-checked="Boolean(modelValue.settings?.[item.key])"
              class="relative inline-flex h-5 w-10 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/30"
              :class="modelValue.settings?.[item.key] ? 'bg-primary' : 'bg-surface-border'"
              @click="toggleSetting(item.key)"
            >
              <span
                class="inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200"
                :class="modelValue.settings?.[item.key] ? '-translate-x-5' : '-translate-x-1'"
              ></span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import {
  AdjustmentsHorizontalIcon,
  ComputerDesktopIcon,
  QrCodeIcon,
  Squares2X2Icon,
} from '@heroicons/vue/24/outline'

import { useWarehouseStore } from '@/modules/inventory/stores/warehouseStore'
import { useBoxStore } from '@/modules/accounting/stores/boxStore'
import { useBankAccountStore } from '@/modules/accounting/stores/bankAccountStore'
import { useCostCenterStore } from '@/modules/accounting/stores/costCenterStore'
import { usePriceListStore } from '@/modules/inventory/stores/priceListStore'
import { useCategoryStore } from '@/modules/inventory/stores/categoryStore'
import userService from '@/services/userService'

import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppMultiSelect from '@/components/ui/AppMultiSelect.vue'
import AppCategoryTreeSelect from '@/components/ui/AppCategoryTreeSelect.vue'
import CustomerDropdown from '@/modules/sales/forms/CustomerDropdown.vue'

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
  errors: {
    type: Object,
    default: () => ({}),
  },
  isEditMode: {
    type: Boolean,
    default: false,
  },
  activeTab: {
    type: String,
    default: 'basic',
  },
})

const emit = defineEmits(['update:modelValue', 'update:activeTab'])

// -- إدارة التبويب النشط --
const internalTab = ref(props.activeTab)
const currentTab = computed(() => props.activeTab || internalTab.value)

const setActiveTab = (tab) => {
  internalTab.value = tab
  emit('update:activeTab', tab)
}

// -- الـ Stores المرجعية --
const warehouseStore = useWarehouseStore()
const boxStore = useBoxStore()
const bankAccountStore = useBankAccountStore()
const costCenterStore = useCostCenterStore()
const priceListStore = usePriceListStore()
const categoryStore = useCategoryStore()

const { warehouses, loading: warehouseLoading } = storeToRefs(warehouseStore)
const { boxes, loading: boxLoading } = storeToRefs(boxStore)
const { bankAccounts, loading: bankAccountLoading } = storeToRefs(bankAccountStore)
const { activeCostCenters, loading: costCenterLoading } = storeToRefs(costCenterStore)
const { priceLists, loading: priceListLoading } = storeToRefs(priceListStore)
const { categories, loading: categoryLoading } = storeToRefs(categoryStore)

// -- قائمة المستخدمين النشطين (جلب كل الصفحات لأن UserController يثبت paginate(15)) --
const allActiveUsers = ref([])
const usersLoading = ref(false)

const fetchAllActiveUsers = async () => {
  usersLoading.value = true
  try {
    const collected = []
    let page = 1
    let lastPage = 1

    do {
      const response = await userService.get(page, { status: 'active' })
      const items = response.data?.data || []
      collected.push(...items)
      lastPage = Number(response.data?.meta?.last_page || 1)
      page += 1
    } while (page <= lastPage && page <= 20)

    allActiveUsers.value = collected
  } catch (err) {
    console.error('فشل في تحميل قائمة المستخدمين النشطين:', err)
    allActiveUsers.value = []
  } finally {
    usersLoading.value = false
  }
}

// -- تجهيز الخيارات للقوائم --
const warehouseOptions = computed(() =>
  (warehouses.value || []).filter((w) => w.is_active !== false && w.is_active !== 0),
)

const boxOptions = computed(() =>
  (boxes.value || [])
    .filter((b) => b.is_active !== false && b.is_active !== 0)
    .map((b) => ({
      ...b,
      displayName: b.code ? `[${b.code}] ${b.name}` : b.name,
    })),
)

const bankAccountOptions = computed(() =>
  (bankAccounts.value || [])
    .filter((b) => b.is_active !== false && b.is_active !== 0)
    .map((b) => {
      const title =
        b.bank_name && b.account_name
          ? `${b.bank_name} - ${b.account_name}`
          : b.account_name || b.bank_name || b.name || `حساب #${b.id}`
      const suffix = b.account_number ? ` (${b.account_number})` : ''
      return {
        ...b,
        displayName: `${title}${suffix}`,
      }
    }),
)

const costCenterOptions = computed(() =>
  (activeCostCenters.value || []).map((cc) => ({
    ...cc,
    displayName: cc.code ? `[${cc.code}] ${cc.name}` : cc.name,
  })),
)

const priceListOptions = computed(() =>
  (priceLists.value || []).filter((pl) => pl.is_active !== false && pl.is_active !== 0),
)

const categoryOptions = computed(() =>
  (categories.value || []).filter((c) => c.is_active !== false && c.is_active !== 0),
)

const userOptions = computed(() =>
  (allActiveUsers.value || []).map((u) => {
    const baseName = u.full_name || u.username || `مستخدم #${u.id}`
    const displayName = u.username && u.full_name ? `${u.full_name} (${u.username})` : baseName
    return {
      ...u,
      displayName,
    }
  }),
)

// -- خيارات سياسة الرقابة المخزنية عند البيع --
const stockEnforcementOptions = [
  {
    value: 'strict',
    label: 'منع صارم للكل',
    badge: 'سوبرماركت',
    description: 'يمنع ترحيل الفاتورة عند نقص رصيد أي صنف مخزني أو أي مادة خام ضمن الوصفة.',
  },
  {
    value: 'allow_bom_negative',
    label: 'صارم للجاهز · مرن للوصفات',
    badge: 'مُوصى للمطاعم',
    description:
      'يمنع بيع الصنف الجاهز/المعلّب بدون رصيد، ويسمح ببيع وجبات BOM مع تسجيل فارق الخامات بالسالب للمراجعة.',
  },
  {
    value: 'allow_all_negative',
    label: 'سماح بالسالب للكل',
    badge: 'مرونة كاملة',
    description: 'لا يُوقف الكاشير أبداً مع تسجيل كامل الحركات السالبة للمطابقة في الجرد.',
  },
]

// -- تعريفات مفاتيح إعدادات الواجهة الستة --
const settingDefinitions = [
  {
    key: 'enable_order_types',
    label: 'أنواع الطلب',
    description: 'إظهار خيار (محلي / سفري / توصيل) في شاشة الكاشير.',
  },
  {
    key: 'enable_tables',
    label: 'إدارة الطاولات',
    description: 'تفعيل إدخال رقم/اسم الطاولة وفتح طاولات معلّقة.',
  },
  {
    key: 'enable_service_charge',
    label: 'رسوم الخدمة',
    description: 'السماح بإضافة رسوم خدمة على طلبات الصالة.',
  },
  {
    key: 'enable_delivery_fee',
    label: 'رسوم التوصيل',
    description: 'إظهار حقل رسوم التوصيل عند اختيار طلبات التوصيل.',
  },
  {
    key: 'enable_quick_items',
    label: 'لوحة الأصناف السريعة',
    description: 'لوحة جانبية قابلة للطي للأصناف المتكررة بدون باركود.',
  },
  {
    key: 'auto_print_receipt',
    label: 'الطباعة التلقائية للإيصال',
    description: 'فتح/إرسال أمر طباعة الإيصال فور إتمام التحصيل.',
  },
]

// مطابقة تماماً لدالة getEffectiveSettings() في PosTerminal.php
const getDefaultSettingsByMode = (mode) => {
  const isTouchMenu = mode === 'touch_menu'
  return {
    enable_order_types: isTouchMenu,
    enable_tables: isTouchMenu,
    enable_service_charge: isTouchMenu,
    enable_delivery_fee: isTouchMenu,
    enable_quick_items: !isTouchMenu,
    auto_print_receipt: true,
    stock_enforcement_mode: isTouchMenu ? 'allow_bom_negative' : 'strict',
  }
}

const currentStockEnforcementMode = computed(() => {
  const defaults = getDefaultSettingsByMode(props.modelValue.ui_mode)
  return props.modelValue.settings?.stock_enforcement_mode || defaults.stock_enforcement_mode
})

const updateSetting = (key, value) => {
  const currentSettings =
    props.modelValue.settings || getDefaultSettingsByMode(props.modelValue.ui_mode)
  emit('update:modelValue', {
    ...props.modelValue,
    settings: {
      ...currentSettings,
      [key]: value,
    },
  })
}

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}

const selectUiMode = (mode) => {
  if (props.modelValue.ui_mode === mode) return

  // في وضع الإنشاء نحدّث مفاتيح الإعدادات تلقائياً لتوافق الوضع المختار
  if (!props.isEditMode) {
    emit('update:modelValue', {
      ...props.modelValue,
      ui_mode: mode,
      settings: getDefaultSettingsByMode(mode),
    })
  } else {
    updateField('ui_mode', mode)
  }
}

const applyModeDefaults = (mode) => {
  emit('update:modelValue', {
    ...props.modelValue,
    settings: getDefaultSettingsByMode(mode || 'retail_barcode'),
  })
}

const toggleSetting = (key) => {
  const currentSettings =
    props.modelValue.settings || getDefaultSettingsByMode(props.modelValue.ui_mode)
  emit('update:modelValue', {
    ...props.modelValue,
    settings: {
      ...currentSettings,
      [key]: !currentSettings[key],
    },
  })
}

// -- استخراج أخطاء التحقق وتمييز التبويب الذي يحتوي خطأ --
const getFieldError = (field) => {
  if (!props.errors) return ''
  if (props.errors[field]) {
    const err = props.errors[field]
    return Array.isArray(err) ? err[0] : err
  }
  const nestedKey = Object.keys(props.errors).find((k) => k.startsWith(`${field}.`))
  if (nestedKey) {
    const err = props.errors[nestedKey]
    return Array.isArray(err) ? err[0] : err
  }
  return ''
}

const basicErrorFields = [
  'name',
  'code',
  'warehouse_id',
  'box_id',
  'bank_account_id',
  'default_partner_id',
  'ui_mode',
  'is_active',
]

const advancedErrorFields = [
  'bom_warehouse_id',
  'cost_center_id',
  'price_list_id',
  'allowed_category_ids',
  'allowed_user_ids',
  'settings',
]

const hasBasicErrors = computed(() => basicErrorFields.some((f) => Boolean(getFieldError(f))))
const hasAdvancedErrors = computed(() => advancedErrorFields.some((f) => Boolean(getFieldError(f))))

// -- تحميل البيانات المرجعية بالتوازي عند فتح النموذج --
onMounted(() => {
  const tasks = []

  if (!warehouses.value || warehouses.value.length === 0) {
    tasks.push(warehouseStore.fetchWarehouses({ per_page: 100 }))
  }
  if (!boxes.value || boxes.value.length === 0) {
    tasks.push(boxStore.fetchBoxes({ per_page: 100 }))
  }
  if (!bankAccounts.value || bankAccounts.value.length === 0) {
    tasks.push(bankAccountStore.fetchBankAccounts({ per_page: 100 }))
  }
  if (!costCenterStore.costCenters || costCenterStore.costCenters.length === 0) {
    tasks.push(costCenterStore.fetchCostCenters({ per_page: 200 }))
  }
  if (!priceLists.value || priceLists.value.length === 0) {
    tasks.push(priceListStore.fetchPriceLists({ per_page: 100 }))
  }
  if (!categories.value || categories.value.length === 0) {
    tasks.push(categoryStore.fetchCategories({ is_active: 1 }))
  }

  tasks.push(fetchAllActiveUsers())

  Promise.allSettled(tasks)
})
</script>
