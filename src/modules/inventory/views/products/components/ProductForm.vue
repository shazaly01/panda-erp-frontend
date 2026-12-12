<!--src\modules\inventory\views\products\components\ProductForm.vue-->
<template>
  <div class="space-y-4 text-right font-sans" dir="rtl">
    <!-- ========================================================= -->
    <!-- رأس حرف T: سطر واحد عريض لاسم الصنف وطبيعته وحالته -->
    <!-- ========================================================= -->
    <div
      class="p-4 bg-surface-header rounded-xl border border-surface-border border-t-4 border-t-primary shadow-sm transition-colors duration-200"
    >
      <div class="flex flex-col lg:flex-row lg:items-end gap-3.5">
        <!-- 1. اسم الصنف / المنتج (يأخذ كامل المساحة المتبقية) -->
        <div class="flex-1 min-w-0">
          <AppInput
            id="product-name"
            type="text"
            label="اسم الصنف / المنتج *"
            :model-value="modelValue.name"
            @update:model-value="updateField('name', $event)"
            placeholder="أدخل اسم الصنف أو المنتج..."
            required
          />
        </div>

        <!-- 2. طبيعة الصنف -->
        <div class="w-full lg:w-64 shrink-0" :title="currentTypeHint">
          <AppDropdown
            id="product-type"
            label="طبيعة الصنف *"
            :model-value="modelValue.type"
            :options="productTypeOptions"
            @update:model-value="handleTypeChange"
          />
        </div>

        <!-- 3. مفاتيح الحالة والإتاحة المدمجة في نفس السطر -->
        <div class="flex items-center gap-2 shrink-0">
          <!-- نشط -->
          <label
            class="flex-1 lg:flex-initial h-[42px] px-3 rounded-lg bg-surface-section dark:bg-surface-ground/85 border border-surface-border flex items-center justify-between gap-2.5 cursor-pointer select-none hover:border-primary/70 transition-colors"
            title="حالة تفعيل الصنف في النظام"
          >
            <span class="text-xs font-bold text-text-primary">نشط</span>
            <div class="relative inline-flex items-center shrink-0">
              <input
                type="checkbox"
                :checked="modelValue.is_active ?? true"
                @change="updateField('is_active', $event.target.checked)"
                class="sr-only peer"
              />
              <div
                class="w-9 h-5 bg-surface-border peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/25 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-surface-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"
              ></div>
            </div>
          </label>

          <!-- للبيع -->
          <label
            class="flex-1 lg:flex-initial h-[42px] px-3 rounded-lg bg-surface-section dark:bg-surface-ground/85 border border-surface-border flex items-center justify-between gap-2 cursor-pointer select-none hover:border-primary/70 transition-colors"
            title="متاح للبيع للعملاء"
          >
            <span class="text-xs font-bold text-text-primary">للبيع</span>
            <input
              type="checkbox"
              :checked="modelValue.can_be_sold ?? true"
              @change="handleSaleFlagChange($event.target.checked)"
              class="w-4 h-4 accent-primary rounded border-surface-border focus:ring-primary cursor-pointer"
            />
          </label>

          <!-- للشراء -->
          <label
            class="flex-1 lg:flex-initial h-[42px] px-3 rounded-lg bg-surface-section dark:bg-surface-ground/85 border border-surface-border flex items-center justify-between gap-2 cursor-pointer select-none hover:border-primary/70 transition-colors"
            title="متاح للشراء من الموردين"
          >
            <span class="text-xs font-bold text-text-primary">للشراء</span>
            <input
              type="checkbox"
              :checked="modelValue.can_be_purchased ?? true"
              @change="handlePurchaseFlagChange($event.target.checked)"
              class="w-4 h-4 accent-primary rounded border-surface-border focus:ring-primary cursor-pointer"
            />
          </label>
        </div>
      </div>

      <!-- سياسة الخصم المخزني المباشرة للأصناف المُحضّرة / التجميعية (مرئية فوراً دون فتح تبويبات متقدمة) -->
      <div
        v-if="modelValue.type === 'composite'"
        class="mt-3.5 pt-3.5 border-t border-surface-border/70 space-y-2"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold text-text-primary">
            سياسة الخصم المخزني عند البيع (للمطاعم والتصنيع) *
          </span>
          <span class="text-[11px] text-text-muted">
            اختر كيف يتعامل المخزون مع هذا الصنف عند إغلاق الفاتورة
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <button
            v-for="opt in compositePolicyOptions"
            :key="opt.id"
            type="button"
            :aria-pressed="modelValue.inventory_policy === opt.id"
            @click="handleCompositePolicyChange(opt.id)"
            class="p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col gap-1"
            :class="
              modelValue.inventory_policy === opt.id
                ? 'border-primary bg-primary/8 ring-1 ring-primary/25 shadow-2xs'
                : 'border-surface-border bg-surface-section dark:bg-surface-ground/70 hover:border-primary/50'
            "
          >
            <div class="flex items-center justify-between gap-2">
              <span
                class="text-xs font-extrabold"
                :class="
                  modelValue.inventory_policy === opt.id ? 'text-primary' : 'text-text-primary'
                "
              >
                {{ opt.title }}
              </span>
              <span
                class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                :class="
                  modelValue.inventory_policy === opt.id
                    ? 'bg-primary text-white'
                    : 'bg-surface-card text-text-muted border border-surface-border'
                "
              >
                {{ opt.badge }}
              </span>
            </div>
            <p class="text-[11px] text-text-muted leading-relaxed">
              {{ opt.description }}
            </p>
          </button>
        </div>
      </div>
    </div>

    <!-- ========================================================= -->
    <!-- ساق حرف T: تتوسع تلقائياً للجداول الأفقية (التجميع، الأسعار، حد الأمان) -->
    <!-- ========================================================= -->
    <div
      class="space-y-3.5 transition-all duration-200"
      :class="isWideTab ? 'w-full' : 'max-w-3xl mx-auto'"
    >
      <!-- شريط التبويبات (يظهر فقط عند وجود أكثر من تبويب مرئي أو عند فتح الخيارات المتقدمة) -->
      <div
        v-if="showTabBar"
        class="p-1 bg-surface-section rounded-xl border border-surface-border flex items-center gap-1 overflow-x-auto no-scrollbar shadow-2xs"
        role="tablist"
      >
        <button
          v-for="tab in visibleTabs"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          @click="activeTab = tab.id"
          class="flex-1 min-w-[120px] px-2.5 py-2 rounded-lg text-xs transition-all duration-150 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          :class="
            activeTab === tab.id
              ? 'bg-primary text-white font-bold shadow-xs'
              : 'text-text-secondary hover:text-text-primary hover:bg-surface-ground/70 font-semibold'
          "
        >
          <span>{{ tab.label }}</span>
          <span
            v-if="tab.badge !== null"
            class="px-1.5 py-0.2 text-[10px] font-bold rounded-full"
            :class="activeTab === tab.id ? 'bg-white/25 text-white' : 'bg-primary/15 text-primary'"
          >
            {{ tab.badge }}
          </span>
        </button>

        <!-- زر إظهار / إخفاء التبويبات المتقدمة (يُحفظ في المتصفح) -->
        <button
          type="button"
          @click="toggleAdvancedTabs"
          class="px-3 py-2 rounded-lg text-xs font-bold shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer border"
          :class="
            showAdvancedTabs
              ? 'bg-surface-card text-text-secondary hover:text-text-primary border-surface-border'
              : 'bg-surface-card text-primary hover:bg-primary/10 border-primary/30'
          "
          :title="
            showAdvancedTabs
              ? 'إخفاء التبويبات المتقدمة لتبسيط الشاشة'
              : 'إظهار وحدات التعبئة، قوائم الأسعار، حد الأمان، والسياسات'
          "
        >
          <span>{{ showAdvancedTabs ? 'إخفاء المتقدمة' : 'خيارات متقدمة +' }}</span>
          <span
            v-if="!showAdvancedTabs && advancedTabsDataCount > 0"
            class="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-primary/15 text-primary"
          >
            {{ advancedTabsDataCount }}
          </span>
        </button>
      </div>

      <!-- التاب الأساسي والتسعير (ترتيب عمودي حقل تحت حقل بتباعد مريح) -->
      <div
        v-show="activeTab === 'basic'"
        class="p-5 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-4 transition-colors duration-200"
      >
        <!-- 1. التصنيف المرجعي -->
        <div>
          <AppCategoryTreeSelect
            id="product-category"
            label="التصنيف المرجعي (القسم) *"
            :model-value="modelValue.category_id"
            :categories="categories"
            placeholder="اختر القسم..."
            @update:model-value="updateField('category_id', $event)"
          />
        </div>

        <!-- 2. وحدة القياس الأساسية -->
        <div>
          <AppDropdown
            id="base-product-unit"
            label="وحدة القياس الأساسية *"
            :model-value="baseUnit?.unit_id"
            :options="unitsList"
            option-label="name"
            option-value="id"
            placeholder="اختر الوحدة..."
            @update:model-value="updateBaseUnitField('unit_id', $event)"
          />
        </div>

        <!-- 3. سعر التكلفة (الشراء / التجميع) باستخدام مكون العملة -->
        <div>
          <AppCurrencyInput
            id="product-cost-price"
            :label="
              modelValue.type === 'composite' && calculatedBomTotalCost > 0
                ? 'سعر التكلفة (محسوب من المكونات)'
                : 'سعر التكلفة (الشراء)'
            "
            :model-value="modelValue.cost_price"
            @update:model-value="handleManualCostChange($event)"
            placeholder="0"
          >
            <template
              v-if="modelValue.type === 'composite' && calculatedBomTotalCost > 0"
              #label-append
            >
              <span
                v-if="!isCostManuallyEdited"
                class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-success/10 text-success border border-success/30"
              >
                تلقائي من التجميع
              </span>
              <button
                v-else
                type="button"
                @click="recalculateCostFromBom"
                class="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                إعادة الحساب من المكونات ({{ formatCurrency(calculatedBomTotalCost) }})
              </button>
            </template>
          </AppCurrencyInput>
        </div>

        <!-- 3.5 شريط التحكم الموحد بالتسعير وتثبيت النسبة وتقريب الكسور في سطر واحد -->
        <div
          v-if="modelValue.can_be_sold ?? true"
          class="px-3 py-2 rounded-xl bg-surface-section/80 dark:bg-surface-ground/70 border border-surface-border flex flex-wrap items-center justify-between gap-2 transition-colors"
        >
          <!-- يمين: قفل تثبيت النسبة + حقل الهامش المستهدف -->
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="toggleMarginLock"
              class="h-7 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer select-none"
              :class="
                isMarginLocked
                  ? 'bg-primary text-white border-primary shadow-2xs'
                  : 'bg-surface-card text-text-secondary hover:text-text-primary border-surface-border hover:border-primary/50'
              "
              :title="
                isMarginLocked
                  ? 'النسبة مثبتة: تعديل التكلفة يُحدّث البيع، وتعديل البيع يُحدّث التكلفة عكسياً'
                  : 'تفعيل تثبيت نسبة الربح للحساب التلقائي المتبادل'
              "
            >
              <svg
                v-if="isMarginLocked"
                class="w-3.5 h-3.5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.2"
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
              <svg
                v-else
                class="w-3.5 h-3.5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"
                />
              </svg>
              <span>{{ isMarginLocked ? 'مثبت' : 'حر' }}</span>
            </button>

            <div class="flex items-center gap-1.5">
              <label
                for="product-target-margin"
                class="text-[11px] font-semibold text-text-muted select-none whitespace-nowrap"
              >
                الهامش:
              </label>
              <div
                class="relative inline-flex items-center w-18 h-7 bg-surface-card border border-surface-border focus-within:border-primary rounded-lg overflow-hidden"
              >
                <input
                  id="product-target-margin"
                  type="number"
                  step="any"
                  max="99.99"
                  :value="displayedTargetMargin"
                  @focus="$event.target.select()"
                  @change="handleTargetMarginInput($event.target.value)"
                  @keydown.enter.prevent="handleTargetMarginInput($event.target.value)"
                  placeholder="0"
                  class="w-full h-full pr-1.5 pl-4 text-center font-mono font-bold text-xs bg-transparent text-text-primary outline-none"
                />
                <span
                  class="absolute left-1.5 text-[11px] font-mono font-bold text-text-muted pointer-events-none"
                >
                  %
                </span>
              </div>
            </div>
          </div>

          <!-- يسار: تقريب الكسور ونمطه في نفس السطر -->
          <div class="flex flex-wrap items-center gap-1">
            <span class="text-[11px] font-semibold text-text-muted me-0.5 select-none">
              التقريب:
            </span>
            <button
              v-for="stepOpt in PRICING_ROUNDING_STEPS"
              :key="stepOpt.value"
              type="button"
              @click="handleRoundingStepSelect(stepOpt.value)"
              class="h-6 px-2 rounded-md font-mono text-[11px] font-bold border transition-colors cursor-pointer"
              :class="
                roundingStep === stepOpt.value
                  ? 'bg-primary/15 text-primary border-primary/50'
                  : 'bg-surface-card text-text-secondary hover:text-text-primary border-surface-border'
              "
            >
              {{ stepOpt.label }}
            </button>

            <template v-if="roundingStep > 0">
              <span class="mx-0.5 text-surface-border">|</span>
              <button
                v-for="modeOpt in PRICING_ROUNDING_MODES"
                :key="modeOpt.value"
                type="button"
                @click="handleRoundingModeSelect(modeOpt.value)"
                class="h-6 px-2 rounded-md text-[11px] font-bold border transition-colors cursor-pointer"
                :class="
                  roundingMode === modeOpt.value
                    ? 'bg-surface-card text-primary border-primary/50 shadow-2xs'
                    : 'bg-transparent text-text-muted hover:text-text-primary border-transparent'
                "
              >
                {{ modeOpt.value === 'ceil' ? 'لأعلى' : 'لأقرب' }}
              </button>
            </template>
          </div>
        </div>

        <!-- 4. سعر البيع المباشر + مؤشر هامش الربح المدمج باستخدام مكون العملة -->
        <div v-if="modelValue.can_be_sold ?? true">
          <AppCurrencyInput
            id="base-product-sale-price"
            label="سعر البيع المباشر *"
            :model-value="baseUnitQuickPrice"
            @update:model-value="setBaseUnitQuickPrice($event)"
            placeholder="0"
          >
            <template v-if="Number(baseUnitQuickPrice) > 0 || showPreRoundingHint" #label-append>
              <div class="flex flex-wrap items-center gap-1.5">
                <span
                  v-if="showPreRoundingHint"
                  class="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-surface-section text-text-muted border border-surface-border whitespace-nowrap"
                  title="السعر الدقيق الناتج عن المعادلة قبل تطبيق قاعدة تقريب الكسور"
                >
                  قبل التقريب: {{ formatCurrency(rawUnroundedSalePrice) }}
                </span>
                <span
                  v-if="Number(baseUnitQuickPrice) > 0"
                  class="text-[11px] font-bold px-2 py-0.5 rounded-full border font-mono whitespace-nowrap"
                  :class="
                    profitMargin >= 0
                      ? 'bg-success/10 text-success border-success/30'
                      : 'bg-danger/10 text-danger border-danger/30'
                  "
                >
                  الربح: {{ profitAmount > 0 ? '+' : '' }}{{ formatCurrency(profitAmount) }} ({{
                    profitMargin
                  }}%)
                </span>
              </div>
            </template>
          </AppCurrencyInput>
        </div>

        <!-- 5. الباركود المباشر -->
        <div>
          <label
            for="base-barcode-quick-input"
            class="block text-xs font-semibold text-text-muted tracking-normal select-none mb-1.5"
          >
            كود الباركود (مسح بالقارئ أو كتابة الكود + Enter)
          </label>
          <div class="flex items-center gap-2">
            <div
              class="relative flex-1 h-[42px] bg-surface-section dark:bg-surface-ground/85 border border-surface-border rounded-lg flex items-center transition-all hover:border-primary/70 focus-within:bg-surface-section dark:focus-within:bg-surface-section focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-2xs"
            >
              <input
                type="text"
                id="base-barcode-quick-input"
                v-model="quickBarcodeInput"
                @keydown.enter.prevent="addBaseQuickBarcode"
                @blur="addBaseQuickBarcode"
                placeholder="امسح الباركود أو اكتب الكود واضغط Enter..."
                class="w-full h-full px-3 pe-9 bg-transparent text-sm font-bold font-mono text-text-primary placeholder:text-text-muted/65 placeholder:font-normal focus:outline-none"
              />
              <span class="absolute end-2.5 text-text-muted pointer-events-none">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
                  />
                </svg>
              </span>
            </div>
            <button
              type="button"
              @click="addBaseQuickBarcode"
              class="h-[42px] px-4 bg-surface-section dark:bg-surface-card hover:border-primary/70 border border-surface-border rounded-lg text-xs font-bold text-text-primary transition-colors shrink-0 cursor-pointer"
            >
              إضافة
            </button>
          </div>

          <!-- وسوم الباركود المسجلة -->
          <div v-if="baseUnitCleanBarcodes.length > 0" class="flex flex-wrap gap-1.5 mt-2">
            <span
              v-for="(bc, bcIdx) in baseUnitCleanBarcodes"
              :key="bcIdx"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-section dark:bg-surface-card border border-surface-border text-text-primary font-mono text-xs font-bold"
            >
              <span>{{ bc }}</span>
              <button
                type="button"
                @click="removeBaseBarcode(bcIdx)"
                class="text-danger hover:opacity-80 font-bold leading-none ms-0.5 cursor-pointer"
                title="حذف هذا الباركود"
              >
                ×
              </button>
            </span>
          </div>
        </div>

        <!-- 6. الوصف والملاحظات التشغيلية وصورة الصنف -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div>
            <AppInput
              id="product-description"
              type="text"
              label="الوصف والملاحظات"
              :model-value="modelValue.description"
              @update:model-value="updateField('description', $event)"
              placeholder="ملاحظات تشغيلية أو وصف مختصر للصنف..."
            />
          </div>

          <div>
            <AppImageUpload
              id="product-image"
              label="صورة الصنف (اختياري)"
              compact
              :max-size-kb="1024"
              :model-value="modelValue.image ?? null"
              @update:model-value="handleImageChange"
            />
          </div>
        </div>

        <!-- شريط هادئ لفتح التبويبات المتقدمة في الوضع المبسط (مخزني / مادة خام / خدمي) -->
        <div
          v-if="!showTabBar"
          class="pt-3 border-t border-surface-border/70 flex items-center justify-between gap-2"
        >
          <span class="text-xs text-text-muted">
            وحدات التعبئة، قوائم الأسعار، حد الأمان، والسياسات
          </span>
          <button
            type="button"
            @click="toggleAdvancedTabs"
            class="px-3.5 py-2 rounded-lg text-xs font-bold text-primary bg-surface-section dark:bg-surface-card hover:bg-primary/10 border border-primary/35 transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>إظهار الخيارات المتقدمة +</span>
            <span
              v-if="advancedTabsDataCount > 0"
              class="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-primary/15 text-primary"
            >
              {{ advancedTabsDataCount }}
            </span>
          </button>
        </div>
      </div>

      <!-- التابات المستقلة: مكونات التجميع + وحدات التعبئة + قوائم الأسعار + حد الأمان + السياسات -->
      <ProductAdvancedDetails
        v-show="activeTab !== 'basic'"
        :active-tab="activeTab"
        :model-value="modelValue"
        :units-list="unitsList"
        :price-lists="priceLists"
        :warehouses="warehouses"
        :current-product-id="currentProductId"
        :is-margin-locked="isMarginLocked"
        :rounding-step="roundingStep"
        :rounding-mode="roundingMode"
        @update:model-value="handleAdvancedDetailsUpdate"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { formatCurrency } from '@/utils/formatters'
import AppInput from '@/components/ui/AppInput.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppCategoryTreeSelect from '@/components/ui/AppCategoryTreeSelect.vue'
import AppImageUpload from '@/components/ui/AppImageUpload.vue'
import ProductAdvancedDetails from './ProductAdvancedDetails.vue'
import {
  useProductPricing,
  PRICING_ROUNDING_STEPS,
  PRICING_ROUNDING_MODES,
} from '@/modules/inventory/views/products/composables/useProductPricing'

const props = defineProps({
  modelValue: { type: Object, required: true },
  categories: { type: Array, default: () => [] },
  unitsList: { type: Array, default: () => [] },
  priceLists: { type: Array, default: () => [] },
  warehouses: { type: Array, default: () => [] },
  currentProductId: { type: [Number, String], default: null },
})

const emit = defineEmits(['update:modelValue'])

const {
  isMarginLocked,
  roundingStep,
  roundingMode,
  setRoundingStep,
  setRoundingMode,
  calculateMargin,
  calculateRawSalePrice,
  computeModelAfterCostChange,
  computeModelAfterBaseSaleChange,
  computeModelAfterTargetMarginChange,
  reapplyRoundingToModel,
} = useProductPricing()

const STORAGE_KEY_ADVANCED_TABS = 'erp_inventory_product_show_advanced_tabs'
const ADVANCED_TAB_IDS = ['units', 'prices', 'reorder', 'policies']

const readSavedAdvancedTabsState = () => {
  try {
    return localStorage.getItem(STORAGE_KEY_ADVANCED_TABS) === 'true'
  } catch {
    return false
  }
}

const showAdvancedTabs = ref(readSavedAdvancedTabsState())
const needsBomTab = computed(
  () =>
    props.modelValue.type === 'composite' &&
    props.modelValue.inventory_policy !== 'no_stock_deduction',
)
const activeTab = ref(
  props.modelValue.type === 'composite' &&
    props.modelValue.inventory_policy === 'auto_deduct_bom_on_sale'
    ? 'bom'
    : 'basic',
)
const quickBarcodeInput = ref('')
const isCostManuallyEdited = ref(false)

const isWideTab = computed(() => ['bom', 'prices', 'reorder'].includes(activeTab.value))
const showTabBar = computed(() => showAdvancedTabs.value || needsBomTab.value)

const toggleAdvancedTabs = () => {
  showAdvancedTabs.value = !showAdvancedTabs.value
  try {
    localStorage.setItem(STORAGE_KEY_ADVANCED_TABS, String(showAdvancedTabs.value))
  } catch {
    // تجاهل في حال تقييد التخزين المحلي بالمتصفح
  }

  if (!showAdvancedTabs.value && ADVANCED_TAB_IDS.includes(activeTab.value)) {
    activeTab.value = 'basic'
  }
}

const toNumericPrice = (value) => {
  if (value === null || value === undefined || value === '') return 0
  const num = Number(value)
  return Number.isFinite(num) ? num : 0
}

const productTypeOptions = [
  { id: 'storable', name: 'صنف تجاري مخزني (جاهز للبيع)' },
  { id: 'composite', name: 'صنف مُحضّر / وجبة مطعم / تجميعي' },
  { id: 'raw_material', name: 'مادة خام / مستلزمات مطبخ وتشغيل' },
  { id: 'service', name: 'خدمة (بدون مخزون)' },
]

const compositePolicyOptions = [
  {
    id: 'auto_deduct_bom_on_sale',
    title: 'خصم مكونات الوصفة (BOM)',
    badge: 'وصفة قياسية',
    description:
      'لا يطلب رصيداً للوجبة نفسها؛ يفكّك الوصفة ويخصم المواد الأولية تلقائياً عند كل بيعة.',
  },
  {
    id: 'no_stock_deduction',
    title: 'تحضير عند الطلب (بدون خصم)',
    badge: 'صرف مجمّع',
    description:
      'يُباع مباشرة دون رصيد أو وصفة BOM (للمطاعم التي تصرف خامات المطبخ بسندات مجمّعة).',
  },
  {
    id: 'production_order_required',
    title: 'إنتاج مسبق بأمر تشغيل',
    badge: 'دفعات / مصنع',
    description:
      'تُصنّع دفعاته مسبقاً بأمر إنتاج، ثم يُخصم عند البيع من رصيد المنتج التام بالمستودع.',
  },
]

const typeHints = {
  storable: 'صنف تجاري جاهز يُشترى ويُباع مباشرة مع خصم فوري من رصيد المخزون (مثل المشروبات المعلبة وبضاعة السوبرماركت).',
  composite:
    'وجبة مطعم أو منتج مُحضّر/مُجمّع: اختر إما خصم مكونات الوصفة (BOM) تلقائياً، أو التحضير عند الطلب بدون خصم، أو الإنتاج المسبق بأمر تشغيل.',
  raw_material: 'مادة خام تُشترى للتشغيل أو التحضير ولا تظهر في شاشات البيع المباشر.',
  service:
    'خدمة غير مخزنية تُباع مباشرة في الفواتير ونقاط البيع دون تتبع رصيد أو جرد مكونات.',
}

const currentTypeHint = computed(() => {
  return typeHints[props.modelValue.type] || typeHints.storable
})

// عدادات شارات التبويبات المستقلة
const additionalUnitsCount = computed(() => {
  if (!props.modelValue.units) return 0
  return props.modelValue.units.filter((u) => !u.is_base_unit).length
})

const customPricesCount = computed(() => {
  if (!props.modelValue.units) return 0
  return props.modelValue.units.reduce((acc, u) => acc + (u.prices?.length || 0), 0)
})

const bomItemsCount = computed(() => {
  if (!Array.isArray(props.modelValue.bom_items)) return 0
  return props.modelValue.bom_items.filter((item) => Boolean(item.raw_material_id)).length
})

const reorderRulesCount = computed(() => {
  return props.modelValue.reorder_rules?.length || 0
})

const hasCustomPolicies = computed(() => {
  return (
    Boolean(props.modelValue.sku?.trim()) ||
    props.modelValue.valuation_method !== 'avco' ||
    props.modelValue.tracking_type !== 'none' ||
    props.modelValue.inventory_policy !== 'direct_deduction' ||
    Boolean(props.modelValue.aliases?.trim())
  )
})

// مؤشر عدد التبويبات المتقدمة التي تحتوي على بيانات مضافة (مفيد عند التعديل)
const advancedTabsDataCount = computed(() => {
  let count = 0
  if (additionalUnitsCount.value > 0) count++
  if (customPricesCount.value > 1) count++
  if (props.modelValue.type !== 'service' && reorderRulesCount.value > 0) count++
  if (hasCustomPolicies.value) count++
  return count
})

// حساب إجمالي تكلفة المكونات تلقائياً
const calculatedBomTotalCost = computed(() => {
  if (props.modelValue.type !== 'composite' || !Array.isArray(props.modelValue.bom_items)) {
    return 0
  }
  const sum = props.modelValue.bom_items.reduce((acc, item) => {
    if (!item.raw_material_id) return acc
    const baseCost = Number(item.raw_material_cost_price) || 0
    const factor = Number(item.conversion_factor) || 1
    const qty = Number(item.quantity) || 0
    const waste = Number(item.waste_percentage) || 0
    return acc + baseCost * factor * qty * (1 + waste / 100)
  }, 0)
  return Number(sum.toFixed(2))
})

watch(calculatedBomTotalCost, (newCost, oldCost) => {
  if (props.modelValue.type !== 'composite') return
  if (newCost === oldCost) return
  if (!isCostManuallyEdited.value) {
    const updatedModel = computeModelAfterCostChange(props.modelValue, newCost)
    emit('update:modelValue', updatedModel)
  }
})

// التبويبات المرئية حسب طبيعة الصنف وتفضيل المستخدم المحفوظ في المتصفح
const visibleTabs = computed(() => {
  const isComposite = props.modelValue.type === 'composite'
  const skipsStock =
    props.modelValue.type === 'service' ||
    props.modelValue.inventory_policy === 'no_stock_deduction'
  const list = []

  if (needsBomTab.value) {
    list.push({
      id: 'bom',
      label: 'مكونات الوصفة (BOM)',
      badge: bomItemsCount.value > 0 ? bomItemsCount.value : null,
    })
  }

  list.push({
    id: 'basic',
    label: isComposite ? 'البيانات الأساسية والتسعير' : 'البيانات الأساسية',
    badge: null,
  })

  if (showAdvancedTabs.value) {
    list.push({
      id: 'units',
      label: 'وحدات التعبئة',
      badge: additionalUnitsCount.value > 0 ? additionalUnitsCount.value : null,
    })

    list.push({
      id: 'prices',
      label: 'قوائم الأسعار',
      badge: customPricesCount.value > 0 ? customPricesCount.value : null,
    })

    if (!skipsStock) {
      list.push({
        id: 'reorder',
        label: 'حد الأمان والمستودعات',
        badge: reorderRulesCount.value > 0 ? reorderRulesCount.value : null,
      })
    }

    list.push({
      id: 'policies',
      label: 'السياسات والتتبع',
      badge: hasCustomPolicies.value ? 'مُخصّص' : null,
    })
  }

  return list
})

watch(
  () => [props.modelValue.type, props.modelValue.inventory_policy],
  ([newType, newPolicy]) => {
    if ((newType === 'service' || newPolicy === 'no_stock_deduction') && activeTab.value === 'reorder') {
      activeTab.value = 'basic'
    }
    if ((newType !== 'composite' || newPolicy === 'no_stock_deduction') && activeTab.value === 'bom') {
      activeTab.value = 'basic'
    }
  },
)

// الوحدة الأساسية للصنف
const baseUnit = computed(() => {
  if (!props.modelValue.units || props.modelValue.units.length === 0) return null
  return props.modelValue.units.find((u) => u.is_base_unit) || props.modelValue.units[0]
})

const baseUnitIndex = computed(() => {
  if (!props.modelValue.units || props.modelValue.units.length === 0) return 0
  const idx = props.modelValue.units.findIndex((u) => u.is_base_unit)
  return idx !== -1 ? idx : 0
})

const basePrimaryPriceRow = computed(() => {
  if (
    !baseUnit.value ||
    !Array.isArray(baseUnit.value.prices) ||
    baseUnit.value.prices.length === 0
  ) {
    return null
  }
  return baseUnit.value.prices[0]
})

// سعر البيع المباشر للوحدة الأساسية
const baseUnitQuickPrice = computed(() => {
  return basePrimaryPriceRow.value?.price || 0
})

// النسبة المستهدفة المحفوظة أو المستنتجة للوحدة الأساسية
const storedTargetMargin = computed(() => {
  const row = basePrimaryPriceRow.value
  if (
    row &&
    row.profit_margin !== null &&
    row.profit_margin !== undefined &&
    row.profit_margin !== ''
  ) {
    const val = Number(row.profit_margin)
    if (Number.isFinite(val)) return val
  }

  const sale = Number(baseUnitQuickPrice.value) || 0
  const cost = Number(props.modelValue.cost_price) || 0
  if (sale > 0 && cost > 0) {
    return calculateMargin(cost, sale)
  }

  return null
})

const displayedTargetMargin = computed(() => {
  if (storedTargetMargin.value === null) return ''
  return Number(storedTargetMargin.value.toFixed(2))
})

// السعر الدقيق قبل التقريب لإظهاره كمرجع شفاف عند تفعيل التقريب
const rawUnroundedSalePrice = computed(() => {
  if (!isMarginLocked.value || roundingStep.value <= 0) return null
  const cost = Number(props.modelValue.cost_price) || 0
  if (cost <= 0 || storedTargetMargin.value === null) return null

  const raw = calculateRawSalePrice(cost, storedTargetMargin.value)
  return Number(raw.toFixed(2))
})

const showPreRoundingHint = computed(() => {
  if (rawUnroundedSalePrice.value === null) return false
  const currentSale = Number(baseUnitQuickPrice.value) || 0
  return currentSale > 0 && Math.abs(rawUnroundedSalePrice.value - currentSale) >= 0.01
})

// باركودات الوحدة الأساسية
const baseUnitCleanBarcodes = computed(() => {
  if (!baseUnit.value || !Array.isArray(baseUnit.value.barcodes)) return []
  return baseUnit.value.barcodes.filter((b) => typeof b === 'string' && b.trim() !== '')
})

// حسابات هامش الربح الحي الفعلي بعد التقريب
const profitAmount = computed(() => {
  const sale = Number(baseUnitQuickPrice.value) || 0
  const cost = Number(props.modelValue.cost_price) || 0
  return Number((sale - cost).toFixed(2))
})

const profitMargin = computed(() => {
  const sale = Number(baseUnitQuickPrice.value) || 0
  const cost = Number(props.modelValue.cost_price) || 0
  if (sale <= 0) return 0
  return Number((((sale - cost) / sale) * 100).toFixed(1))
})

onMounted(() => {
  if (
    props.currentProductId &&
    Number(props.modelValue.cost_price) > 0 &&
    Number(baseUnitQuickPrice.value) > 0
  ) {
    isMarginLocked.value = true
  }
})

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}

const handleImageChange = (value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    image: value,
    remove_image: value === null,
  })
}

const handleManualCostChange = (value) => {
  isCostManuallyEdited.value = true
  const numericCost = toNumericPrice(value)
  const updatedModel = computeModelAfterCostChange(props.modelValue, numericCost)
  emit('update:modelValue', updatedModel)
}

const recalculateCostFromBom = () => {
  isCostManuallyEdited.value = false
  const updatedModel = computeModelAfterCostChange(props.modelValue, calculatedBomTotalCost.value)
  emit('update:modelValue', updatedModel)
}

const toggleMarginLock = () => {
  const nextLocked = !isMarginLocked.value
  isMarginLocked.value = nextLocked

  if (nextLocked) {
    const cost = Number(props.modelValue.cost_price) || 0
    const sale = Number(baseUnitQuickPrice.value) || 0
    const row = basePrimaryPriceRow.value

    if (
      row &&
      (row.profit_margin === null || row.profit_margin === undefined) &&
      sale > 0 &&
      cost > 0
    ) {
      const capturedMargin = calculateMargin(cost, sale)
      if (capturedMargin !== null) {
        const updatedUnits = [...props.modelValue.units]
        const idx = baseUnitIndex.value
        const updatedPrices = [...(updatedUnits[idx].prices || [])]
        updatedPrices[0] = {
          ...updatedPrices[0],
          profit_margin: capturedMargin,
        }
        updatedUnits[idx] = {
          ...updatedUnits[idx],
          prices: updatedPrices,
        }
        updateField('units', updatedUnits)
      }
    }
  }
}

const handleTargetMarginInput = (rawValue) => {
  if (rawValue === '' || rawValue === null || rawValue === undefined) return
  const numericMargin = Number(rawValue)
  if (!Number.isFinite(numericMargin) || numericMargin >= 100) return

  isMarginLocked.value = true
  const defaultPriceListId = props.priceLists[0]?.id || null
  const updatedModel = computeModelAfterTargetMarginChange(
    props.modelValue,
    numericMargin,
    defaultPriceListId,
  )
  emit('update:modelValue', updatedModel)
}

const handleRoundingStepSelect = (step) => {
  setRoundingStep(step)
  if (isMarginLocked.value) {
    emit('update:modelValue', reapplyRoundingToModel(props.modelValue))
  }
}

const handleRoundingModeSelect = (mode) => {
  setRoundingMode(mode)
  if (isMarginLocked.value) {
    emit('update:modelValue', reapplyRoundingToModel(props.modelValue))
  }
}

const handleAdvancedDetailsUpdate = (updatedModel) => {
  if (
    props.modelValue.type === 'composite' &&
    Number(updatedModel.cost_price) !== Number(props.modelValue.cost_price)
  ) {
    isCostManuallyEdited.value = false
  }
  emit('update:modelValue', updatedModel)
}

const syncBaseUnitFlags = (units, canBeSold, canBePurchased) => {
  if (!Array.isArray(units) || units.length === 0) return units
  const updated = [...units]
  const idx = baseUnitIndex.value
  updated[idx] = {
    ...updated[idx],
    is_sale_unit: canBeSold,
    is_purchase_unit: canBePurchased,
  }
  return updated
}

const handleSaleFlagChange = (checked) => {
  const canBePurchased = props.modelValue.can_be_purchased ?? true
  emit('update:modelValue', {
    ...props.modelValue,
    can_be_sold: checked,
    units: syncBaseUnitFlags(props.modelValue.units, checked, canBePurchased),
  })
}

const handlePurchaseFlagChange = (checked) => {
  const canBeSold = props.modelValue.can_be_sold ?? true
  emit('update:modelValue', {
    ...props.modelValue,
    can_be_purchased: checked,
    units: syncBaseUnitFlags(props.modelValue.units, canBeSold, checked),
  })
}

const updateBaseUnitField = (field, value) => {
  const updatedUnits = [...(props.modelValue.units || [])]
  if (updatedUnits.length === 0) {
    const defaultPriceListId = props.priceLists[0]?.id || null
    updatedUnits.push({
      unit_id: value,
      conversion_factor: 1,
      is_base_unit: true,
      is_purchase_unit: props.modelValue.can_be_purchased ?? true,
      is_sale_unit: props.modelValue.can_be_sold ?? true,
      barcodes: [''],
      prices: defaultPriceListId
        ? [{ price_list_id: defaultPriceListId, price: 0, profit_margin: null, min_quantity: 1 }]
        : [],
    })
  } else {
    updatedUnits[baseUnitIndex.value] = {
      ...updatedUnits[baseUnitIndex.value],
      [field]: value,
      is_base_unit: true,
      conversion_factor: 1,
    }
  }
  updateField('units', updatedUnits)
}

const setBaseUnitQuickPrice = (priceValue) => {
  const numericPrice = toNumericPrice(priceValue)
  const defaultPriceListId = props.priceLists[0]?.id || null
  const updatedModel = computeModelAfterBaseSaleChange(
    props.modelValue,
    numericPrice,
    defaultPriceListId,
  )
  emit('update:modelValue', updatedModel)
}

const addBaseQuickBarcode = () => {
  const code = quickBarcodeInput.value.trim()
  if (!code) return

  const updatedUnits = [...(props.modelValue.units || [])]
  const targetIndex = baseUnitIndex.value
  const targetUnit = { ...(updatedUnits[targetIndex] || {}) }
  const currentBarcodes = (targetUnit.barcodes || []).filter(
    (b) => typeof b === 'string' && b.trim() !== '',
  )

  if (!currentBarcodes.includes(code)) {
    targetUnit.barcodes = [...currentBarcodes, code]
    updatedUnits[targetIndex] = targetUnit
    updateField('units', updatedUnits)
  }

  quickBarcodeInput.value = ''
}

const removeBaseBarcode = (indexToRemove) => {
  const updatedUnits = [...(props.modelValue.units || [])]
  const targetIndex = baseUnitIndex.value
  const targetUnit = { ...(updatedUnits[targetIndex] || {}) }
  const clean = (targetUnit.barcodes || []).filter((b) => typeof b === 'string' && b.trim() !== '')

  clean.splice(indexToRemove, 1)
  targetUnit.barcodes = clean.length > 0 ? clean : ['']
  updatedUnits[targetIndex] = targetUnit
  updateField('units', updatedUnits)
}

const handleCompositePolicyChange = (newPolicy) => {
  const updates = {
    ...props.modelValue,
    inventory_policy: newPolicy,
  }

  if (newPolicy === 'no_stock_deduction') {
    if (activeTab.value === 'bom' || activeTab.value === 'reorder') {
      activeTab.value = 'basic'
    }
  } else if (newPolicy === 'auto_deduct_bom_on_sale') {
    if (!Array.isArray(updates.bom_items)) {
      updates.bom_items = []
    }
    if (bomItemsCount.value === 0) {
      activeTab.value = 'bom'
    }
  }

  emit('update:modelValue', updates)
}

const handleTypeChange = (newType) => {
  const updates = { ...props.modelValue, type: newType }

  if (newType === 'storable') {
    updates.inventory_policy = 'direct_deduction'
    updates.can_be_sold = true
    updates.can_be_purchased = true
    if (!showAdvancedTabs.value) activeTab.value = 'basic'
  } else if (newType === 'composite') {
    const validCompositePolicies = [
      'auto_deduct_bom_on_sale',
      'no_stock_deduction',
      'production_order_required',
    ]
    updates.inventory_policy = validCompositePolicies.includes(props.modelValue.inventory_policy)
      ? props.modelValue.inventory_policy
      : 'auto_deduct_bom_on_sale'
    updates.can_be_sold = true
    updates.can_be_purchased = false
    isCostManuallyEdited.value = false
    if (!Array.isArray(updates.bom_items)) {
      updates.bom_items = []
    }
    activeTab.value = updates.inventory_policy === 'auto_deduct_bom_on_sale' ? 'bom' : 'basic'
  } else if (newType === 'raw_material') {
    updates.inventory_policy = 'direct_deduction'
    updates.can_be_sold = false
    updates.can_be_purchased = true
    if (!showAdvancedTabs.value) activeTab.value = 'basic'
  } else if (newType === 'service') {
    updates.inventory_policy = 'no_stock_deduction'
    updates.tracking_type = 'none'
    updates.valuation_method = 'standard'
    updates.can_be_sold = true
    updates.can_be_purchased = false
    if (!showAdvancedTabs.value) activeTab.value = 'basic'
  }

  updates.units = syncBaseUnitFlags(
    props.modelValue.units,
    updates.can_be_sold,
    updates.can_be_purchased,
  )

  emit('update:modelValue', updates)
}

const commitPendingInputs = () => {
  addBaseQuickBarcode()
}

const resetLocalState = () => {
  quickBarcodeInput.value = ''
  isCostManuallyEdited.value = false
  isMarginLocked.value = false
}

const switchToTab = (tabId) => {
  if (ADVANCED_TAB_IDS.includes(tabId) && !showAdvancedTabs.value) {
    showAdvancedTabs.value = true
  }
  activeTab.value = tabId
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const resetToFirstTab = () => {
  switchToTab(
    props.modelValue.type === 'composite' &&
      props.modelValue.inventory_policy === 'auto_deduct_bom_on_sale'
      ? 'bom'
      : 'basic',
  )
}

const focusNameInput = () => {
  nextTick(() => {
    const el = document.getElementById('product-name')
    if (el) {
      const input = el.tagName === 'INPUT' ? el : el.querySelector('input')
      if (input) input.focus()
    }
  })
}

defineExpose({
  commitPendingInputs,
  resetLocalState,
  switchToTab,
  resetToFirstTab,
  focusNameInput,
})
</script>
