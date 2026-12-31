<!-- src/modules/sales/views/pos/components/PosRetailWorkspace.vue -->
<template>
  <div class="flex-1 flex flex-col min-h-0 p-3 gap-3 overflow-hidden font-sans" dir="rtl">
    <!-- 1. المنطقة الرئيسية: جدول البحث والإدخال السطري + لوحة الأصناف السريعة القابلة للطي -->
    <div class="flex-1 min-h-0 flex gap-3 overflow-hidden">
      <!-- منصة جدول السلة المجسّمة (3D Elevated Stage) -->
      <div class="flex-1 min-w-0 invoice-stage-3d rounded-2xl flex flex-col overflow-hidden">
        <div class="flex-1 overflow-auto">
          <table class="w-full border-collapse text-right text-sm">
            <thead class="invoice-thead-3d sticky top-0 z-10 h-12 select-none tracking-tight">
              <tr>
                <th
                  class="px-3 py-2.5 w-20 text-center text-slate-400 dark:text-slate-600 font-mono"
                >
                  #
                </th>
                <th
                  class="px-3 py-2.5 min-w-[280px] text-right font-black text-white dark:text-slate-900 text-sm"
                >
                  <span class="inline-flex items-center gap-2">
                    <span
                      class="w-2.5 h-2.5 rounded-full bg-primary ring-4 ring-primary/25 inline-block"
                    ></span>
                    بيان الصنف أو مسح الباركود
                  </span>
                </th>
                <th
                  class="px-3 py-2.5 min-w-[130px] w-36 text-center font-bold text-slate-200 dark:text-slate-800"
                >
                  وحدة البيع
                </th>
                <th
                  class="px-3 py-2.5 min-w-[155px] w-44 text-center font-bold text-slate-200 dark:text-slate-800"
                >
                  الكمية
                </th>
                <th
                  class="px-3 py-2.5 min-w-[135px] w-36 text-center font-bold text-slate-200 dark:text-slate-800"
                >
                  سعر الوحدة
                </th>
                <th
                  class="px-3 py-2.5 min-w-[140px] w-40 text-center font-black text-primary-light dark:text-primary-dark text-sm"
                >
                  الإجمالي
                </th>
                <th
                  class="px-3 py-2.5 min-w-[95px] w-28 text-center font-bold text-slate-300 dark:text-slate-700"
                >
                  المخزون
                </th>
                <th
                  class="px-3 py-2.5 w-14 text-center font-bold text-slate-400 dark:text-slate-600"
                >
                  حذف
                </th>
              </tr>
            </thead>

            <tbody class="divide-y divide-surface-border/70">
              <tr
                v-for="(row, index) in cartItems"
                :key="row.uid"
                :ref="(el) => setRowRef(el, index)"
                class="invoice-row-3d animate-row-enter min-h-[64px]"
                :class="[
                  row.product_id ? 'invoice-row-filled' : 'invoice-row-empty',
                  { 'animate-flash-merge': row._flashing },
                ]"
              >
                <!-- 1. تسلسل السطر وشارة الكود -->
                <td class="px-3 py-3 text-center font-mono align-middle">
                  <div class="flex items-center justify-center gap-1.5">
                    <span
                      class="w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs"
                      :class="
                        row.product_id
                          ? 'bg-primary text-white shadow-2xs'
                          : 'bg-surface-ground text-text-muted border border-surface-border'
                      "
                    >
                      {{ index + 1 }}
                    </span>
                    <span
                      v-if="row.product_id"
                      class="text-[11px] px-1.5 py-0.5 rounded font-mono font-bold bg-primary/10 text-primary border border-primary/25 whitespace-nowrap"
                    >
                      PRD-{{ row.product_id }}
                    </span>
                    <span
                      v-else
                      class="text-[10px] px-1.5 py-0.5 rounded font-sans font-bold bg-warning/15 text-warning border border-warning/30 whitespace-nowrap"
                    >
                      مسح
                    </span>
                  </div>
                </td>

                <!-- 2. بيان الصنف والبحث والباركود المباشر -->
                <td class="px-3 py-3 align-middle">
                  <div class="relative w-full h-11 flex items-center">
                    <input
                      :ref="(el) => setCellRef(el, index, 'name')"
                      type="text"
                      autocomplete="off"
                      v-model="row.product_name"
                      @focus="onNameInputFocus(index, $event)"
                      @input="onItemNameInput(row, index, $event)"
                      @blur="closeSearchDropdownDelayed"
                      @keydown="handleModernNameKeydown($event, row, index)"
                      placeholder="امسح الباركود أو اكتب اسم الصنف (مثال: 2*باركود)..."
                      :class="[
                        'w-full h-11 pl-3 rounded-xl text-text-primary outline-none transition-all placeholder:text-text-muted placeholder:font-normal',
                        row.product_id
                          ? 'invoice-input-seamless pr-3.5 border text-base font-black'
                          : 'invoice-cell-input-3d pr-10 bg-surface-card border border-primary/45 hover:border-primary focus:border-primary text-sm font-bold',
                      ]"
                    />

                    <span
                      v-if="!row.product_id"
                      class="absolute right-3 inset-y-0 flex items-center text-primary/85 pointer-events-none"
                    >
                      <QrCodeIcon class="w-5 h-5" />
                    </span>

                    <span
                      v-if="!row.product_id && searchingProducts && activeDropdownIndex === index"
                      class="absolute left-3 inset-y-0 flex items-center text-[11px] font-bold text-primary animate-pulse pointer-events-none"
                    >
                      بحث...
                    </span>
                  </div>
                  <LineOffer class="mt-1" :line="row" />
                </td>

                <!-- 3. وحدة البيع -->
                <td class="px-3 py-3 text-center align-middle">
                  <template v-if="row.product_id">
                    <div
                      v-if="row.available_units && row.available_units.length > 1"
                      class="relative inline-flex items-center justify-center h-10 max-w-full"
                    >
                      <select
                        :ref="(el) => setCellRef(el, index, 'unit')"
                        :value="row.unit_id"
                        @focus="handleFieldFocus($event)"
                        @change="$emit('update-unit', index, Number($event.target.value))"
                        @keydown="handleModernUnitKeydown($event, row, index)"
                        class="invoice-pill-editable h-10 min-w-[100px] max-w-[142px] pr-3 pl-6 border rounded-xl text-text-primary text-xs font-extrabold outline-none appearance-none cursor-pointer transition-all"
                      >
                        <option
                          v-for="u in row.available_units"
                          :key="u.unit_id"
                          :value="u.unit_id"
                          class="bg-surface-section text-text-primary font-bold"
                        >
                          {{ u.unit_name }}
                        </option>
                      </select>
                      <span
                        class="absolute left-2.5 inset-y-0 flex items-center text-text-muted pointer-events-none text-[9px]"
                      >
                        ▼
                      </span>
                    </div>
                    <span
                      v-else
                      class="inline-flex items-center justify-center h-10 px-3 rounded-xl bg-surface-ground/70 text-xs font-extrabold text-text-secondary"
                    >
                      {{ row.unit_name || 'وحدة' }}
                    </span>
                  </template>
                  <span v-else class="text-text-muted/35 font-mono select-none">—</span>
                </td>

                <!-- 4. الكمية المباعة (بدون أسهم number + أزرار +/- خارج مسار Tab) -->
                <td class="px-3 py-3 align-middle">
                  <template v-if="row.product_id">
                    <div class="h-10 flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        tabindex="-1"
                        class="w-8 h-10 rounded-xl border border-surface-border bg-surface-card hover:border-primary hover:text-primary text-text-primary font-black text-base transition-colors cursor-pointer shrink-0"
                        title="إنقاص الكمية"
                        @click="$emit('decrement-qty', index)"
                      >
                        −
                      </button>

                      <input
                        :ref="(el) => setCellRef(el, index, 'qty')"
                        type="text"
                        inputmode="decimal"
                        :value="getQtyDisplayValue(row, index)"
                        @focus="onQtyFocus(index, $event)"
                        @blur="onQtyBlur(index, $event)"
                        @input="onQtyInput(index, $event)"
                        @keydown="handleModernQtyKeydown($event, row, index)"
                        placeholder="0"
                        :class="[
                          'invoice-pill-editable w-20 h-10 px-2 text-center font-mono font-black text-base border rounded-xl text-text-primary outline-none transition-all',
                          { 'animate-qty-pop !border-primary !text-primary': row._popping },
                        ]"
                      />

                      <button
                        type="button"
                        tabindex="-1"
                        class="w-8 h-10 rounded-xl border border-surface-border bg-surface-card hover:border-primary hover:text-primary text-text-primary font-black text-base transition-colors cursor-pointer shrink-0"
                        title="زيادة الكمية"
                        @click="$emit('increment-qty', index)"
                      >
                        +
                      </button>
                    </div>
                  </template>
                  <div
                    v-else
                    class="h-10 flex items-center justify-center text-text-muted/35 font-mono select-none"
                  >
                    —
                  </div>
                </td>

                <!-- 5. سعر الوحدة (تنسيق فواصل الآلاف لحظياً أثناء الكتابة وعند الخروج) -->
                <td class="px-3 py-3 align-middle">
                  <template v-if="row.product_id">
                    <div class="flex flex-col items-center justify-center">
                      <input
                        :ref="(el) => setCellRef(el, index, 'price')"
                        type="text"
                        inputmode="decimal"
                        :value="getPriceDisplayValue(row, index)"
                        @focus="onPriceFocus(index, $event)"
                        @blur="onPriceBlur(index, $event)"
                        @input="onPriceInput(index, $event)"
                        @keydown="handleModernPriceKeydown($event, row, index)"
                        placeholder="0"
                        :class="[
                          'w-full h-10 px-2.5 text-center font-mono font-black text-sm rounded-xl outline-none transition-all',
                          isLinePriceBelowMin(row)
                            ? 'bg-danger/10 text-danger border border-danger/60 focus:border-danger shadow-sm'
                            : 'invoice-pill-editable border text-text-primary',
                        ]"
                      />
                      <span
                        v-if="isLinePriceBelowMin(row)"
                        class="text-[10px] text-danger font-bold mt-1 whitespace-nowrap animate-pulse"
                      >
                        الأدنى: {{ formatSmartNumber(getLineMinAllowedPrice(row)) }}
                      </span>
                    </div>
                  </template>
                  <div
                    v-else
                    class="h-10 flex items-center justify-center text-text-muted/35 font-mono select-none"
                  >
                    —
                  </div>
                </td>

                <!-- 6. الإجمالي (بدون كلمة جنيه وعلى سطر واحد واضح) -->
                <td class="px-3 py-3 text-center align-middle select-none">
                  <s
                    v-if="row.loyalty_offer_id"
                    class="mb-0.5 block font-mono text-xs text-text-muted"
                  >
                    {{ formatSmartNumber(priceBefore(row)) }}
                  </s>
                  <div class="h-10 flex items-center justify-center">
                    <div
                      v-if="row.product_id"
                      :class="[
                        'inline-flex items-center justify-center min-w-[104px] h-10 px-3.5 rounded-xl border transition-all whitespace-nowrap',
                        Number(row.total_amount) > 0
                          ? 'bg-primary/12 border-primary/35 text-primary shadow-2xs'
                          : 'bg-surface-ground/80 border-surface-border/60 text-text-secondary',
                        { 'animate-qty-pop !bg-primary/25 !border-primary': row._popping },
                      ]"
                    >
                      <span class="font-mono font-black text-base tracking-tight">
                        {{ formatSmartNumber(row.total_amount) }}
                      </span>
                    </div>
                    <span v-else class="text-text-muted/35 font-mono">—</span>
                  </div>
                </td>

                <!-- 7. المخزون المتاح -->
                <td class="px-3 py-3 text-center align-middle select-none">
                  <div class="h-10 flex items-center justify-center">
                    <template v-if="row.product_id">
                      <span
                        v-if="row.inventory_policy === 'no_stock_deduction'"
                        class="font-sans font-bold text-[11px] px-2.5 py-1 rounded-lg bg-surface-ground/85 text-text-muted border border-surface-border/60 whitespace-nowrap"
                        title="صنف يُباع دون خصم مخزني مباشر"
                      >
                        عند الطلب
                      </span>
                      <span
                        v-else-if="getLineAvailableStock(row) !== null"
                        class="font-mono font-extrabold text-xs px-2.5 py-1.5 rounded-lg bg-surface-ground/85 whitespace-nowrap"
                        :class="getRetailLineStockClass(row)"
                        :title="
                          row.inventory_policy === 'auto_deduct_bom_on_sale'
                            ? 'الكمية القابلة للتحضير من مكونات الوصفة (BOM)'
                            : 'الرصيد المتوفر بالمستودع'
                        "
                      >
                        {{
                          row.inventory_policy === 'auto_deduct_bom_on_sale'
                            ? `وصفة · ${formatSmartNumber(getLineAvailableStock(row))}`
                            : formatSmartNumber(getLineAvailableStock(row))
                        }}
                      </span>
                      <span v-else class="text-text-muted/50 font-mono">—</span>
                    </template>
                    <span v-else class="text-text-muted/35 font-mono">—</span>
                  </div>
                </td>

                <!-- 8. زر الحذف -->
                <td class="px-3 py-3 text-center align-middle">
                  <div class="h-10 flex items-center justify-center">
                    <button
                      type="button"
                      tabindex="-1"
                      @click="handleRemoveRowWithFocus(index)"
                      class="p-2 text-text-muted hover:text-danger hover:bg-danger/10 rounded-xl transition-colors cursor-pointer"
                      title="حذف هذا السطر (Alt + Delete)"
                    >
                      <TrashIcon class="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- رموز مُسحت ولم تُضف: تبقى ظاهرة حتى يعالجها الكاشير -->
        <div
          v-if="unresolvedScans.length > 0"
          role="alert"
          class="px-4 py-2 max-h-28 overflow-y-auto bg-warning/10 border-t border-warning/40 flex flex-wrap items-center gap-2 text-xs shrink-0"
        >
          <span class="font-black text-amber-800 dark:text-amber-300">لم يُضف إلى الفاتورة:</span>
          <div
            v-for="scan in unresolvedScans"
            :key="scan.id"
            class="animate-loyalty-enter inline-flex items-center gap-2.5 rounded-xl border border-warning/45 bg-surface-card px-3 py-1.5"
          >
            <strong class="font-mono text-sm text-text-primary" dir="ltr">{{ scan.text }}</strong>
            <span class="text-text-secondary">
              {{ SCAN_REASONS[scan.reason].text }}
              <template v-if="scan.count > 1">({{ scan.count }} مرات)</template>
            </span>
            <button
              type="button"
              class="font-bold text-primary underline-offset-4 hover:underline cursor-pointer"
              @click="handleUnresolvedScan(scan)"
            >
              {{ SCAN_REASONS[scan.reason].action }}
            </button>
            <button
              type="button"
              class="font-bold text-text-secondary underline-offset-4 hover:text-danger hover:underline cursor-pointer"
              @click="dismissUnresolvedScan(scan)"
            >
              تجاهل
            </button>
          </div>
        </div>

        <!-- شريط الإضافة السريع والتلميحات أسفل الجدول -->
        <div
          class="px-4 py-2 bg-surface-ground/60 border-t border-surface-border/80 flex flex-wrap items-center justify-between gap-2 shrink-0"
        >
          <div class="flex items-center gap-2">
            <button
              type="button"
              tabindex="-1"
              @click="handleAddNewLineWithFocus"
              class="h-8 px-3.5 bg-surface-card hover:bg-primary hover:text-white text-primary border border-primary/45 hover:border-primary text-xs font-black rounded-xl transition-all flex items-center gap-1.5 active:scale-95 shadow-2xs cursor-pointer"
            >
              <PlusIcon class="w-3.5 h-3.5" />
              <span>إضافة سطر جديد (Ctrl + Enter)</span>
            </button>

            <button
              v-if="effectiveSettings.enable_quick_items"
              type="button"
              tabindex="-1"
              class="h-8 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              :class="
                isQuickPanelOpen
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-surface-border bg-surface-card text-text-secondary hover:text-text-primary'
              "
              @click="isQuickPanelOpen = !isQuickPanelOpen"
            >
              <BoltIcon class="w-3.5 h-3.5 shrink-0" />
              <span>الأصناف السريعة</span>
            </button>
          </div>

          <div class="flex items-center gap-3 text-xs text-text-secondary">
            <span class="hidden md:inline text-[11px] text-text-muted">
              تلميح: اكتب
              <kbd
                class="px-1.5 py-0.5 bg-surface-card border border-surface-border rounded text-[10px] font-mono"
                >2*</kbd
              >
              قبل الباركود لمضاعفة الكمية •
              <kbd
                class="px-1.5 py-0.5 bg-surface-card border border-surface-border rounded text-[10px] font-mono"
                >F2</kbd
              >
              للعودة للبحث
            </span>
            <span v-if="waitingScans.length > 0" class="font-bold text-primary animate-pulse">
              قيد الإضافة: {{ waitingScans.length }}
            </span>
            <span
              class="px-2.5 py-1 rounded-lg bg-surface-card border border-surface-border font-mono shadow-2xs"
            >
              الأصناف المدرجة:
              <strong class="text-primary font-black text-sm mr-1">{{ validItemsCount }}</strong>
            </span>
          </div>
        </div>
      </div>

      <!-- لوحة الأصناف السريعة القابلة للطي (فقط عند enable_quick_items = true) -->
      <aside
        v-if="effectiveSettings.enable_quick_items && isQuickPanelOpen"
        class="w-72 xl:w-80 shrink-0 bg-surface-section rounded-2xl border border-surface-border flex flex-col overflow-hidden"
      >
        <div class="p-3 border-b border-surface-border space-y-2">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-black text-text-primary flex items-center gap-1.5">
              <BoltIcon class="w-4 h-4 text-primary" />
              <span>الأصناف السريعة</span>
            </h3>
            <button
              type="button"
              tabindex="-1"
              class="text-xs text-text-muted hover:text-text-primary cursor-pointer"
              @click="isQuickPanelOpen = false"
            >
              طي ✕
            </button>
          </div>

          <input
            v-model="quickFilter"
            type="text"
            placeholder="تصفية سريعة..."
            class="w-full h-8 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
          />
        </div>

        <div class="flex-1 overflow-y-auto p-2.5">
          <div v-if="loadingCatalog" class="py-10 text-center text-xs text-text-muted">
            جاري تحميل الأصناف السريعة...
          </div>

          <div
            v-else-if="quickItemsList.length === 0"
            class="py-10 text-center text-xs text-text-muted"
          >
            لا توجد أصناف مطابقة.
          </div>

          <div v-else class="grid grid-cols-2 gap-2">
            <button
              v-for="prod in quickItemsList"
              :key="prod.id"
              type="button"
              tabindex="-1"
              class="p-2.5 rounded-xl border border-surface-border bg-surface-card hover:border-primary text-right transition-all cursor-pointer flex flex-col justify-between gap-1.5 min-h-[78px]"
              @click="onQuickItemClick(prod)"
            >
              <span class="text-xs font-bold text-text-primary line-clamp-2 leading-snug">
                {{ prod.name }}
              </span>
              <div class="flex items-center justify-between gap-1">
                <span class="text-xs font-mono font-black text-primary">
                  {{ formatSmartNumber(prod.resolved_price ?? 0) }}
                </span>
                <span
                  v-if="getProductQtyInCart(prod.id) > 0"
                  class="px-1.5 py-0.2 rounded-full bg-primary text-white text-[10px] font-mono font-bold"
                >
                  {{ formatSmartNumber(getProductQtyInCart(prod.id)) }}
                </span>
              </div>
            </button>
          </div>
        </div>
      </aside>
    </div>

    <CashierLoyaltyPanel
      v-if="loyalty?.isEnabled"
      :loyalty="loyalty"
      @choose-customer="$emit('choose-customer')"
    />

    <!-- 2. شريط الإجماليات والخصم العام والتحصيل السفلي -->
    <div
      class="bg-surface-section rounded-2xl border border-surface-border p-3 shadow-sm flex flex-wrap items-center justify-between gap-3 shrink-0"
    >
      <!-- خصم الفاتورة ككل ومعلومات السلة -->
      <div class="flex flex-wrap items-center gap-3">
        <div
          class="flex items-center gap-1.5 bg-surface-ground px-3 py-1.5 rounded-xl border border-surface-border"
        >
          <span class="text-xs font-bold text-text-secondary">خصم الفاتورة:</span>
          <select
            :value="discountType"
            class="bg-transparent text-xs font-bold text-text-primary outline-none cursor-pointer"
            @change="$emit('update:discountType', $event.target.value)"
          >
            <option value="fixed" class="bg-surface-section">مبلغ</option>
            <option value="percentage" class="bg-surface-section">%</option>
          </select>
          <input
            type="text"
            inputmode="decimal"
            :value="discountValue === 0 ? '' : discountValue"
            placeholder="0"
            class="w-20 h-8 px-2 rounded-lg bg-surface-card border border-surface-border text-xs font-mono font-bold text-danger text-center outline-none focus:border-primary"
            @input="onHeaderDiscountInput($event)"
          />
        </div>

        <div class="text-xs text-text-secondary flex items-center gap-3">
          <span v-if="headerDiscountAmount > 0" class="text-danger font-bold font-mono">
            الخصم: -{{ formatSmartNumber(headerDiscountAmount) }}
          </span>
        </div>
      </div>

      <!-- الإجمالي النهائي وأزرار الإجراء -->
      <div class="flex flex-wrap items-center gap-2.5">
        <div
          class="px-4 py-2 rounded-xl bg-primary/10 border border-primary/35 flex items-center gap-3"
        >
          <span class="text-xs font-black text-primary">الإجمالي النهائي:</span>
          <span
            class="text-xl sm:text-2xl font-mono font-black text-primary transition-opacity"
            :class="{ 'opacity-50': loyalty?.isUpdating }"
            :aria-busy="loyalty?.isUpdating"
          >
            {{ formatSmartNumber(grandTotal) }}
          </span>
        </div>

        <AppButton
          variant="secondary"
          :disabled="validItemsCount === 0 || isSuspending || isCheckingOut"
          @click="$emit('reset-cart')"
        >
          تفريغ
        </AppButton>

        <AppButton
          variant="secondary"
          :disabled="!hasItems || isSuspending || isCheckingOut || isWaitingForScans"
          @click="runAfterScans('suspend-cart')"
        >
          {{ isSuspending ? 'جاري التعليق...' : 'تعليق السلة' }}
        </AppButton>

        <AppButton
          :disabled="!hasItems || hasMinPriceViolation || isCheckingOut || isWaitingForScans"
          class="min-w-[165px]"
          @click="runAfterScans('open-checkout')"
        >
          {{ isWaitingForScans ? 'جارٍ إضافة الأصناف...' : 'تحصيل وإغلاق (F9)' }}
        </AppButton>
      </div>
    </div>

    <!-- 3. قائمة المقترحات الطافية الذكية عبر Teleport -->
    <Teleport to="body">
      <div
        v-if="
          activeDropdownIndex !== null && cartItems[activeDropdownIndex] && searchResults.length > 0
        "
        :style="dropdownStyle"
        class="fixed bg-surface-section border border-surface-border rounded-xl shadow-2xl z-[9999] max-h-72 overflow-y-auto divide-y divide-surface-border/60 text-right font-sans transition-all"
        dir="rtl"
      >
        <div
          v-for="(product, pIndex) in searchResults"
          :key="product.id"
          :ref="(el) => setDropdownItemRef(el, pIndex)"
          @mousedown.prevent="
            handleSelectDropdownProduct(product, activeDropdownIndex, activeMultiplier, false)
          "
          @mouseenter="onDropdownItemHover(pIndex)"
          class="p-3 cursor-pointer flex items-center justify-between gap-3 transition-colors"
          :class="
            highlightedProductIndex === pIndex
              ? 'bg-primary/10 border-r-4 border-primary'
              : 'hover:bg-surface-ground'
          "
        >
          <div class="flex flex-col gap-1 pr-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-sm font-bold text-text-primary truncate">{{ product.name }}</span>
              <span
                v-if="product.matched_barcode"
                class="text-[10px] bg-primary/15 text-primary px-1.5 py-0.5 rounded font-mono font-bold border border-primary/25"
              >
                باركود: {{ product.matched_barcode }}
              </span>
              <span
                v-if="activeMultiplier > 1"
                class="text-[10px] bg-warning/15 text-warning px-1.5 py-0.5 rounded font-mono font-black border border-warning/30"
              >
                × {{ activeMultiplier }}
              </span>
            </div>

            <div class="flex items-center gap-3 text-[11px] text-text-muted font-mono">
              <span>كود: PRD-{{ product.id }}</span>
              <span v-if="product.sku">{{ product.sku }}</span>
              <span
                v-if="product.units?.[0]?.unit_name || product.units?.[0]?.unit?.name"
                class="font-sans text-text-secondary"
              >
                الوحدة: {{ product.units[0].unit_name || product.units[0].unit?.name }}
              </span>
              <span
                v-if="
                  product.effective_inventory_policy === 'no_stock_deduction' ||
                  product.type === 'service'
                "
                class="font-sans font-bold text-text-secondary"
              >
                {{ product.type === 'service' ? 'خدمة' : 'عند الطلب (بدون مخزون)' }}
              </span>
              <span
                v-else-if="product.effective_inventory_policy === 'auto_deduct_bom_on_sale'"
                class="font-sans font-bold text-primary"
              >
                قابل للتحضير (BOM):
                {{ formatSmartNumber(product.producible_quantity ?? product.available_quantity ?? 0) }}
              </span>
              <span v-else class="font-sans font-bold text-info">
                الرصيد: {{ formatSmartNumber(product.available_quantity ?? 0) }}
              </span>
            </div>
          </div>

          <div class="flex items-center gap-3 pl-1 shrink-0">
            <span class="text-sm font-mono font-black text-success whitespace-nowrap">
              {{
                formatSmartNumber(
                  product.matched_unit?.resolved_price ?? product.resolved_price ?? 0,
                )
              }}
            </span>
            <span
              class="text-[11px] font-bold px-2.5 py-1 rounded-lg transition-all whitespace-nowrap shadow-sm"
              :class="
                highlightedProductIndex === pIndex
                  ? 'bg-primary text-white'
                  : 'text-primary bg-primary/10 border border-primary/20'
              "
            >
              اختيار ↵
            </span>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { BoltIcon, PlusIcon, QrCodeIcon, TrashIcon } from '@heroicons/vue/24/outline'
import AppButton from '@/components/ui/AppButton.vue'
import CashierLoyaltyPanel from '@/modules/loyalty/cashier/CashierLoyaltyPanel.vue'
import LineOffer from '@/modules/loyalty/cashier/LineOffer.vue'
import { priceBefore } from '@/modules/loyalty/format'
import { useScanQueue } from '@/modules/sales/views/pos/composables/useScanQueue'

const props = defineProps({
  cartItems: { type: Array, required: true },
  validItemsCount: { type: Number, default: 0 },
  effectiveSettings: { type: Object, required: true },
  catalogProducts: { type: Array, default: () => [] },
  loadingCatalog: { type: Boolean, default: false },
  searchResults: { type: Array, default: () => [] },
  searchingProducts: { type: Boolean, default: false },
  discountType: { type: String, default: 'fixed' },
  discountValue: { type: Number, default: 0 },
  headerDiscountAmount: { type: Number, default: 0 },
  grandTotal: { type: Number, default: 0 },
  hasMinPriceViolation: { type: Boolean, default: false },
  isSuspending: { type: Boolean, default: false },
  isCheckingOut: { type: Boolean, default: false },
  isLinePriceBelowMin: { type: Function, required: true },
  getLineMinAllowedPrice: { type: Function, required: true },
  getLineAvailableStock: { type: Function, required: true },
  getProductQtyInCart: { type: Function, required: true },
  parseMultiplierQuery: { type: Function, required: true },
  searchProducts: { type: Function, required: true },
  showSearchResults: { type: Function, required: true },
  scanOrAddByQuery: { type: Function, required: true },
  findScannedProduct: { type: Function, required: true },
  addScannedProduct: { type: Function, required: true },
  selectProductInRow: { type: Function, required: true },
  addProductToCart: { type: Function, required: true },
  appendEmptyRow: { type: Function, required: true },
  clearLineProduct: { type: Function, required: true },
  loyalty: { type: Object, default: null },
})

const emit = defineEmits([
  'update-qty',
  'increment-qty',
  'decrement-qty',
  'update-unit',
  'update-price',
  'remove-item',
  'reset-cart',
  'suspend-cart',
  'open-checkout',
  'choose-customer',
  'update:discountType',
  'update:discountValue',
])

// =========================================================
// 1. تنسيق الأرقام الذكي (بفواصل آلاف وبدون كلمة جنيه)
// =========================================================
const getRetailLineStockClass = (row) => {
  const available = props.getLineAvailableStock(row)
  if (available === null || available >= row.quantity) {
    return row.inventory_policy === 'auto_deduct_bom_on_sale' ? 'text-primary' : 'text-info'
  }

  const stockMode = props.effectiveSettings?.stock_enforcement_mode || 'strict'
  if (
    stockMode === 'allow_all_negative' ||
    (row.inventory_policy === 'auto_deduct_bom_on_sale' && stockMode === 'allow_bom_negative')
  ) {
    return 'text-amber-600 dark:text-amber-400'
  }

  return 'text-danger'
}
const formatSmartNumber = (value) => {
  if (value === null || value === undefined || value === '') return '0'
  const num = Number(value)
  if (isNaN(num)) return '0'
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 4,
  }).format(num)
}

const formatLiveDecimalString = (rawInput) => {
  const cleaned = String(rawInput ?? '').replace(/[^0-9.]/g, '')
  if (!cleaned) return ''

  const firstDotIndex = cleaned.indexOf('.')
  let integerPart = firstDotIndex === -1 ? cleaned : cleaned.slice(0, firstDotIndex)
  const decimalPart =
    firstDotIndex === -1 ? null : cleaned.slice(firstDotIndex + 1).replace(/\./g, '')

  if (integerPart === '' && decimalPart !== null) {
    integerPart = '0'
  } else if (integerPart.length > 1) {
    integerPart = integerPart.replace(/^0+/, '') || '0'
  }

  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

  if (decimalPart !== null) {
    return `${formattedInteger}.${decimalPart}`
  }
  return formattedInteger
}

const sanitizeNumericInput = (rawValue) => {
  return String(rawValue ?? '').replace(/[^0-9.]/g, '')
}

const onHeaderDiscountInput = (event) => {
  const cleaned = sanitizeNumericInput(event.target.value)
  emit('update:discountValue', cleaned === '' ? 0 : Number(cleaned))
}

// =========================================================
// 2. مراجع الخلايا والصفوف والتنقل الذكي بلوحة المفاتيح
// =========================================================
const rowRefs = ref({})
const cellRefs = ref({})
const dropdownItemRefs = ref([])

const activeQtyIndex = ref(null)
const activePriceIndex = ref(null)
const editingPriceText = ref('')

const isQuickPanelOpen = ref(false)
const quickFilter = ref('')

const quickItemsList = computed(() => {
  const q = quickFilter.value.trim().toLowerCase()
  if (!q) return props.catalogProducts.slice(0, 60)
  return props.catalogProducts
    .filter(
      (p) => (p.name || '').toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q),
    )
    .slice(0, 60)
})

const setRowRef = (el, rowIndex) => {
  if (el) {
    rowRefs.value[rowIndex] = el
  }
}

const setCellRef = (el, rowIndex, colKey) => {
  if (!cellRefs.value[rowIndex]) {
    cellRefs.value[rowIndex] = {}
  }
  if (el) {
    cellRefs.value[rowIndex][colKey] = el
  }
}

const setDropdownItemRef = (el, index) => {
  if (el) {
    dropdownItemRefs.value[index] = el
  }
}

const scrollRowIntoView = (rowIndex) => {
  nextTick(() => {
    const tr = rowRefs.value[rowIndex]
    if (tr && typeof tr.scrollIntoView === 'function') {
      tr.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
    }
  })
}

const focusModernCell = (rowIndex, colKey, shouldScroll = true) => {
  nextTick(() => {
    const target = cellRefs.value[rowIndex]?.[colKey]
    if (target) {
      target.focus()
      nextTick(() => {
        if (typeof target.select === 'function') {
          target.select()
        }
      })
      if (shouldScroll && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
      }
    }
  })
}

const focusFirstEmptyNameCell = () => {
  const emptyIdx = props.cartItems.findIndex((r) => !r.product_id)
  const targetIdx = emptyIdx !== -1 ? emptyIdx : Math.max(0, props.cartItems.length - 1)
  focusModernCell(targetIdx, 'name', true)
}

const handleFieldFocus = (event) => {
  const el = event.target
  if (el) {
    if (typeof el.select === 'function') {
      el.select()
    }
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
    }
  }
}

// =========================================================
// 3. إدارة حقول الكمية والسعر (تنسيق عملة فواصل آلاف أثناء الكتابة وعند الترك)
// =========================================================
const getQtyDisplayValue = (row, index) => {
  if (activeQtyIndex.value === index) {
    return row.quantity === 0 || row.quantity === null ? '' : row.quantity
  }
  return formatSmartNumber(row.quantity)
}

const onQtyFocus = (index, event) => {
  activeQtyIndex.value = index
  nextTick(() => {
    handleFieldFocus(event)
  })
}

const onQtyBlur = (index, event) => {
  activeQtyIndex.value = null
  const val = sanitizeNumericInput(event.target.value)
  const parsed = val === '' ? 0 : Number(val)
  emit('update-qty', index, parsed)
}

const onQtyInput = (index, event) => {
  const val = sanitizeNumericInput(event.target.value)
  if (val === '' || val.endsWith('.')) return
  const parsed = Number(val)
  if (parsed > 0) {
    emit('update-qty', index, parsed)
  }
}

const getPriceDisplayValue = (row, index) => {
  if (activePriceIndex.value === index) {
    return editingPriceText.value
  }
  return formatSmartNumber(row.unit_price)
}

const onPriceFocus = (index, event) => {
  activePriceIndex.value = index
  const currentVal = props.cartItems[index]?.unit_price
  editingPriceText.value =
    currentVal === 0 || currentVal === null || currentVal === undefined
      ? ''
      : formatLiveDecimalString(String(currentVal))

  nextTick(() => {
    handleFieldFocus(event)
  })
}

const onPriceBlur = (index, event) => {
  const val = sanitizeNumericInput(event.target.value)
  activePriceIndex.value = null
  editingPriceText.value = ''
  emit('update-price', index, val === '' ? 0 : Number(val))
}

const onPriceInput = (index, event) => {
  const el = event.target
  const rawValue = el.value
  const cursorPosition = el.selectionStart ?? rawValue.length

  const significantCharsBeforeCursor = rawValue
    .slice(0, cursorPosition)
    .replace(/[^0-9.]/g, '').length

  const formatted = formatLiveDecimalString(rawValue)
  editingPriceText.value = formatted

  const numericString = formatted.replace(/,/g, '')
  emit('update-price', index, numericString === '' ? 0 : Number(numericString))

  nextTick(() => {
    if (!el || document.activeElement !== el) return
    if (el.value !== formatted) {
      el.value = formatted
    }

    let newCursorPos = 0
    let counted = 0
    while (newCursorPos < formatted.length && counted < significantCharsBeforeCursor) {
      if (/[0-9.]/.test(formatted[newCursorPos])) {
        counted++
      }
      newCursorPos++
    }
    el.setSelectionRange(newCursorPos, newCursorPos)
  })
}

// =========================================================
// 4. التنقل الأفقي والعمودي والاختصارات
// =========================================================
const isCursorAtStart = (el) => {
  if (!el || el.selectionStart === undefined) return true
  return el.selectionStart === 0
}

const isCursorAtEnd = (el) => {
  if (!el || el.selectionEnd === undefined) return true
  return el.selectionEnd >= el.value.length
}

const isTextFullySelected = (el) => {
  if (!el || el.selectionStart === undefined) return false
  return el.selectionStart === 0 && el.selectionEnd === el.value.length
}

const getAvailableRowColumns = (row) => {
  if (!row || !row.product_id) return ['name']
  const cols = ['name']
  if (row.available_units && row.available_units.length > 1) {
    cols.push('unit')
  }
  cols.push('qty', 'price')
  return cols
}

const navigateModernHorizontal = (rowIndex, currentColKey, direction) => {
  const currentRow = props.cartItems[rowIndex]
  const rowCols = getAvailableRowColumns(currentRow)

  if (currentRow && !currentRow.product_id && currentColKey === 'name') {
    if (direction < 0 && rowIndex > 0) {
      const prevRow = props.cartItems[rowIndex - 1]
      focusModernCell(rowIndex - 1, prevRow?.product_id ? 'price' : 'name', true)
    }
    return
  }

  const currentIdx = rowCols.indexOf(currentColKey)
  const targetIdx = currentIdx + direction

  if (targetIdx >= 0 && targetIdx < rowCols.length) {
    focusModernCell(rowIndex, rowCols[targetIdx], true)
  } else if (targetIdx >= rowCols.length) {
    if (rowIndex === props.cartItems.length - 1) {
      handleAddNewLineWithFocus()
    } else {
      focusModernCell(rowIndex + 1, 'name', true)
    }
  } else if (targetIdx < 0 && rowIndex > 0) {
    const prevRow = props.cartItems[rowIndex - 1]
    focusModernCell(rowIndex - 1, prevRow?.product_id ? 'price' : 'name', true)
  }
}

const handleAddNewLineWithFocus = async () => {
  props.appendEmptyRow()
  await nextTick()
  const newIndex = props.cartItems.length - 1
  focusModernCell(newIndex, 'name', true)
}

const handleRemoveRowWithFocus = async (index) => {
  emit('remove-item', index)
  await nextTick()
  const targetIndex = Math.max(0, Math.min(index, props.cartItems.length - 1))
  focusModernCell(targetIndex, 'name', true)
}

const checkModernShortcuts = (event, index) => {
  if (event.ctrlKey && event.key === 'Enter') {
    event.preventDefault()
    handleAddNewLineWithFocus()
    return true
  }

  if (
    (event.altKey && event.key === 'Delete') ||
    (event.ctrlKey && (event.key === 'Delete' || event.key === 'Backspace'))
  ) {
    event.preventDefault()
    handleRemoveRowWithFocus(index)
    return true
  }

  return false
}

// =========================================================
// 5. قائمة المقترحات الطافية والبحث السطري والباركود
// =========================================================
const activeDropdownIndex = ref(null)
const activeTargetInput = ref(null)
const highlightedProductIndex = ref(0)
const activeMultiplier = ref(1)
const isDropdownManuallyNavigated = ref(false)
const dropdownQuery = ref('') // النص الذي تخصه القائمة المفتوحة
let remoteSearchTimer = null

const dropdownStyle = ref({
  top: 'auto',
  bottom: 'auto',
  right: '0px',
  width: '540px',
})

const updateDropdownPosition = (targetElement) => {
  if (!targetElement) return
  activeTargetInput.value = targetElement
  const rect = targetElement.getBoundingClientRect()
  const dropdownEstimatedHeight = 280
  const spaceBelow = window.innerHeight - rect.bottom
  const spaceAbove = rect.top

  const shouldOpenUpwards = spaceBelow < dropdownEstimatedHeight && spaceAbove > spaceBelow

  const preferredWidth = Math.max(rect.width, 540)
  const maxWidth = Math.min(preferredWidth, window.innerWidth - 20)
  const rightOffset = Math.max(10, window.innerWidth - rect.right)

  if (shouldOpenUpwards) {
    dropdownStyle.value = {
      top: 'auto',
      bottom: `${window.innerHeight - rect.top + 4}px`,
      right: `${rightOffset}px`,
      width: `${maxWidth}px`,
    }
  } else {
    dropdownStyle.value = {
      top: `${rect.bottom + 4}px`,
      bottom: 'auto',
      right: `${rightOffset}px`,
      width: `${maxWidth}px`,
    }
  }
}

const scrollHighlightedDropdownItemIntoView = () => {
  nextTick(() => {
    const el = dropdownItemRefs.value[highlightedProductIndex.value]
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' })
    }
  })
}

const onDropdownItemHover = (pIndex) => {
  highlightedProductIndex.value = pIndex
  isDropdownManuallyNavigated.value = true
}

const openDropdown = (rowIndex, query) => {
  activeDropdownIndex.value = rowIndex
  dropdownQuery.value = query
  highlightedProductIndex.value = 0
  dropdownItemRefs.value = []
  if (activeTargetInput.value) {
    updateDropdownPosition(activeTargetInput.value)
  }
}

const closeDropdownState = () => {
  activeDropdownIndex.value = null
  activeTargetInput.value = null
  dropdownItemRefs.value = []
  activeMultiplier.value = 1
  isDropdownManuallyNavigated.value = false
}

const handleSelectDropdownProduct = async (product, index, multiplier = 1, isBarcode = false) => {
  const result = props.selectProductInRow(index, product, multiplier)
  closeDropdownState()

  if (!result) return

  if (result.merged) {
    scrollRowIntoView(result.targetIndex)
    focusModernCell(result.focusIndex, 'name', false)
    return
  }

  if (isBarcode) {
    const nextEmptyIndex = props.cartItems.findIndex((r, idx) => idx > index && !r.product_id)
    if (nextEmptyIndex !== -1) {
      focusModernCell(nextEmptyIndex, 'name', true)
    } else {
      await handleAddNewLineWithFocus()
    }
  } else {
    focusModernCell(index, 'qty', true)
  }
}

const executeRowSearch = async (rawQuery, rowIndex, immediate = false) => {
  clearTimeout(remoteSearchTimer)
  isDropdownManuallyNavigated.value = false

  const { multiplier, cleanQuery } = props.parseMultiplierQuery(rawQuery)
  activeMultiplier.value = multiplier

  if (!cleanQuery) {
    activeDropdownIndex.value = null
    return
  }

  // أثناء البحث قد يتغير نص السطر أو ترتيبه، والنتيجة لا تخص إلا النص الذي طُلبت له
  const searchedRow = props.cartItems[rowIndex]
  const findRowIndex = () =>
    searchedRow?.product_name === rawQuery ? props.cartItems.indexOf(searchedRow) : -1

  if (immediate) {
    const scanRes = await props.scanOrAddByQuery(rawQuery)
    const currentIndex = findRowIndex()
    if (currentIndex === -1) return

    if (scanRes?.added && scanRes.product) {
      await handleSelectDropdownProduct(
        scanRes.product,
        currentIndex,
        scanRes.multiplier || multiplier,
        Boolean(scanRes.isBarcode),
      )
      return
    }

    if (scanRes?.results?.length > 0) {
      openDropdown(currentIndex, rawQuery)
    }
    return
  }

  remoteSearchTimer = setTimeout(async () => {
    const res = await props.searchProducts(rawQuery, 15)
    const currentIndex = findRowIndex()
    if (currentIndex === -1) return

    if (res?.results?.length > 0) {
      openDropdown(currentIndex, rawQuery)
    } else {
      activeDropdownIndex.value = null
    }
  }, 180)
}

const onNameInputFocus = (index, event) => {
  handleFieldFocus(event)
  activeTargetInput.value = event.target
  const currentText = props.cartItems[index]?.product_name || ''
  if (currentText.trim() && !props.cartItems[index]?.product_id) {
    executeRowSearch(currentText, index, false)
  }
}

const onItemNameInput = (row, index, event) => {
  isDropdownManuallyNavigated.value = false
  if (row.product_id) {
    props.clearLineProduct(index)
  }
  activeTargetInput.value = event.target
  executeRowSearch(row.product_name, index, false)
}

const closeSearchDropdownDelayed = () => {
  setTimeout(() => {
    closeDropdownState()
  }, 200)
}

const onQuickItemClick = (product) => {
  const result = props.addProductToCart(product)
  if (!result) return

  if (result.merged) {
    scrollRowIntoView(result.targetIndex)
    focusModernCell(result.focusIndex, 'name', false)
  } else {
    focusFirstEmptyNameCell()
  }
}

// =========================================================
// 5-ب. طابور المسح: الحقل يفرغ مع كل رمز، والإضافة تلحق به بالترتيب
// =========================================================
const toast = useToast()

const SCAN_REASONS = {
  unknown: { text: 'غير معروف', action: 'تعديل' },
  choice: { text: 'يطابق أكثر من صنف', action: 'اختيار الصنف' },
  failed: { text: 'تعذر الاتصال', action: 'إعادة المحاولة' },
}

// الرمز بلا مسافات وفيه رقم. الأسماء تبقى في حقلها حتى يختار الكاشير
const isProductCode = (text) => /^[!-~]*\d[!-~]*$/.test(text)

// السطر الأخير فارغ دائماً، وفيه يستمر المسح
const getScanRow = () => props.cartItems[props.cartItems.length - 1]
const getScanInput = () => cellRefs.value[props.cartItems.length - 1]?.name
const isScanning = () => Boolean(getScanInput()) && document.activeElement === getScanInput()

// الكاشير أنهى ما عنده، فلا يقطع عليه مسحاً ما نفتحه له
const isCashierIdle = () =>
  isScanning() &&
  !getScanRow().product_name &&
  waitingScans.value.length === 0 &&
  !isWaitingForScans.value

// سطر أُضيف فوق خلية نشطة يزيحها سطراً
const shiftActiveCells = (fromIndex) => {
  for (const cell of [activeDropdownIndex, activeQtyIndex, activePriceIndex]) {
    if (cell.value !== null && cell.value >= fromIndex) cell.value++
  }
  nextTick(handleScrollOrResize)
}

const addScannedLine = (scan, { product, isBarcode }) => {
  const shouldEditQty = !isBarcode && isCashierIdle()
  const shouldScroll = isScanning()
  const result = props.addScannedProduct(product, scan.multiplier, scan.beforeUid)
  if (!result) return

  if (!result.merged) shiftActiveCells(result.targetIndex)
  if (shouldEditQty && !result.merged) focusModernCell(result.targetIndex, 'qty', true)
  else if (shouldScroll) {
    scrollRowIntoView(result.merged ? result.targetIndex : props.cartItems.length - 1)
  }
}

const offerScanChoices = (scan, results) => {
  if (!isCashierIdle()) return false
  getScanRow().product_name = scan.text
  activeTargetInput.value = getScanInput()
  activeMultiplier.value = scan.multiplier
  isDropdownManuallyNavigated.value = false
  props.showSearchResults(results)
  openDropdown(props.cartItems.length - 1, scan.text)
  return true
}

const {
  waiting: waitingScans,
  unresolved: unresolvedScans,
  push: pushScan,
  dismiss: dismissScan,
  retryFailed: retryFailedScans,
  clear: clearScans,
  whenEmpty: whenScansAdded,
} = useScanQueue({
  lookup: (code) => props.findScannedProduct(code),
  addProduct: addScannedLine,
  offerChoices: offerScanChoices,
})

const queueScan = (row, index) => {
  const text = row.product_name.trim()
  const { multiplier, cleanQuery } = props.parseMultiplierQuery(text)
  let beforeUid = row.uid
  row.product_name = ''
  closeDropdownState()

  // سطر في وسط الفاتورة: نحفظ مكانه للصنف، وينتقل المسح إلى السطر الأخير
  const nextRow = props.cartItems[index + 1]
  if (nextRow) {
    beforeUid = nextRow.uid
    emit('remove-item', index)
    focusModernCell(props.cartItems.length - 1, 'name', false)
  }
  pushScan({ text, code: cleanQuery, multiplier, beforeUid })
}

const focusScanInput = () => focusModernCell(props.cartItems.length - 1, 'name', true)

const dismissUnresolvedScan = (scan) => {
  dismissScan(scan)
  focusScanInput()
}

const handleUnresolvedScan = (scan) => {
  if (scan.reason === 'failed') retryFailedScans()
  else {
    // التركيز على حقل فيه نص يبحث عنه ويعرض ما يطابقه
    dismissScan(scan)
    getScanRow().product_name = scan.text
  }
  focusScanInput()
}

// التحصيل والتعليق بعد آخر رمز مُسح، حتى لا يخرج صنف من الفاتورة
const isWaitingForScans = ref(false)
const hasItems = computed(() => props.validItemsCount > 0 || waitingScans.value.length > 0)
let warnedScans = ''

const runAfterScans = async (action) => {
  if (isWaitingForScans.value) return
  isWaitingForScans.value = true
  await whenScansAdded()
  await nextTick()
  isWaitingForScans.value = false
  if (props.validItemsCount === 0 || props.isCheckingOut || props.isSuspending) return
  if (action === 'open-checkout' && props.hasMinPriceViolation) return

  const scans = unresolvedScans.value.map((scan) => `${scan.id}x${scan.count}`).join()
  if (scans && scans !== warnedScans) {
    warnedScans = scans
    toast.warning('في الفاتورة رمز لم يُضف. عالجه، أو اضغط مرة أخرى للمتابعة بدونه.')
    return
  }
  emit(action)
}

// شريط الرموز يضيّق الجدول، فنبقي حقل المسح ظاهراً فوقه
watch(
  () => unresolvedScans.value.length,
  (count) => {
    if (count > 0 && isScanning()) scrollRowIntoView(props.cartItems.length - 1)
  },
)

// سلة أخرى (تفريغ أو بيع تم أو طلب معلّق): رموز السلة السابقة لا تدخلها
watch(() => props.cartItems, clearScans, { flush: 'sync' })

// =========================================================
// 6. معالجات لوحة المفاتيح للخلايا (Name, Unit, Qty, Price)
// =========================================================
const handleModernNameKeydown = async (event, row, index) => {
  if (checkModernShortcuts(event, index)) return

  const isDropdownOpen = activeDropdownIndex.value === index && props.searchResults.length > 0

  if (isDropdownOpen) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      isDropdownManuallyNavigated.value = true
      highlightedProductIndex.value =
        (highlightedProductIndex.value + 1) % props.searchResults.length
      scrollHighlightedDropdownItemIntoView()
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      isDropdownManuallyNavigated.value = true
      highlightedProductIndex.value =
        (highlightedProductIndex.value - 1 + props.searchResults.length) %
        props.searchResults.length
      scrollHighlightedDropdownItemIntoView()
      return
    }

    // القائمة قد تخص نصاً سابقاً، فلا نختار منها لرمز مُسح للتو
    const isDropdownCurrent =
      isDropdownManuallyNavigated.value || dropdownQuery.value === row.product_name
    if ((event.key === 'Enter' || event.key === 'Tab') && isDropdownCurrent) {
      event.preventDefault()
      clearTimeout(remoteSearchTimer)
      const selected = props.searchResults[highlightedProductIndex.value]
      if (selected) {
        const isBarcode = Boolean(selected.matched_barcode && !isDropdownManuallyNavigated.value)
        await handleSelectDropdownProduct(selected, index, activeMultiplier.value, isBarcode)
      }
      return
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      closeDropdownState()
      return
    }
  }

  if (event.key === 'Enter') {
    event.preventDefault()
    clearTimeout(remoteSearchTimer)
    if (!row.product_id && row.product_name && row.product_name.trim().length > 0) {
      if (isProductCode(props.parseMultiplierQuery(row.product_name).cleanQuery)) {
        queueScan(row, index)
        return
      }
      activeTargetInput.value = event.target
      await executeRowSearch(row.product_name, index, true)
      return
    }
    closeDropdownState()
    if (row.product_id) {
      focusModernCell(index, 'qty', true)
    }
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    closeDropdownState()
    if (index < props.cartItems.length - 1) {
      focusModernCell(index + 1, 'name', true)
    } else {
      handleAddNewLineWithFocus()
    }
    return
  }

  if (event.key === 'ArrowUp') {
    if (index > 0) {
      event.preventDefault()
      closeDropdownState()
      if (!row.product_name || row.product_name.trim() === '') {
        const prevRow = props.cartItems[index - 1]
        focusModernCell(index - 1, prevRow?.product_id ? 'qty' : 'name', true)
      } else {
        focusModernCell(index - 1, 'name', true)
      }
    }
    return
  }

  if (event.key === 'ArrowLeft') {
    const el = event.target
    if (isTextFullySelected(el) || isCursorAtEnd(el) || !row.product_name) {
      event.preventDefault()
      closeDropdownState()
      navigateModernHorizontal(index, 'name', 1)
    }
    return
  }

  if (event.key === 'ArrowRight') {
    const el = event.target
    if (isTextFullySelected(el) || isCursorAtStart(el)) {
      if (index > 0) {
        event.preventDefault()
        closeDropdownState()
        navigateModernHorizontal(index, 'name', -1)
      }
    }
  }
}

const handleModernUnitKeydown = (event, row, index) => {
  if (checkModernShortcuts(event, index)) return

  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    navigateModernHorizontal(index, 'unit', 1)
    return
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault()
    navigateModernHorizontal(index, 'unit', -1)
    return
  }

  if (event.key === 'Enter') {
    event.preventDefault()
    focusModernCell(index, 'qty', true)
  }
}

const handleModernQtyKeydown = (event, row, index) => {
  if (checkModernShortcuts(event, index)) return

  if (event.key === 'Enter') {
    event.preventDefault()
    focusModernCell(index, 'price', true)
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (index < props.cartItems.length - 1) {
      const nextRow = props.cartItems[index + 1]
      focusModernCell(index + 1, nextRow?.product_id ? 'qty' : 'name', true)
    } else {
      handleAddNewLineWithFocus()
    }
    return
  }

  if (event.key === 'ArrowUp') {
    if (index > 0) {
      event.preventDefault()
      const prevRow = props.cartItems[index - 1]
      focusModernCell(index - 1, prevRow?.product_id ? 'qty' : 'name', true)
    }
    return
  }

  const el = event.target
  if (event.key === 'ArrowLeft') {
    if (isTextFullySelected(el) || isCursorAtEnd(el)) {
      event.preventDefault()
      navigateModernHorizontal(index, 'qty', 1)
    }
    return
  }

  if (event.key === 'ArrowRight') {
    if (isTextFullySelected(el) || isCursorAtStart(el)) {
      event.preventDefault()
      navigateModernHorizontal(index, 'qty', -1)
    }
  }
}

const handleModernPriceKeydown = (event, row, index) => {
  if (checkModernShortcuts(event, index)) return

  if (event.key === 'Enter') {
    event.preventDefault()
    if (index < props.cartItems.length - 1) {
      focusModernCell(index + 1, 'name', true)
    } else {
      handleAddNewLineWithFocus()
    }
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (index < props.cartItems.length - 1) {
      const nextRow = props.cartItems[index + 1]
      focusModernCell(index + 1, nextRow?.product_id ? 'price' : 'name', true)
    } else {
      handleAddNewLineWithFocus()
    }
    return
  }

  if (event.key === 'ArrowUp') {
    if (index > 0) {
      event.preventDefault()
      const prevRow = props.cartItems[index - 1]
      focusModernCell(index - 1, prevRow?.product_id ? 'price' : 'name', true)
    }
    return
  }

  const el = event.target
  if (event.key === 'ArrowLeft') {
    if (isTextFullySelected(el) || isCursorAtEnd(el)) {
      if (index < props.cartItems.length - 1) {
        event.preventDefault()
        focusModernCell(index + 1, 'name', true)
      } else {
        event.preventDefault()
        handleAddNewLineWithFocus()
      }
    }
    return
  }

  if (event.key === 'ArrowRight') {
    if (isTextFullySelected(el) || isCursorAtStart(el)) {
      event.preventDefault()
      navigateModernHorizontal(index, 'price', -1)
    }
  }
}

// =========================================================
// 7. اختصارات عامة وأحداث التمرير والتركيز
// =========================================================
const handleScrollOrResize = () => {
  if (activeDropdownIndex.value !== null && activeTargetInput.value) {
    updateDropdownPosition(activeTargetInput.value)
  }
}

const handleGlobalKeydown = (event) => {
  if (event.key === 'F2') {
    event.preventDefault()
    focusFirstEmptyNameCell()
  } else if (event.key === 'F9') {
    event.preventDefault()
    if (hasItems.value && !props.hasMinPriceViolation && !props.isCheckingOut) {
      runAfterScans('open-checkout')
    }
  }
}

onMounted(() => {
  window.addEventListener('scroll', handleScrollOrResize, true)
  window.addEventListener('resize', handleScrollOrResize)
  window.addEventListener('pos:focus-barcode', focusFirstEmptyNameCell)
  window.addEventListener('keydown', handleGlobalKeydown)

  focusFirstEmptyNameCell()
})

onBeforeUnmount(() => {
  clearTimeout(remoteSearchTimer)
  window.removeEventListener('scroll', handleScrollOrResize, true)
  window.removeEventListener('resize', handleScrollOrResize)
  window.removeEventListener('pos:focus-barcode', focusFirstEmptyNameCell)
  window.removeEventListener('keydown', handleGlobalKeydown)
})
</script>
