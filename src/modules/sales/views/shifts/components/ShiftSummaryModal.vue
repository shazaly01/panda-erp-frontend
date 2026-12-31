<!-- src/modules/sales/views/shifts/components/ShiftSummaryModal.vue -->
<template>
  <Teleport to="body">
    <div
      v-if="modelValue && shift"
      class="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 transition-all duration-200"
      dir="rtl"
      @click.self="closeModal"
    >
      <div
        class="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh] animate-scale-in"
        @click="isFullPrintMenuOpen = false"
      >
        <!-- 1. شريط التحكم العلوي (خارج كادر التقرير المخصص للقطة الشاشة) -->
        <div
          class="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 shrink-0"
        >
          <div class="flex items-center gap-2 min-w-0">
            <span
              class="w-2.5 h-2.5 rounded-full shrink-0"
              :class="isClosed ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'"
            ></span>
            <h2 class="text-xs sm:text-sm font-black tracking-wide text-slate-100 truncate">
              {{ isClosed ? 'تقارير إقفال الوردية (Z-Report)' : 'التقارير الحية للوردية (X-Report)' }}
            </h2>
          </div>

          <!-- أزرار الطباعة المتجاورة (قياسية A5 + حرارية 80mm + شامل) -->
          <div class="flex items-center gap-1.5 flex-wrap">
            <!-- طباعة A5 للتبويب الحالي -->
            <button
              type="button"
              :disabled="isActiveTabPrintDisabled"
              class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
              title="طباعة التقرير المعروض حالياً (مقاس قياسي A5)"
              @click="handlePrint(activeTab, 'standard')"
            >
              <PrinterIcon class="w-3.5 h-3.5 text-orange-400" />
              <span>طباعة A5</span>
            </button>

            <!-- طباعة حرارية 80mm للتبويب الحالي -->
            <button
              type="button"
              :disabled="isActiveTabPrintDisabled"
              class="px-2.5 py-1 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer border border-orange-500 disabled:opacity-50 disabled:cursor-not-allowed"
              title="طباعة التقرير المعروض حالياً على طابعة الكاشير الحرارية 80mm"
              @click="handlePrint(activeTab, 'thermal')"
            >
              <ReceiptPercentIcon class="w-3.5 h-3.5" />
              <span>حرارية 80mm</span>
            </button>

            <!-- قائمة الطباعة الشاملة (ملخص الإقفال + التصنيفات + الأصناف) -->
            <div v-if="canViewBreakdown" class="relative" @click.stop>
              <button
                type="button"
                :disabled="loadingBreakdown"
                class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer border border-slate-700 disabled:opacity-50"
                title="طباعة التقرير الشامل (الإقفال + التصنيفات + الأصناف في مستند واحد)"
                @click="isFullPrintMenuOpen = !isFullPrintMenuOpen"
              >
                <DocumentTextIcon class="w-3.5 h-3.5 text-emerald-400" />
                <span class="hidden sm:inline">شامل</span>
                <span class="text-[9px] opacity-80">▼</span>
              </button>

              <div
                v-if="isFullPrintMenuOpen"
                class="absolute left-0 mt-1.5 w-52 rounded-xl bg-white text-slate-800 shadow-xl border border-slate-200 py-1.5 z-50 text-right"
              >
                <button
                  type="button"
                  class="w-full px-3 py-2 text-xs font-bold hover:bg-orange-50 hover:text-orange-700 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  @click="handleFullPrint('standard')"
                >
                  <span class="inline-flex items-center gap-1.5">
                    <PrinterIcon class="w-4 h-4 text-slate-500" />
                    <span>تقرير شامل — طباعة A5</span>
                  </span>
                </button>
                <button
                  type="button"
                  class="w-full px-3 py-2 text-xs font-bold hover:bg-orange-50 hover:text-orange-700 flex items-center justify-between gap-2 transition-colors cursor-pointer border-t border-slate-100"
                  @click="handleFullPrint('thermal')"
                >
                  <span class="inline-flex items-center gap-1.5">
                    <ReceiptPercentIcon class="w-4 h-4 text-orange-600" />
                    <span>تقرير شامل — حرارية 80mm</span>
                  </span>
                </button>
              </div>
            </div>

            <button
              type="button"
              class="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="إغلاق (Esc)"
              @click="closeModal"
            >
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>
        </div>

        <!-- 2. شريط التبويبات المتجاورة للتبديل الفوري بين تقارير الوردية -->
        <div
          class="bg-slate-50 border-b border-slate-200 px-3 sm:px-4 py-2 flex items-center justify-between gap-2 flex-wrap shrink-0"
        >
          <div class="inline-flex items-center bg-slate-200/80 p-1 rounded-xl gap-1 flex-wrap">
            <button
              v-for="tab in reportTabs"
              :key="tab.id"
              type="button"
              class="px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer"
              :class="
                activeTab === tab.id
                  ? 'bg-white text-orange-600 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              "
              @click="selectTab(tab.id)"
            >
              <component :is="tab.icon" class="w-3.5 h-3.5 shrink-0" />
              <span>{{ tab.label }}</span>
              <span
                v-if="tab.badge !== null"
                class="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black"
                :class="
                  activeTab === tab.id
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-slate-300/70 text-slate-700'
                "
              >
                {{ tab.badge }}
              </span>
            </button>
          </div>

          <span class="hidden md:inline text-[10px] text-slate-500 font-semibold">
            💡 لقطة الشاشة والطباعة تعكس التبويب المفتوح حالياً
          </span>
        </div>

        <!-- 3. مساحة المعاينة -->
        <div class="p-3 sm:p-5 overflow-y-auto bg-slate-100 flex justify-center flex-1">
          <div
            id="shift-zreport-target"
            class="bg-white rounded-lg border border-slate-300 p-4 sm:p-5 shadow-sm w-full max-w-[16.5cm] text-slate-800 space-y-3.5 font-sans h-fit"
          >
            <!-- أ. الترويسة الرسمية -->
            <div
              class="flex items-center justify-between border-b-2 border-orange-500 pb-2.5 gap-3"
            >
              <div class="flex items-center gap-2.5">
                <img
                  v-if="showLogo"
                  :src="reportLogoUrl"
                  alt="Logo"
                  class="h-11 w-auto object-contain"
                  @error="showLogo = false"
                />
                <div>
                  <h1 class="text-sm font-black text-slate-900">
                    {{ companyName || 'تقرير وردية نقطة البيع' }}
                  </h1>
                  <span
                    class="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-orange-50 text-orange-600 border border-orange-200 mt-0.5"
                  >
                    {{ activeReportSubtitle }}
                  </span>
                </div>
              </div>

              <div class="text-left text-[10px] space-y-1 font-mono">
                <div class="font-black text-xs text-slate-900">
                  {{ shift.shift_number || `#${shift.id}` }}
                </div>
                <div>
                  <span
                    class="inline-block px-2 py-0.5 rounded-full font-sans font-bold text-[10px]"
                    :class="
                      isClosed ? 'bg-slate-200 text-slate-700' : 'bg-emerald-100 text-emerald-700'
                    "
                  >
                    {{ isClosed ? 'وردية مغلقة' : 'وردية مفتوحة' }}
                  </span>
                </div>
              </div>
            </div>

            <!-- ب. بيانات نقطة البيع والكاشير والأوقات -->
            <div
              class="bg-gradient-to-r from-orange-50/40 via-white to-slate-50/80 rounded-lg border border-slate-200 border-r-4 border-r-orange-500 p-2.5 text-[11px]"
            >
              <div class="grid grid-cols-2 gap-x-4 gap-y-1.5">
                <div>
                  <span class="text-slate-400 font-bold">نقطة البيع: </span>
                  <strong class="text-slate-900">{{ shift.terminal?.name || 'غير محددة' }}</strong>
                </div>
                <div>
                  <span class="text-slate-400 font-bold">المستودع: </span>
                  <strong class="text-slate-900">{{ shift.warehouse?.name || '---' }}</strong>
                </div>
                <div>
                  <span class="text-slate-400 font-bold">الكاشير: </span>
                  <strong class="text-slate-900">{{ cashierDisplayName }}</strong>
                </div>
                <div v-if="isClosed">
                  <span class="text-slate-400 font-bold">أُغلقت بواسطة: </span>
                  <strong class="text-slate-900">{{ closedByDisplayName }}</strong>
                </div>
                <div>
                  <span class="text-slate-400 font-bold">وقت الفتح: </span>
                  <strong class="font-mono text-slate-700">{{
                    formatShiftDateTime(shift.opened_at)
                  }}</strong>
                </div>
                <div v-if="isClosed">
                  <span class="text-slate-400 font-bold">وقت الإغلاق: </span>
                  <strong class="font-mono text-slate-700">{{
                    formatShiftDateTime(shift.closed_at)
                  }}</strong>
                </div>
              </div>
            </div>

            <!-- ========================================================= -->
            <!-- التبويب 1: ملخص إقفال الوردية المالي ومطابقة الدرج (Z-Report) -->
            <!-- ========================================================= -->
            <template v-if="activeTab === 'summary'">
              <div
                v-if="loadingLive"
                class="py-6 text-center text-xs text-slate-500 font-bold flex items-center justify-center gap-2"
              >
                <ArrowPathIcon class="w-4 h-4 animate-spin text-orange-500" />
                <span>جاري تحديث المجاميع الحية للوردية...</span>
              </div>

              <template v-else>
                <!-- جدول الملخص المالي للوردية -->
                <div class="border border-slate-300 rounded-lg overflow-hidden">
                  <table class="w-full text-right border-collapse text-xs">
                    <thead>
                      <tr class="bg-slate-100 text-slate-800 font-black border-b border-slate-300">
                        <th class="p-2 text-right">البند المالي</th>
                        <th class="p-2 text-left w-36">المبلغ</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200">
                      <tr>
                        <td class="p-2 font-bold text-slate-700">العهدة الافتتاحية بالدرج</td>
                        <td class="p-2 text-left font-mono font-bold text-slate-900">
                          {{ formatCurrency(summaryValues.openingCash) }}
                        </td>
                      </tr>
                      <tr>
                        <td class="p-2 font-bold text-emerald-700">إجمالي المبيعات المؤكدة</td>
                        <td class="p-2 text-left font-mono font-black text-emerald-700">
                          {{ formatCurrency(summaryValues.totalSales) }}
                        </td>
                      </tr>
                      <tr>
                        <td class="p-2 font-bold text-rose-700">إجمالي المرتجعات المؤكدة</td>
                        <td class="p-2 text-left font-mono font-bold text-rose-700">
                          {{ formatCurrency(summaryValues.totalReturns) }}
                        </td>
                      </tr>
                      <tr class="bg-slate-50/70">
                        <td class="p-2 font-bold text-slate-800">صافي المقبوضات النقدية</td>
                        <td class="p-2 text-left font-mono font-black text-slate-900">
                          {{ formatCurrency(summaryValues.netCash) }}
                        </td>
                      </tr>
                      <tr class="bg-slate-50/70">
                        <td class="p-2 font-bold text-blue-700">
                          <span>صافي الشبكة والتحويل البنكي</span>
                          <span
                            v-if="hasDetailedCardBreakdown"
                            class="block text-[10px] font-normal text-slate-500 font-mono mt-0.5"
                          >
                            شبكة: {{ formatCurrency(activeTotals.card_only_sales) }} · تحويل بنكي:
                            {{ formatCurrency(activeTotals.bank_transfer_sales) }}
                          </span>
                        </td>
                        <td class="p-2 text-left font-mono font-black text-blue-700">
                          {{ formatCurrency(summaryValues.netCard) }}
                        </td>
                      </tr>
                      <tr v-if="Number(activeTotals?.points_sales) > 0">
                        <td class="p-2 font-bold text-violet-700">
                          مدفوع بنقاط الولاء
                          <span class="block text-[10px] font-normal text-slate-500 mt-0.5">
                            ليس في الدرج ولا في البنك
                          </span>
                        </td>
                        <td class="p-2 text-left font-mono font-black text-violet-700">
                          {{ formatCurrency(activeTotals.points_sales) }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <!-- صندوق مطابقة درج الكاشير والفارق -->
                <div class="rounded-lg border border-slate-300 bg-slate-50 p-3 space-y-2 text-xs">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-slate-600"
                      >النقد المتوقع بالدرج (العهدة + صافي النقدي):</span
                    >
                    <span class="font-mono font-black text-slate-900 text-sm">
                      {{ formatCurrency(summaryValues.expectedCash) }}
                    </span>
                  </div>

                  <template v-if="isClosed">
                    <div class="flex items-center justify-between border-t border-slate-200 pt-2">
                      <span class="font-bold text-slate-600"
                        >النقد الفعلي المعدود عند الإقفال:</span
                      >
                      <span class="font-mono font-black text-slate-900 text-sm">
                        {{ formatCurrency(summaryValues.actualCash) }}
                      </span>
                    </div>

                    <div
                      class="flex items-center justify-between rounded-md px-3 py-2 border font-black mt-1"
                      :class="differenceBadgeClasses"
                    >
                      <span>{{ differenceLabel }}</span>
                      <span class="font-mono text-sm" dir="ltr">
                        {{ formatSignedCurrency(summaryValues.difference) }}
                      </span>
                    </div>
                  </template>

                  <div
                    v-else-if="activeTotals && Number(activeTotals.draft_invoices_count) > 0"
                    class="text-[11px] font-bold text-amber-700 border-t border-slate-200 pt-2"
                  >
                    طلبات/طاولات معلّقة حالياً: {{ activeTotals.draft_invoices_count }}
                  </div>
                </div>
              </template>
            </template>

            <!-- ========================================================= -->
            <!-- التبويب 2 و 3: تقارير التصنيفات والتفصيلي بالأصناف         -->
            <!-- ========================================================= -->
            <template v-else>
              <!-- حالة التحميل -->
              <div
                v-if="loadingBreakdown"
                class="py-8 text-center text-xs text-slate-500 font-bold flex items-center justify-center gap-2"
              >
                <ArrowPathIcon class="w-4 h-4 animate-spin text-orange-500" />
                <span>جاري تجهيز تحليل مبيعات التصنيفات والأصناف...</span>
              </div>

              <!-- حالة الخطأ مع زر إعادة المحاولة -->
              <div
                v-else-if="breakdownError"
                class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-center space-y-2"
              >
                <p class="text-xs font-bold text-rose-700">{{ breakdownError }}</p>
                <button
                  type="button"
                  class="px-3 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                  @click="fetchSalesBreakdown(true)"
                >
                  إعادة المحاولة
                </button>
              </div>

              <!-- حالة عدم وجود مبيعات -->
              <div
                v-else-if="breakdownCategories.length === 0"
                class="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-8 px-4 text-center text-xs font-bold text-slate-500"
              >
                لا توجد مبيعات مؤكدة مسجلة في هذه الوردية حتى الآن.
              </div>

              <!-- عرض البيانات -->
              <template v-else>
                <!-- شريط إحصائيات سريعة مشترك -->
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div class="rounded-lg border border-slate-200 bg-slate-50/80 p-2">
                    <div class="text-[10px] font-bold text-slate-500">الفواتير المؤكدة</div>
                    <div class="text-sm font-mono font-black text-slate-900 mt-0.5">
                      {{ breakdownSummary.invoices_count || 0 }}
                    </div>
                  </div>
                  <div class="rounded-lg border border-slate-200 bg-slate-50/80 p-2">
                    <div class="text-[10px] font-bold text-slate-500">عدد التصنيفات</div>
                    <div class="text-sm font-mono font-black text-orange-600 mt-0.5">
                      {{ breakdownSummary.categories_count || 0 }}
                    </div>
                  </div>
                  <div class="rounded-lg border border-slate-200 bg-slate-50/80 p-2">
                    <div class="text-[10px] font-bold text-slate-500">الأصناف المباعة</div>
                    <div class="text-sm font-mono font-black text-slate-900 mt-0.5">
                      {{ breakdownSummary.items_count || 0 }}
                    </div>
                  </div>
                  <div class="rounded-lg border border-slate-200 bg-slate-50/80 p-2">
                    <div class="text-[10px] font-bold text-slate-500">إجمالي الكميات</div>
                    <div class="text-sm font-mono font-black text-emerald-700 mt-0.5">
                      {{ formatShiftQty(breakdownSummary.total_quantity || 0) }}
                    </div>
                  </div>
                </div>

                <!-- التبويب 2: ملخص التصنيفات فقط (بدون أصناف) -->
                <div
                  v-if="activeTab === 'categories'"
                  class="border border-slate-300 rounded-lg overflow-hidden"
                >
                  <table class="w-full text-right border-collapse text-xs">
                    <thead>
                      <tr class="bg-slate-100 text-slate-800 font-black border-b border-slate-300">
                        <th class="p-2 text-center w-8">#</th>
                        <th class="p-2 text-right">التصنيف</th>
                        <th class="p-2 text-center w-16">الأصناف</th>
                        <th class="p-2 text-center w-20">الكمية</th>
                        <th class="p-2 text-center w-20">النسبة</th>
                        <th class="p-2 text-left w-32">الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200">
                      <tr
                        v-for="(cat, idx) in breakdownCategories"
                        :key="cat.category_id ?? `uncat-${idx}`"
                        class="hover:bg-orange-50/30 transition-colors"
                      >
                        <td class="p-2 text-center font-mono text-[11px] text-slate-500">
                          {{ idx + 1 }}
                        </td>
                        <td class="p-2 font-extrabold text-slate-900">
                          {{ cat.category_name }}
                        </td>
                        <td class="p-2 text-center font-mono font-bold text-slate-700">
                          {{ cat.items_count }}
                        </td>
                        <td class="p-2 text-center font-mono font-bold text-slate-900">
                          {{ formatShiftQty(cat.total_quantity) }}
                        </td>
                        <td class="p-2 text-center">
                          <span
                            class="inline-block px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 font-mono text-[10px] font-bold"
                          >
                            {{ cat.percentage }}%
                          </span>
                        </td>
                        <td class="p-2 text-left font-mono font-black text-slate-900">
                          {{ formatCurrency(cat.total_amount) }}
                        </td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr class="bg-slate-900 text-white font-black">
                        <td colspan="2" class="p-2">الإجمالي العام للتصنيفات</td>
                        <td class="p-2 text-center font-mono">
                          {{ breakdownSummary.items_count || 0 }}
                        </td>
                        <td class="p-2 text-center font-mono">
                          {{ formatShiftQty(breakdownSummary.total_quantity || 0) }}
                        </td>
                        <td class="p-2 text-center font-mono">100%</td>
                        <td class="p-2 text-left font-mono">
                          {{ formatCurrency(breakdownSummary.items_total || 0) }}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <!-- التبويب 3: تفصيلي حسب التصنيف وأسفله أصنافه شكل مجموعات -->
                <div v-else-if="activeTab === 'detailed'" class="space-y-3">
                  <div
                    v-for="(cat, catIdx) in breakdownCategories"
                    :key="cat.category_id ?? `cat-group-${catIdx}`"
                    class="border border-slate-300 rounded-lg overflow-hidden"
                  >
                    <!-- رأس مجموعة التصنيف -->
                    <div
                      class="bg-orange-50 border-b border-orange-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div class="flex items-center gap-2 flex-wrap">
                        <span
                          class="w-5 h-5 rounded-md bg-orange-500 text-white text-[10px] font-mono font-black flex items-center justify-center shrink-0"
                        >
                          {{ catIdx + 1 }}
                        </span>
                        <span class="text-xs font-black text-orange-950">
                          {{ cat.category_name }}
                        </span>
                        <span
                          class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white text-orange-700 border border-orange-200"
                        >
                          {{ cat.items_count }} صنف · الكمية: {{ formatShiftQty(cat.total_quantity) }}
                          · {{ cat.percentage }}%
                        </span>
                      </div>

                      <div class="font-mono font-black text-xs text-orange-900">
                        {{ formatCurrency(cat.total_amount) }}
                      </div>
                    </div>

                    <!-- جدول الأصناف أسفل التصنيف -->
                    <table class="w-full text-right border-collapse text-[11px]">
                      <thead>
                        <tr class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                          <th class="p-1.5 text-center w-8">#</th>
                          <th class="p-1.5 text-right">الصنف</th>
                          <th class="p-1.5 text-center w-16">الوحدة</th>
                          <th class="p-1.5 text-center w-16">الكمية</th>
                          <th class="p-1.5 text-left w-28">الإجمالي</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-slate-100">
                        <tr
                          v-for="(item, itemIdx) in cat.items"
                          :key="`${item.product_id}-${item.unit_id ?? 'none'}-${itemIdx}`"
                          class="hover:bg-slate-50/70"
                        >
                          <td class="p-1.5 text-center font-mono text-[10px] text-slate-400">
                            {{ itemIdx + 1 }}
                          </td>
                          <td class="p-1.5 font-bold text-slate-800">
                            {{ item.product_name }}
                          </td>
                          <td class="p-1.5 text-center text-slate-500 text-[10px]">
                            {{ item.unit_name || '-' }}
                          </td>
                          <td class="p-1.5 text-center font-mono font-black text-slate-900">
                            {{ formatShiftQty(item.quantity) }}
                          </td>
                          <td class="p-1.5 text-left font-mono font-bold text-slate-900">
                            {{ formatCurrency(item.total_amount) }}
                          </td>
                        </tr>
                      </tbody>
                      <tfoot>
                        <tr
                          class="bg-slate-100/90 border-t border-slate-300 font-black text-slate-800"
                        >
                          <td colspan="3" class="p-1.5 pr-2.5 text-[11px]">
                            إجمالي تصنيف: {{ cat.category_name }}
                          </td>
                          <td class="p-1.5 text-center font-mono">
                            {{ formatShiftQty(cat.total_quantity) }}
                          </td>
                          <td class="p-1.5 text-left font-mono text-orange-700">
                            {{ formatCurrency(cat.total_amount) }}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                <!-- صندوق التسوية والمطابقة النهائية مع Z-Report -->
                <div class="rounded-lg border border-slate-300 bg-slate-50 p-3 space-y-1.5 text-xs">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-slate-600">إجمالي مبيعات الأصناف:</span>
                    <span class="font-mono font-black text-slate-900">
                      {{ formatCurrency(breakdownSummary.items_total || 0) }}
                    </span>
                  </div>

                  <div
                    v-if="Number(breakdownSummary.invoice_discounts_total) > 0"
                    class="flex items-center justify-between text-rose-700"
                  >
                    <span class="font-bold">خصومات إضافية على الفواتير:</span>
                    <span class="font-mono font-bold">
                      -{{ formatCurrency(breakdownSummary.invoice_discounts_total) }}
                    </span>
                  </div>

                  <div
                    v-if="Number(breakdownSummary.service_charge_total) > 0"
                    class="flex items-center justify-between text-slate-700"
                  >
                    <span class="font-bold">رسوم الخدمة:</span>
                    <span class="font-mono font-bold">
                      +{{ formatCurrency(breakdownSummary.service_charge_total) }}
                    </span>
                  </div>

                  <div
                    v-if="Number(breakdownSummary.delivery_fee_total) > 0"
                    class="flex items-center justify-between text-slate-700"
                  >
                    <span class="font-bold">رسوم التوصيل:</span>
                    <span class="font-mono font-bold">
                      +{{ formatCurrency(breakdownSummary.delivery_fee_total) }}
                    </span>
                  </div>

                  <div
                    class="flex items-center justify-between border-t border-slate-200 pt-1.5 text-emerald-700 font-black"
                  >
                    <span>إجمالي المبيعات المؤكدة (مطابق لـ Z-Report):</span>
                    <span class="font-mono text-sm">
                      {{ formatCurrency(breakdownSummary.gross_sales || 0) }}
                    </span>
                  </div>

                  <template v-if="Number(breakdownSummary.total_returns) > 0">
                    <div class="flex items-center justify-between text-rose-700 font-bold">
                      <span>
                        إجمالي المرتجعات المؤكدة ({{ breakdownSummary.returns_count || 0 }}):
                      </span>
                      <span class="font-mono">
                        -{{ formatCurrency(breakdownSummary.total_returns) }}
                      </span>
                    </div>
                    <div
                      class="flex items-center justify-between border-t border-slate-300 pt-1.5 text-slate-900 font-black"
                    >
                      <span>صافي مبيعات الوردية:</span>
                      <span class="font-mono text-sm">
                        {{ formatCurrency(breakdownSummary.net_sales || 0) }}
                      </span>
                    </div>
                  </template>
                </div>
              </template>
            </template>

            <!-- ج. الملاحظات إن وجدت -->
            <div
              v-if="shift.notes"
              class="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px]"
            >
              <span class="font-bold text-slate-500 block mb-0.5">ملاحظات الوردية:</span>
              <p class="text-slate-700 leading-relaxed whitespace-pre-line">{{ shift.notes }}</p>
            </div>

            <!-- د. التوقيعات -->
            <div class="grid grid-cols-2 gap-4 text-center text-slate-500 pt-3 pb-1 text-[10px]">
              <div>
                <p class="font-bold text-slate-700">توقيع الكاشير</p>
                <div class="border-b border-dashed border-slate-300 mx-auto w-28 pt-4"></div>
              </div>
              <div>
                <p class="font-bold text-slate-700">توقيع المشرف / المراجع</p>
                <div class="border-b border-dashed border-slate-300 mx-auto w-28 pt-4"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import {
  ArrowPathIcon,
  BanknotesIcon,
  DocumentTextIcon,
  InboxStackIcon,
  PrinterIcon,
  ReceiptPercentIcon,
  Squares2X2Icon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import posShiftService from '@/modules/sales/services/posShift.service'
import { formatCurrency } from '@/utils/formatters'
import {
  buildStandardShiftReportHtml,
  buildThermalShiftReportHtml,
  formatShiftDateTime,
  formatShiftQty,
  formatSignedCurrency,
  openShiftPrintWindow,
  resolveCashierName,
  resolveClosedByName,
} from '../utils/shiftReportPrintBuilder'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  shift: { type: Object, default: null },
  reconcileData: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue'])

const authStore = useAuthStore()

const showLogo = ref(true)
const reportLogoUrl = '/ReportLogo.png'
const companyName = import.meta.env.VITE_COMPANY_NAME || ''

const activeTab = ref('summary')
const isFullPrintMenuOpen = ref(false)

const liveTotals = ref(null)
const loadingLive = ref(false)

const breakdownData = ref(null)
const loadingBreakdown = ref(false)
const breakdownError = ref('')

const isClosed = computed(() => props.shift?.status === 'closed')
const canViewBreakdown = computed(() => authStore.can('sales.shifts.view'))

const cashierDisplayName = computed(() => resolveCashierName(props.shift))
const closedByDisplayName = computed(() => resolveClosedByName(props.shift))

const activeTotals = computed(() => props.reconcileData || liveTotals.value || null)
const breakdownSummary = computed(() => breakdownData.value?.summary || {})
const breakdownCategories = computed(() => breakdownData.value?.categories || [])

const reportTabs = computed(() => {
  const tabs = [
    {
      id: 'summary',
      label: 'ملخص الإقفال',
      icon: BanknotesIcon,
      badge: null,
    },
  ]

  if (canViewBreakdown.value) {
    tabs.push(
      {
        id: 'categories',
        label: 'حسب التصنيف',
        icon: Squares2X2Icon,
        badge: breakdownData.value ? breakdownCategories.value.length : null,
      },
      {
        id: 'detailed',
        label: 'التصنيف والأصناف',
        icon: InboxStackIcon,
        badge: breakdownData.value ? breakdownSummary.value.items_count || 0 : null,
      },
    )
  }

  return tabs
})

const activeReportSubtitle = computed(() => {
  if (activeTab.value === 'categories') {
    return 'تقرير مبيعات الوردية حسب التصنيف (مختصر)'
  }
  if (activeTab.value === 'detailed') {
    return 'تقرير مبيعات الوردية التفصيلي بالتصنيف والأصناف'
  }
  return isClosed.value
    ? 'تقرير إقفال ومطابقة وردية (Z-Report)'
    : 'ملخص حي لوردية مفتوحة (X-Report)'
})

const hasDetailedCardBreakdown = computed(
  () =>
    activeTotals.value &&
    activeTotals.value.card_only_sales !== undefined &&
    activeTotals.value.bank_transfer_sales !== undefined,
)

const summaryValues = computed(() => {
  const s = props.shift || {}
  const t = activeTotals.value

  const openingCash = Number(s.opening_cash || 0)

  if (isClosed.value) {
    const netCash = Number(s.total_cash || 0)
    const expectedCash =
      s.closing_cash !== null && s.closing_cash !== undefined
        ? Number(s.closing_cash)
        : openingCash + netCash

    return {
      openingCash,
      totalSales: Number(s.total_sales || 0),
      totalReturns: Number(s.total_returns || 0),
      netCash,
      netCard: Number(s.total_card || 0),
      expectedCash,
      actualCash: Number(s.actual_cash || 0),
      difference: Number(s.difference || 0),
    }
  }

  return {
    openingCash,
    totalSales: Number(t?.total_sales ?? s.total_sales ?? 0),
    totalReturns: Number(t?.total_returns ?? s.total_returns ?? 0),
    netCash: Number(t?.net_cash ?? s.total_cash ?? 0),
    netCard: Number(t?.net_card ?? s.total_card ?? 0),
    expectedCash: Number(t?.expected_cash ?? openingCash),
    actualCash: 0,
    difference: 0,
  }
})

const differenceLabel = computed(() => {
  const diff = summaryValues.value.difference
  if (diff === 0) return 'نتيجة المطابقة: مطابق تماماً ✓'
  if (diff > 0) return 'نتيجة المطابقة: زيادة في الدرج'
  return 'نتيجة المطابقة: عجز في الدرج'
})

const differenceBadgeClasses = computed(() => {
  const diff = summaryValues.value.difference
  if (diff === 0) return 'bg-emerald-50 border-emerald-300 text-emerald-700'
  if (diff > 0) return 'bg-blue-50 border-blue-300 text-blue-700'
  return 'bg-rose-50 border-rose-300 text-rose-700'
})

const isActiveTabPrintDisabled = computed(() => {
  if (activeTab.value === 'summary') {
    return loadingLive.value
  }
  return loadingBreakdown.value || Boolean(breakdownError.value)
})

const fetchLiveReconcileIfNeeded = async () => {
  liveTotals.value = null
  if (!props.modelValue || !props.shift?.id) return
  if (props.reconcileData) return
  if (isClosed.value) return
  if (!authStore.can('sales.shifts.reconcile')) return

  loadingLive.value = true
  try {
    const res = await posShiftService.reconcile(props.shift.id)
    liveTotals.value = res.data?.data || null
  } catch (err) {
    console.error('تعذر تحميل القراءة الحية للوردية:', err)
  } finally {
    loadingLive.value = false
  }
}

const fetchSalesBreakdown = async (force = false) => {
  if (!props.modelValue || !props.shift?.id || !canViewBreakdown.value) return
  if (breakdownData.value && !force) return

  loadingBreakdown.value = true
  breakdownError.value = ''
  try {
    const res = await posShiftService.salesBreakdown(props.shift.id)
    breakdownData.value = res.data?.data || { summary: {}, categories: [] }
  } catch (err) {
    breakdownError.value =
      err.response?.data?.message || 'تعذر تحميل تفصيل مبيعات التصنيفات والأصناف لهذه الوردية.'
  } finally {
    loadingBreakdown.value = false
  }
}

const selectTab = (tabId) => {
  activeTab.value = tabId
  isFullPrintMenuOpen.value = false
  if (tabId !== 'summary' && !breakdownData.value && !loadingBreakdown.value) {
    fetchSalesBreakdown()
  }
}

watch([() => props.modelValue, () => props.shift?.id], ([isOpen]) => {
  isFullPrintMenuOpen.value = false
  if (!isOpen) return

  activeTab.value = 'summary'
  breakdownData.value = null
  breakdownError.value = ''

  fetchLiveReconcileIfNeeded()
  if (canViewBreakdown.value) {
    fetchSalesBreakdown(true)
  }
})

const handlePrint = async (reportType, format = 'standard') => {
  if (!props.shift) return

  if (reportType !== 'summary' && !breakdownData.value && canViewBreakdown.value) {
    await fetchSalesBreakdown()
  }

  const payload = {
    shift: props.shift,
    companyName,
    isClosed: isClosed.value,
    summaryValues: summaryValues.value,
    activeTotals: activeTotals.value,
    differenceLabel: differenceLabel.value,
    breakdown: breakdownData.value,
    reportType,
  }

  const html =
    format === 'thermal'
      ? buildThermalShiftReportHtml(payload)
      : buildStandardShiftReportHtml(payload)

  openShiftPrintWindow(html, format)
}

const handleFullPrint = async (format) => {
  isFullPrintMenuOpen.value = false
  await handlePrint('full', format)
}

const closeModal = () => {
  isFullPrintMenuOpen.value = false
  emit('update:modelValue', false)
}

const handleKeydown = (e) => {
  if (e.key === 'Escape' && props.modelValue) {
    if (isFullPrintMenuOpen.value) {
      isFullPrintMenuOpen.value = false
      return
    }
    closeModal()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.animate-scale-in {
  animation: scaleIn 0.15s ease-out forwards;
}
</style>
