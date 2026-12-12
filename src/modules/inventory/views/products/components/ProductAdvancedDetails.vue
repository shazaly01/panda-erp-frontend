<!--src\modules\inventory\views\products\components\ProductAdvancedDetails.vue-->
<template>
  <div class="space-y-3.5 text-right font-sans" dir="rtl">
    <!-- ========================================================= -->
    <!-- التاب 2: وحدات التعبئة الإضافية (تبويب مستقل) -->
    <!-- ========================================================= -->
    <template v-if="activeTab === 'units'">
      <div
        class="p-5 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-4 transition-colors duration-200"
      >
        <div
          class="flex items-center justify-between gap-2 pb-2.5 border-b border-surface-border/70"
        >
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold text-text-primary">وحدات التعبئة الإضافية</span>
            <span
              v-if="additionalUnitsList.length > 0"
              class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-primary/15 text-primary"
            >
              {{ additionalUnitsList.length }}
            </span>
          </div>

          <button
            type="button"
            @click="addUnitRow"
            class="px-3 py-1.5 text-xs font-bold text-white bg-primary rounded-lg transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>+ إضافة وحدة تعبئة</span>
          </button>
        </div>

        <div
          v-if="additionalUnitsList.length === 0"
          class="p-5 rounded-lg border border-dashed border-surface-border text-center text-xs text-text-muted bg-surface-card/70"
        >
          لا توجد وحدات إضافية. يتم بيع وشراء الصنف بالوحدة الأساسية فقط.
        </div>

        <div v-else class="space-y-3.5">
          <div
            v-for="(item, displayIdx) in additionalUnitsList"
            :key="item.index"
            class="p-4 rounded-lg border border-surface-border bg-surface-card space-y-4"
          >
            <div class="flex items-center justify-between pb-2 border-b border-surface-border/60">
              <span class="text-xs font-bold text-primary">
                وحدة إضافية #{{ displayIdx + 1 }}
              </span>
              <button
                type="button"
                @click="removeUnitRow(item.index)"
                class="p-1 text-danger hover:bg-danger/10 rounded-md transition-colors cursor-pointer"
                title="حذف هذه الوحدة"
              >
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>

            <!-- 1. الوحدة الإضافية -->
            <div>
              <AppDropdown
                :id="`adv-unit-id-${item.index}`"
                label="الوحدة الإضافية *"
                :model-value="item.unit.unit_id"
                :options="unitsList"
                option-label="name"
                option-value="id"
                placeholder="اختر الوحدة (مثال: كرتونة، درزن)..."
                @update:model-value="updateUnitRow(item.index, 'unit_id', $event)"
              />
            </div>

            <!-- 2. معامل التحويل -->
            <div>
              <AppInput
                :id="`adv-unit-factor-${item.index}`"
                type="number"
                label="الكمية بالوحدة الأساسية (معامل التحويل) *"
                :model-value="item.unit.conversion_factor"
                @update:model-value="updateUnitRow(item.index, 'conversion_factor', $event)"
                placeholder="مثال: 12 أو 24"
              />
            </div>

            <!-- 3. سعر بيع هذه الوحدة باستخدام مكون العملة -->
            <div v-if="modelValue.can_be_sold ?? true">
              <AppCurrencyInput
                :id="`adv-unit-price-${item.index}`"
                label="سعر بيع هذه الوحدة"
                :model-value="getUnitBasePrice(item.unit)"
                @update:model-value="setUnitBasePrice(item.index, $event)"
                placeholder="0"
              >
                <template v-if="getUnitBasePrice(item.unit) > 0" #label-append>
                  <span
                    class="text-[11px] font-bold px-2 py-0.5 rounded-full border font-mono"
                    :class="
                      getUnitMarginSummary(item.unit).margin >= 0
                        ? 'bg-success/10 text-success border-success/30'
                        : 'bg-danger/10 text-danger border-danger/30'
                    "
                  >
                    الربح: {{ getUnitMarginSummary(item.unit).profit > 0 ? '+' : ''
                    }}{{ getUnitMarginSummary(item.unit).profit }} ({{
                      getUnitMarginSummary(item.unit).margin
                    }}%)
                  </span>
                </template>
              </AppCurrencyInput>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ========================================================= -->
    <!-- التاب 3: قوائم الأسعار المتقدمة وشرائح الكميات (جدول أفقي) -->
    <!-- ========================================================= -->
    <template v-else-if="activeTab === 'prices'">
      <div
        v-if="!(modelValue.can_be_sold ?? true)"
        class="p-6 rounded-xl border border-dashed border-surface-border text-center text-xs text-text-muted bg-surface-header"
      >
        هذا الصنف محدد حالياً كـ (غير متاح للبيع). فعّل خيار "للبيع" في الأعلى لإدارة قوائم الأسعار.
      </div>

      <div
        v-else
        class="bg-surface-header rounded-xl border border-surface-border shadow-xs overflow-hidden flex flex-col justify-between transition-colors duration-200"
      >
        <div class="overflow-x-auto min-h-[190px] flex flex-col justify-between">
          <table class="w-full border-collapse text-right text-xs">
            <thead
              class="bg-surface-section border-b border-surface-border select-none h-10 text-text-secondary"
            >
              <tr>
                <th class="px-2.5 py-2 w-12 text-center font-mono font-bold">#</th>
                <th class="px-2.5 py-2 min-w-[165px] text-right font-bold text-text-primary">
                  الوحدة *
                </th>
                <th class="px-2.5 py-2 min-w-[190px] text-right font-bold text-text-primary">
                  قائمة السعر *
                </th>
                <th class="px-2.5 py-2 min-w-[130px] w-36 text-center font-bold">
                  الحد الأدنى للكمية *
                </th>
                <th class="px-2.5 py-2 min-w-[155px] w-44 text-center font-bold text-primary">
                  سعر البيع *
                </th>
                <th class="px-2.5 py-2 min-w-[180px] w-48 text-center font-bold">
                  الربح / الهامش المستهدف (%)
                </th>
                <th class="px-2.5 py-2 w-14 text-center font-bold">إجراء</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-surface-border/70">
              <tr
                v-for="(entry, rowIdx) in flattenedPrices"
                :key="`${entry.unitIdx}-${entry.priceIdx}`"
                class="bg-surface-card/60 hover:bg-surface-card transition-colors duration-150 h-12"
              >
                <!-- 1. التسلسل -->
                <td class="px-2.5 py-1.5 text-center font-mono align-middle">
                  <span
                    class="w-5 h-5 mx-auto rounded-md flex items-center justify-center font-bold text-[11px] bg-primary/15 text-primary"
                  >
                    {{ rowIdx + 1 }}
                  </span>
                </td>

                <!-- 2. وحدة الصنف -->
                <td class="px-2.5 py-1.5 align-middle">
                  <div class="relative inline-flex items-center w-full h-9">
                    <select
                      :id="`adv-price-unit-${rowIdx}`"
                      :value="entry.unitIdx"
                      @change="
                        movePriceRowUnit(entry.unitIdx, entry.priceIdx, Number($event.target.value))
                      "
                      class="w-full h-9 pr-2.5 pl-6 bg-surface-section dark:bg-surface-ground/85 border border-surface-border focus:border-primary rounded-lg text-text-primary text-xs font-bold outline-none appearance-none cursor-pointer transition-colors"
                    >
                      <option
                        v-for="(u, uIdx) in modelValue.units"
                        :key="uIdx"
                        :value="uIdx"
                        class="bg-surface-section text-text-primary font-bold"
                      >
                        {{ getUnitName(u.unit_id) || `وحدة #${uIdx + 1}` }}
                        {{ u.is_base_unit ? '(الأساسية)' : '' }}
                      </option>
                    </select>
                    <span
                      class="absolute left-2 inset-y-0 flex items-center text-text-muted pointer-events-none text-[8px]"
                    >
                      ▼
                    </span>
                  </div>
                </td>

                <!-- 3. قائمة السعر -->
                <td class="px-2.5 py-1.5 align-middle">
                  <div class="relative inline-flex items-center w-full h-9">
                    <select
                      :id="`adv-price-list-${rowIdx}`"
                      :value="entry.priceRow.price_list_id ?? ''"
                      @change="
                        updateUnitPriceRow(
                          entry.unitIdx,
                          entry.priceIdx,
                          'price_list_id',
                          $event.target.value ? Number($event.target.value) : null,
                        )
                      "
                      :class="[
                        'w-full h-9 pr-2.5 pl-6 bg-surface-section dark:bg-surface-ground/85 border rounded-lg text-text-primary text-xs font-bold outline-none appearance-none cursor-pointer transition-colors',
                        !entry.priceRow.price_list_id
                          ? 'border-warning/70 focus:border-primary'
                          : 'border-surface-border focus:border-primary',
                      ]"
                    >
                      <option value="" class="bg-surface-section text-text-muted">
                        اختر القائمة...
                      </option>
                      <option
                        v-for="pl in priceLists"
                        :key="pl.id"
                        :value="pl.id"
                        class="bg-surface-section text-text-primary font-bold"
                      >
                        {{ pl.name }}
                      </option>
                    </select>
                    <span
                      class="absolute left-2 inset-y-0 flex items-center text-text-muted pointer-events-none text-[8px]"
                    >
                      ▼
                    </span>
                  </div>
                </td>

                <!-- 4. الحد الأدنى للكمية -->
                <td class="px-2.5 py-1.5 align-middle">
                  <input
                    :id="`adv-price-min-qty-${rowIdx}`"
                    type="number"
                    step="any"
                    min="0"
                    :value="entry.priceRow.min_quantity"
                    @input="
                      updateUnitPriceRow(
                        entry.unitIdx,
                        entry.priceIdx,
                        'min_quantity',
                        $event.target.value === '' ? 0 : Number($event.target.value),
                      )
                    "
                    placeholder="1"
                    class="w-full h-9 px-2 text-center font-mono font-bold text-xs bg-surface-section dark:bg-surface-ground/85 border border-surface-border focus:border-primary rounded-lg text-text-primary outline-none transition-colors"
                  />
                </td>

                <!-- 5. سعر البيع باستخدام مكون العملة -->
                <td class="px-2.5 py-1.5 align-middle">
                  <AppCurrencyInput
                    :id="`adv-price-val-${rowIdx}`"
                    :model-value="entry.priceRow.price"
                    @update:model-value="
                      handleRowSalePriceChange(entry.unitIdx, entry.priceIdx, $event)
                    "
                    placeholder="0"
                    input-class="h-9 py-1.5 text-xs border-primary/40"
                  />
                </td>

                <!-- 6. الربح والهامش المستهدف القابل للتعديل -->
                <td class="px-2.5 py-1.5 text-center align-middle">
                  <div class="inline-flex items-center justify-center gap-1.5">
                    <span
                      v-if="Number(entry.priceRow.price) > 0"
                      class="inline-flex items-center justify-center px-2 py-1 rounded-lg border font-mono text-[11px] font-bold whitespace-nowrap select-none"
                      :class="
                        getPriceRowMargin(entry.unit, entry.priceRow).margin >= 0
                          ? 'bg-success/10 text-success border-success/30'
                          : 'bg-danger/10 text-danger border-danger/30'
                      "
                      title="صافي الربح الفعلي بعد التقريب"
                    >
                      {{ getPriceRowMargin(entry.unit, entry.priceRow).profit > 0 ? '+' : ''
                      }}{{ getPriceRowMargin(entry.unit, entry.priceRow).profit }}
                    </span>

                    <div
                      class="relative inline-flex items-center w-20 h-8 bg-surface-section dark:bg-surface-ground/85 border border-surface-border focus-within:border-primary rounded-lg overflow-hidden"
                      title="نسبة هامش الربح المستهدفة (%) لهذا السطر"
                    >
                      <input
                        :id="`adv-price-margin-${rowIdx}`"
                        type="number"
                        step="any"
                        max="99.99"
                        :value="getRowDisplayedMargin(entry.unit, entry.priceRow)"
                        @change="
                          handleRowTargetMarginChange(
                            entry.unitIdx,
                            entry.priceIdx,
                            $event.target.value,
                          )
                        "
                        @keydown.enter.prevent="
                          handleRowTargetMarginChange(
                            entry.unitIdx,
                            entry.priceIdx,
                            $event.target.value,
                          )
                        "
                        placeholder="0"
                        class="w-full h-full pr-1.5 pl-4 text-center font-mono font-bold text-[11px] bg-transparent text-text-primary outline-none"
                      />
                      <span
                        class="absolute left-1 text-[10px] font-mono font-bold text-text-muted pointer-events-none"
                      >
                        %
                      </span>
                    </div>
                  </div>
                </td>

                <!-- 7. حذف السطر -->
                <td class="px-2.5 py-1.5 text-center align-middle">
                  <button
                    type="button"
                    tabindex="-1"
                    @click="removeUnitPriceRow(entry.unitIdx, entry.priceIdx)"
                    class="p-1.5 text-text-muted hover:text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
                    title="حذف القاعدة السعرية"
                  >
                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </td>
              </tr>

              <!-- حالة عدم وجود أسعار -->
              <tr v-if="flattenedPrices.length === 0">
                <td colspan="7" class="py-10 text-center text-xs text-text-muted">
                  لا توجد قواعد سعرية مسجلة حالياً. اضغط على الزر أدناه لإضافة قائمة سعر.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- شريط الإجراءات السفلي للجدول -->
        <div
          class="px-3.5 py-2 bg-surface-section/80 border-t border-surface-border flex flex-wrap items-center justify-between gap-2"
        >
          <button
            type="button"
            @click="addPriceRow"
            class="h-8 px-3 bg-surface-card hover:bg-primary hover:text-white text-primary border border-primary/45 hover:border-primary text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.2"
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span>إضافة قاعدة سعرية جديدة</span>
          </button>

          <div class="flex items-center gap-3 text-xs text-text-secondary">
            <span v-if="priceLists.length === 0" class="text-[11px] text-warning font-semibold">
              تنبيه: لا توجد قوائم أسعار نشطة في النظام حالياً.
            </span>
            <span
              class="px-2.5 py-0.5 rounded-lg bg-surface-card border border-surface-border font-mono"
            >
              القواعد السعرية:
              <strong class="text-primary font-bold mr-1">{{ customPricesCount }}</strong>
            </span>
          </div>
        </div>
      </div>
    </template>

    <!-- ========================================================= -->
    <!-- التاب 4: مكونات التجميع (BOM) بالعرض ولوحة المفاتيح -->
    <!-- ========================================================= -->
    <template
      v-else-if="
        activeTab === 'bom' &&
        modelValue.type === 'composite' &&
        modelValue.inventory_policy !== 'no_stock_deduction'
      "
    >
      <BomItemsTable
        :model-value="modelValue.bom_items || []"
        :current-product-id="currentProductId"
        :has-multiple-boms="Boolean(modelValue.has_multiple_boms)"
        @update:model-value="updateField('bom_items', $event)"
        @apply-cost="updateField('cost_price', $event)"
      />
    </template>

    <!-- ========================================================= -->
    <!-- التاب 5: حد الأمان والمستودعات (جدول أفقي) -->
    <!-- ========================================================= -->
    <template
      v-else-if="
        activeTab === 'reorder' &&
        modelValue.type !== 'service' &&
        modelValue.inventory_policy !== 'no_stock_deduction'
      "
    >
      <div
        class="bg-surface-header rounded-xl border border-surface-border shadow-xs overflow-hidden flex flex-col justify-between transition-colors duration-200"
      >
        <div class="overflow-x-auto min-h-[190px] flex flex-col justify-between">
          <table class="w-full border-collapse text-right text-xs">
            <thead
              class="bg-surface-section border-b border-surface-border select-none h-10 text-text-secondary"
            >
              <tr>
                <th class="px-2.5 py-2 w-12 text-center font-mono font-bold">#</th>
                <th class="px-2.5 py-2 min-w-[210px] text-right font-bold text-text-primary">
                  المستودع *
                </th>
                <th class="px-2.5 py-2 min-w-[130px] w-36 text-center font-bold">
                  حد الأمان (Min) *
                </th>
                <th class="px-2.5 py-2 min-w-[130px] w-36 text-center font-bold">
                  الحد الأقصى (Max) *
                </th>
                <th class="px-2.5 py-2 min-w-[140px] w-40 text-center font-bold text-primary">
                  كمية إعادة الطلب *
                </th>
                <th class="px-2.5 py-2 w-20 text-center font-bold">نشط</th>
                <th class="px-2.5 py-2 w-14 text-center font-bold">إجراء</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-surface-border/70">
              <tr
                v-for="(r, ruleIdx) in modelValue.reorder_rules || []"
                :key="ruleIdx"
                class="bg-surface-card/60 hover:bg-surface-card transition-colors duration-150 h-12"
              >
                <!-- 1. التسلسل -->
                <td class="px-2.5 py-1.5 text-center font-mono align-middle">
                  <span
                    class="w-5 h-5 mx-auto rounded-md flex items-center justify-center font-bold text-[11px] bg-success/15 text-success"
                  >
                    {{ ruleIdx + 1 }}
                  </span>
                </td>

                <!-- 2. المستودع -->
                <td class="px-2.5 py-1.5 align-middle">
                  <div class="relative inline-flex items-center w-full h-9">
                    <select
                      :id="`adv-reorder-wh-${ruleIdx}`"
                      :value="r.warehouse_id ?? ''"
                      @change="
                        updateReorderRule(
                          ruleIdx,
                          'warehouse_id',
                          $event.target.value ? Number($event.target.value) : null,
                        )
                      "
                      :class="[
                        'w-full h-9 pr-2.5 pl-6 bg-surface-section dark:bg-surface-ground/85 border rounded-lg text-text-primary text-xs font-bold outline-none appearance-none cursor-pointer transition-colors',
                        !r.warehouse_id
                          ? 'border-warning/70 focus:border-primary'
                          : 'border-surface-border focus:border-primary',
                      ]"
                    >
                      <option value="" class="bg-surface-section text-text-muted">
                        اختر المستودع...
                      </option>
                      <option
                        v-for="wh in warehouses"
                        :key="wh.id"
                        :value="wh.id"
                        :disabled="isWarehouseSelectedElsewhere(wh.id, ruleIdx)"
                        class="bg-surface-section text-text-primary font-bold"
                      >
                        {{ wh.name }}
                      </option>
                    </select>
                    <span
                      class="absolute left-2 inset-y-0 flex items-center text-text-muted pointer-events-none text-[8px]"
                    >
                      ▼
                    </span>
                  </div>
                </td>

                <!-- 3. حد الأمان (Min) -->
                <td class="px-2.5 py-1.5 align-middle">
                  <input
                    :id="`adv-reorder-min-${ruleIdx}`"
                    type="number"
                    step="any"
                    min="0"
                    :value="r.min_quantity"
                    @input="
                      updateReorderRule(
                        ruleIdx,
                        'min_quantity',
                        $event.target.value === '' ? 0 : Number($event.target.value),
                      )
                    "
                    placeholder="0"
                    class="w-full h-9 px-2 text-center font-mono font-bold text-xs bg-surface-section dark:bg-surface-ground/85 border border-surface-border focus:border-primary rounded-lg text-text-primary outline-none transition-colors"
                  />
                </td>

                <!-- 4. الحد الأقصى (Max) -->
                <td class="px-2.5 py-1.5 align-middle">
                  <input
                    :id="`adv-reorder-max-${ruleIdx}`"
                    type="number"
                    step="any"
                    min="0"
                    :value="r.max_quantity"
                    @input="
                      updateReorderRule(
                        ruleIdx,
                        'max_quantity',
                        $event.target.value === '' ? 0 : Number($event.target.value),
                      )
                    "
                    placeholder="0"
                    :title="
                      Number(r.max_quantity) < Number(r.min_quantity)
                        ? 'الحد الأقصى يجب أن يكون أكبر من أو يساوي حد الأمان'
                        : ''
                    "
                    :class="[
                      'w-full h-9 px-2 text-center font-mono font-bold text-xs rounded-lg outline-none transition-colors',
                      Number(r.max_quantity) < Number(r.min_quantity)
                        ? 'bg-danger/10 border border-danger text-danger'
                        : 'bg-surface-section dark:bg-surface-ground/85 border border-surface-border focus:border-primary text-text-primary',
                    ]"
                  />
                </td>

                <!-- 5. كمية إعادة الطلب -->
                <td class="px-2.5 py-1.5 align-middle">
                  <input
                    :id="`adv-reorder-qty-${ruleIdx}`"
                    type="number"
                    step="any"
                    min="0"
                    :value="r.reorder_quantity"
                    @input="
                      updateReorderRule(
                        ruleIdx,
                        'reorder_quantity',
                        $event.target.value === '' ? 0 : Number($event.target.value),
                      )
                    "
                    placeholder="0"
                    class="w-full h-9 px-2 text-center font-mono font-bold text-xs bg-surface-section dark:bg-surface-ground/85 border border-primary/40 focus:border-primary rounded-lg text-text-primary outline-none transition-colors"
                  />
                </td>

                <!-- 6. حالة التفعيل -->
                <td class="px-2.5 py-1.5 text-center align-middle">
                  <input
                    :id="`adv-reorder-active-${ruleIdx}`"
                    type="checkbox"
                    :checked="r.is_active ?? true"
                    @change="updateReorderRule(ruleIdx, 'is_active', $event.target.checked)"
                    class="w-4 h-4 accent-primary rounded border-surface-border focus:ring-primary cursor-pointer"
                  />
                </td>

                <!-- 7. حذف القاعدة -->
                <td class="px-2.5 py-1.5 text-center align-middle">
                  <button
                    type="button"
                    tabindex="-1"
                    @click="removeReorderRule(ruleIdx)"
                    class="p-1.5 text-text-muted hover:text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
                    title="حذف قاعدة المستودع"
                  >
                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </td>
              </tr>

              <!-- حالة عدم وجود قواعد -->
              <tr v-if="!modelValue.reorder_rules || modelValue.reorder_rules.length === 0">
                <td colspan="7" class="py-10 text-center text-xs text-text-muted">
                  لا توجد قواعد حد أمان وإعادة طلب معرفة لهذا الصنف. اضغط على الزر أدناه لإضافة
                  مستودع.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- شريط الإجراءات السفلي للجدول -->
        <div
          class="px-3.5 py-2 bg-surface-section/80 border-t border-surface-border flex flex-wrap items-center justify-between gap-2"
        >
          <button
            type="button"
            @click="addReorderRule"
            :disabled="warehouses.length > 0 && reorderRulesCount >= warehouses.length"
            class="h-8 px-3 bg-surface-card hover:bg-primary hover:text-white text-primary border border-primary/45 hover:border-primary text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.2"
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span>إضافة مستودع جديد</span>
          </button>

          <div class="flex items-center gap-3 text-xs text-text-secondary">
            <span class="hidden sm:inline text-[11px] text-text-muted">
              تلميح: يجب أن يكون الحد الأقصى (Max) أكبر من أو يساوي حد الأمان (Min)
            </span>
            <span
              class="px-2.5 py-0.5 rounded-lg bg-surface-card border border-surface-border font-mono"
            >
              المستودعات:
              <strong class="text-success font-bold mr-1">{{ reorderRulesCount }}</strong>
            </span>
          </div>
        </div>
      </div>
    </template>

    <!-- ========================================================= -->
    <!-- التاب 6: السياسات المالية والتتبع (ترتيب عمودي حقل تحت حقل) -->
    <!-- ========================================================= -->
    <template v-else-if="activeTab === 'policies'">
      <div
        class="p-5 bg-surface-header rounded-xl border border-surface-border shadow-xs space-y-4 transition-colors duration-200"
      >
        <!-- 1. كود الصنف (SKU) -->
        <div>
          <div class="flex items-end gap-2">
            <div class="flex-1">
              <AppInput
                id="product-sku"
                type="text"
                label="كود الصنف (SKU)"
                :model-value="modelValue.sku"
                @update:model-value="updateField('sku', $event)"
                placeholder="مثال: PRD-1002"
              />
            </div>
            <button
              type="button"
              @click="generateSku"
              class="px-3 h-[42px] text-xs font-bold text-primary bg-surface-section dark:bg-surface-card hover:border-primary/70 border border-surface-border rounded-lg transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
              title="توليد كود تلقائي"
            >
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span>توليد تلقائي</span>
            </button>
          </div>
        </div>

        <template v-if="modelValue.type !== 'service'">
          <!-- 2. طريقة التقييم المالي -->
          <div>
            <AppDropdown
              id="adv-product-valuation"
              label="طريقة التقييم المالي *"
              :model-value="modelValue.valuation_method"
              :options="[
                { id: 'avco', name: 'المتوسط المتحرك (AVCO)' },
                { id: 'fifo', name: 'الوارد أولاً يصرف أولاً (FIFO)' },
                { id: 'standard', name: 'التكلفة المعيارية (Standard)' },
              ]"
              @update:model-value="updateField('valuation_method', $event)"
            />
          </div>

          <!-- 3. طريقة التتبع المخزني -->
          <div class="space-y-2">
            <AppDropdown
              id="adv-product-tracking"
              label="طريقة التتبع المخزني *"
              :model-value="modelValue.tracking_type"
              :options="[
                { id: 'none', name: 'بدون تتبع (رصيد إجمالي عادي)' },
                { id: 'by_batch', name: 'بالدفعة وتاريخ الصلاحية (Batch/Lot)' },
                { id: 'by_serial', name: 'بالرقم التسلسلي العددي (Serial)' },
                { id: 'by_weight_serial', name: 'بالسيريال الوزني (أسطوانات / أوزان ميزان)' },
              ]"
              @update:model-value="updateField('tracking_type', $event)"
            />

            <div
              v-if="modelValue.tracking_type === 'by_weight_serial'"
              class="p-3 rounded-lg bg-surface-card border border-info/40 text-text-primary text-xs leading-relaxed"
            >
              <span class="font-bold text-info block mb-0.5">
                نظام التتبع بالسيريال الوزني وقراءات الميزان:
              </span>
              يتم قيد حركات المخزون والمحاسبة بصافي الوزن الفعلي، مع ربط كل أسطوانة برقم سيريال
              مستقل وأوزان ميزان (فارغ وقائم).
            </div>
          </div>

          <!-- 4. سياسة الخصم من المخزون -->
          <div>
            <AppDropdown
              id="adv-product-policy"
              label="سياسة الخصم من المخزون *"
              :model-value="modelValue.inventory_policy"
              :options="inventoryPolicyOptions"
              @update:model-value="updateField('inventory_policy', $event)"
            />
          </div>
        </template>

        <!-- 5. الأسماء البديلة -->
        <div>
          <AppInput
            id="adv-product-aliases"
            type="text"
            label="الأسماء البديلة / أرقام القطع التجارية (Aliases)"
            :model-value="modelValue.aliases"
            @update:model-value="updateField('aliases', $event)"
            placeholder="أرقام القطع لدى الموردين، الاسم الشائع، أو رموز بديلة لتسريع البحث..."
          />
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import BomItemsTable from './BomItemsTable.vue'
import {
  calculateMargin,
  calculateRawSalePrice,
  applyPriceRounding,
} from '@/modules/inventory/views/products/composables/useProductPricing'

const props = defineProps({
  modelValue: { type: Object, required: true },
  activeTab: { type: String, required: true },
  unitsList: { type: Array, default: () => [] },
  priceLists: { type: Array, default: () => [] },
  warehouses: { type: Array, default: () => [] },
  currentProductId: { type: [Number, String], default: null },
  isMarginLocked: { type: Boolean, default: false },
  roundingStep: { type: Number, default: 0 },
  roundingMode: { type: String, default: 'ceil' },
})

const emit = defineEmits(['update:modelValue'])

const inventoryPolicyOptions = computed(() => {
  if (props.modelValue.type === 'composite') {
    return [
      { id: 'auto_deduct_bom_on_sale', name: 'خصم تلقائي لمكونات الوصفة (BOM)' },
      { id: 'no_stock_deduction', name: 'تحضير عند الطلب (بدون خصم مخزون)' },
      { id: 'production_order_required', name: 'إنتاج مسبق بأمر تشغيل (خصم من المنتج التام)' },
    ]
  }

  return [
    { id: 'direct_deduction', name: 'خصم مباشر من رصيد الصنف عند العمليات' },
    { id: 'no_stock_deduction', name: 'بدون خصم مخزون عند البيع' },
    { id: 'production_order_required', name: 'يتطلب أمر تشغيل / إنتاج' },
  ]
})

const toNumericPrice = (value) => {
  if (value === null || value === undefined || value === '') return 0
  const num = Number(value)
  return Number.isFinite(num) ? num : 0
}

const getUnitCost = (unit) => {
  const baseCost = Number(props.modelValue.cost_price) || 0
  const factor = Number(unit?.conversion_factor) > 0 ? Number(unit.conversion_factor) : 1
  return baseCost * factor
}

const additionalUnitsList = computed(() => {
  if (!props.modelValue.units) return []
  return props.modelValue.units
    .map((unit, index) => ({ unit, index }))
    .filter((item) => !item.unit.is_base_unit)
})

const flattenedPrices = computed(() => {
  if (!Array.isArray(props.modelValue.units)) return []
  const list = []
  props.modelValue.units.forEach((unit, unitIdx) => {
    const prices = Array.isArray(unit.prices) ? unit.prices : []
    prices.forEach((priceRow, priceIdx) => {
      list.push({ unitIdx, priceIdx, unit, priceRow })
    })
  })
  return list
})

const customPricesCount = computed(() => flattenedPrices.value.length)

const reorderRulesCount = computed(() => {
  return props.modelValue.reorder_rules?.length || 0
})

const updateField = (field, value) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}

const generateSku = () => {
  const prefixMap = {
    storable: 'PRD',
    composite: 'CMP',
    raw_material: 'RAW',
    service: 'SRV',
  }
  const prefix = prefixMap[props.modelValue.type] || 'PRD'
  const randomSuffix = Math.floor(100000 + Math.random() * 900000)
  updateField('sku', `${prefix}-${randomSuffix}`)
}

const getUnitName = (unitId) => {
  if (!unitId) return ''
  const found = props.unitsList.find((u) => Number(u.id) === Number(unitId))
  return found ? found.name : ''
}

const getPriceRowMargin = (unit, priceRow) => {
  const sale = Number(priceRow?.price) || 0
  const unitCost = getUnitCost(unit)
  const profit = Number((sale - unitCost).toFixed(2))
  const margin = sale > 0 ? Number((((sale - unitCost) / sale) * 100).toFixed(1)) : 0
  return { profit, margin }
}

const getUnitMarginSummary = (unit) => {
  const firstPriceRow = unit?.prices?.[0] || { price: 0 }
  return getPriceRowMargin(unit, firstPriceRow)
}

const getRowDisplayedMargin = (unit, priceRow) => {
  if (
    priceRow?.profit_margin !== null &&
    priceRow?.profit_margin !== undefined &&
    priceRow?.profit_margin !== ''
  ) {
    const val = Number(priceRow.profit_margin)
    if (Number.isFinite(val)) {
      return Number(val.toFixed(2))
    }
  }

  const sale = Number(priceRow?.price) || 0
  const unitCost = getUnitCost(unit)
  if (sale > 0 && unitCost > 0) {
    const derived = calculateMargin(unitCost, sale)
    return derived !== null ? Number(derived.toFixed(2)) : ''
  }

  return ''
}

const getUnitBasePrice = (unit) => {
  if (!unit.prices || unit.prices.length === 0) return 0
  return unit.prices[0].price || 0
}

const setUnitBasePrice = (unitIdx, priceValue) => {
  const numericPrice = toNumericPrice(priceValue)
  const updatedUnits = [...props.modelValue.units]
  const targetUnit = updatedUnits[unitIdx]
  const unitCost = getUnitCost(targetUnit)
  const calculatedMargin =
    numericPrice > 0 && unitCost > 0 ? calculateMargin(unitCost, numericPrice) : null

  const currentPrices = [...(targetUnit.prices || [])]
  const defaultPriceListId = props.priceLists[0]?.id || null

  if (currentPrices.length === 0) {
    currentPrices.push({
      price_list_id: defaultPriceListId,
      price: numericPrice,
      profit_margin: calculatedMargin,
      min_quantity: 1,
    })
  } else {
    currentPrices[0] = {
      ...currentPrices[0],
      price_list_id: currentPrices[0].price_list_id || defaultPriceListId,
      price: numericPrice,
      profit_margin: calculatedMargin,
      min_quantity: currentPrices[0].min_quantity || 1,
    }
  }

  updatedUnits[unitIdx] = {
    ...targetUnit,
    prices: currentPrices,
  }
  updateField('units', updatedUnits)
}

const addUnitRow = () => {
  const defaultPriceListId = props.priceLists[0]?.id || null
  const newUnits = [
    ...props.modelValue.units,
    {
      unit_id: null,
      conversion_factor: 12,
      is_base_unit: false,
      is_purchase_unit: props.modelValue.can_be_purchased ?? true,
      is_sale_unit: props.modelValue.can_be_sold ?? true,
      barcodes: [''],
      prices: defaultPriceListId
        ? [{ price_list_id: defaultPriceListId, price: 0, profit_margin: null, min_quantity: 1 }]
        : [],
    },
  ]
  updateField('units', newUnits)
}

const updateUnitRow = (index, field, value) => {
  const updatedUnits = [...props.modelValue.units]
  const currentUnit = { ...updatedUnits[index], [field]: value }

  if (field === 'conversion_factor') {
    const baseCost = Number(props.modelValue.cost_price) || 0
    const oldFactor =
      Number(updatedUnits[index].conversion_factor) > 0
        ? Number(updatedUnits[index].conversion_factor)
        : 1
    const newFactor = Number(value) > 0 ? Number(value) : 1
    const oldUnitCost = baseCost * oldFactor
    const newUnitCost = baseCost * newFactor

    if (Array.isArray(currentUnit.prices) && newUnitCost > 0) {
      currentUnit.prices = currentUnit.prices.map((pRow) => {
        const storedMargin =
          pRow.profit_margin !== null &&
          pRow.profit_margin !== undefined &&
          pRow.profit_margin !== ''
            ? Number(pRow.profit_margin)
            : Number(pRow.price) > 0 && oldUnitCost > 0
              ? calculateMargin(oldUnitCost, Number(pRow.price))
              : null

        if (props.isMarginLocked && storedMargin !== null && storedMargin < 100) {
          const rawSale = calculateRawSalePrice(newUnitCost, storedMargin)
          const roundedSale = applyPriceRounding(rawSale, props.roundingStep, props.roundingMode)
          return {
            ...pRow,
            price: roundedSale,
            profit_margin: storedMargin,
          }
        }

        const currentSale = Number(pRow.price) || 0
        return {
          ...pRow,
          profit_margin: currentSale > 0 ? calculateMargin(newUnitCost, currentSale) : null,
        }
      })
    }
  }

  updatedUnits[index] = currentUnit
  updateField('units', updatedUnits)
}

const removeUnitRow = (index) => {
  const updatedUnits = props.modelValue.units.filter((_, i) => i !== index)
  updateField('units', updatedUnits)
}

const addPriceRow = () => {
  const units = Array.isArray(props.modelValue.units) ? props.modelValue.units : []
  if (units.length === 0) return

  const targetUnitIdx = units.findIndex((u) => u.is_base_unit)
  const unitIdx = targetUnitIdx !== -1 ? targetUnitIdx : 0
  const existingPrices = Array.isArray(units[unitIdx].prices) ? units[unitIdx].prices : []

  const usedPriceListIds = existingPrices.map((p) => Number(p.price_list_id))
  const nextAvailableList = props.priceLists.find((pl) => !usedPriceListIds.includes(Number(pl.id)))
  const resolvedPriceListId = nextAvailableList?.id ?? props.priceLists[0]?.id ?? null

  const updatedUnits = [...units]
  updatedUnits[unitIdx] = {
    ...updatedUnits[unitIdx],
    prices: [
      ...existingPrices,
      { price_list_id: resolvedPriceListId, price: 0, profit_margin: null, min_quantity: 1 },
    ],
  }
  updateField('units', updatedUnits)
}

const movePriceRowUnit = (oldUnitIdx, priceIdx, newUnitIdx) => {
  if (oldUnitIdx === newUnitIdx) return
  const updatedUnits = props.modelValue.units.map((u) => ({
    ...u,
    prices: [...(u.prices || [])],
  }))

  const oldUnit = updatedUnits[oldUnitIdx]
  const newUnit = updatedUnits[newUnitIdx]
  const [movedPrice] = oldUnit.prices.splice(priceIdx, 1)
  if (!movedPrice || !newUnit) return

  const oldUnitCost = getUnitCost(oldUnit)
  const newUnitCost = getUnitCost(newUnit)
  const storedMargin =
    movedPrice.profit_margin !== null &&
    movedPrice.profit_margin !== undefined &&
    movedPrice.profit_margin !== ''
      ? Number(movedPrice.profit_margin)
      : Number(movedPrice.price) > 0 && oldUnitCost > 0
        ? calculateMargin(oldUnitCost, Number(movedPrice.price))
        : null

  if (props.isMarginLocked && storedMargin !== null && storedMargin < 100 && newUnitCost > 0) {
    const rawSale = calculateRawSalePrice(newUnitCost, storedMargin)
    movedPrice.price = applyPriceRounding(rawSale, props.roundingStep, props.roundingMode)
    movedPrice.profit_margin = storedMargin
  } else {
    const currentSale = Number(movedPrice.price) || 0
    movedPrice.profit_margin =
      currentSale > 0 && newUnitCost > 0 ? calculateMargin(newUnitCost, currentSale) : null
  }

  newUnit.prices.push(movedPrice)
  updateField('units', updatedUnits)
}

const updateUnitPriceRow = (unitIdx, priceIdx, field, value) => {
  const updatedUnits = [...props.modelValue.units]
  const updatedPrices = [...(updatedUnits[unitIdx].prices || [])]
  updatedPrices[priceIdx] = { ...updatedPrices[priceIdx], [field]: value }
  updatedUnits[unitIdx] = { ...updatedUnits[unitIdx], prices: updatedPrices }
  updateField('units', updatedUnits)
}

const handleRowSalePriceChange = (unitIdx, priceIdx, rawPriceValue) => {
  const numericPrice = toNumericPrice(rawPriceValue)
  const updatedUnits = [...props.modelValue.units]
  const targetUnit = updatedUnits[unitIdx]
  const unitCost = getUnitCost(targetUnit)
  const updatedPrices = [...(targetUnit.prices || [])]

  const calculatedMargin =
    numericPrice > 0 && unitCost > 0 ? calculateMargin(unitCost, numericPrice) : null

  updatedPrices[priceIdx] = {
    ...updatedPrices[priceIdx],
    price: numericPrice,
    profit_margin: calculatedMargin,
  }
  updatedUnits[unitIdx] = { ...targetUnit, prices: updatedPrices }
  updateField('units', updatedUnits)
}

const handleRowTargetMarginChange = (unitIdx, priceIdx, rawMarginValue) => {
  if (rawMarginValue === '' || rawMarginValue === null || rawMarginValue === undefined) return
  const numericMargin = Number(rawMarginValue)
  if (!Number.isFinite(numericMargin) || numericMargin >= 100) return

  const targetMargin = Number(numericMargin.toFixed(4))
  const updatedUnits = [...props.modelValue.units]
  const targetUnit = updatedUnits[unitIdx]
  const unitCost = getUnitCost(targetUnit)
  const updatedPrices = [...(targetUnit.prices || [])]

  const currentRow = { ...updatedPrices[priceIdx], profit_margin: targetMargin }

  if (unitCost > 0) {
    const rawSale = calculateRawSalePrice(unitCost, targetMargin)
    currentRow.price = applyPriceRounding(rawSale, props.roundingStep, props.roundingMode)
  }

  updatedPrices[priceIdx] = currentRow
  updatedUnits[unitIdx] = { ...targetUnit, prices: updatedPrices }
  updateField('units', updatedUnits)
}

const removeUnitPriceRow = (unitIdx, priceIdx) => {
  const updatedUnits = [...props.modelValue.units]
  const updatedPrices = (updatedUnits[unitIdx].prices || []).filter((_, i) => i !== priceIdx)
  updatedUnits[unitIdx] = { ...updatedUnits[unitIdx], prices: updatedPrices }
  updateField('units', updatedUnits)
}

const isWarehouseSelectedElsewhere = (warehouseId, currentRuleIdx) => {
  const rules = props.modelValue.reorder_rules || []
  return rules.some(
    (r, idx) => idx !== currentRuleIdx && Number(r.warehouse_id) === Number(warehouseId),
  )
}

const addReorderRule = () => {
  const currentRules = props.modelValue.reorder_rules || []
  const usedWarehouseIds = currentRules.map((r) => Number(r.warehouse_id))
  const firstUnusedWarehouse = props.warehouses.find(
    (wh) => !usedWarehouseIds.includes(Number(wh.id)),
  )

  const updatedRules = [
    ...currentRules,
    {
      warehouse_id: firstUnusedWarehouse?.id ?? null,
      min_quantity: 0,
      max_quantity: 0,
      reorder_quantity: 0,
      is_active: true,
    },
  ]
  updateField('reorder_rules', updatedRules)
}

const updateReorderRule = (ruleIdx, field, value) => {
  const updatedRules = [...(props.modelValue.reorder_rules || [])]
  updatedRules[ruleIdx] = { ...updatedRules[ruleIdx], [field]: value }
  updateField('reorder_rules', updatedRules)
}

const removeReorderRule = (ruleIdx) => {
  const updatedRules = (props.modelValue.reorder_rules || []).filter((_, i) => i !== ruleIdx)
  updateField('reorder_rules', updatedRules)
}
</script>
