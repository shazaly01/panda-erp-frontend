<template>
  <AppCard class="overflow-hidden border border-surface-border rounded-2xl">
    <!-- الشريط العلوي للكشف التفصيلي -->
    <div
      class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 px-4 py-3 bg-surface-ground/60 border-b border-surface-border"
    >
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <span class="font-bold text-text-primary">الكشف التفصيلي للرواتب</span>
        <span
          class="px-2 py-0.5 rounded-full bg-surface-section border border-surface-border text-text-muted font-mono"
        >
          {{ calculatedEmployeesCount }} / {{ employees.length }} موظف
        </span>
        <span
          v-if="ruleColumns.length > 0"
          class="px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-medium"
        >
          {{ ruleColumns.length }} بند نشط
        </span>
        <span
          v-if="isSummaryLoading"
          class="inline-flex items-center gap-1.5 text-primary font-medium"
        >
          <span
            class="w-3 h-3 rounded-full border-2 border-primary border-t-transparent animate-spin"
          ></span>
          جاري تحديث الأرقام...
        </span>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <AppButton
          size="sm"
          variant="secondary"
          :disabled="calculatedEmployeesCount === 0 || isLoading"
          @click="exportCsv"
          class="flex items-center gap-1.5 text-xs"
        >
          <svg class="w-4 h-4 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          تصدير الكشف (CSV / Excel)
        </AppButton>
      </div>
    </div>

    <!-- حالة التحميل -->
    <div v-if="isLoading" class="p-12 text-center flex flex-col items-center justify-center">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2"></div>
      <p class="text-xs text-text-muted">جاري تحميل بيانات الكشف التفصيلي...</p>
    </div>

    <!-- حالة عدم وجود موظفين -->
    <div v-else-if="employees.length === 0" class="p-12 text-center text-sm text-text-muted">
      لا يوجد موظفون مطابقون لمعايير البحث أو التصفية الحالية.
    </div>

    <!-- جدول الكشف التفصيلي الديناميكي مع تثبيت عمود الموظف -->
    <div v-else class="overflow-x-auto">
      <table class="w-full border-collapse text-right text-xs">
        <thead>
          <!-- الصف الأول: مجموعات البنود الملونة -->
          <tr class="border-b border-surface-border text-[11px] font-bold">
            <!-- عمود التحديد + الموظف المثبّت يميناً -->
            <th
              colspan="2"
              class="sticky right-0 z-20 bg-surface-ground px-3 py-2 text-right text-text-primary border-l border-surface-border shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.18)]"
            >
              الموظف
            </th>

            <!-- مجموعة الاستحقاقات -->
            <th
              v-if="earningsSpan > 0"
              :colspan="earningsSpan"
              class="px-3 py-2 text-center bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-l border-surface-border"
            >
              الاستحقاقات والبدلات
            </th>

            <!-- مجموعة استقطاعات قبل الصافي -->
            <th
              v-if="preNetCols.length > 0"
              :colspan="preNetCols.length"
              class="px-3 py-2 text-center bg-amber-500/10 text-amber-700 dark:text-amber-300 border-l border-surface-border"
            >
              استقطاعات قبل الصافي
            </th>

            <!-- عمود الـ Net الأول (يظهر تلقائياً عند وجود خصومات ما بعد الصافي) -->
            <th
              v-if="showIntermediateNet"
              colspan="1"
              class="px-3 py-2 text-center bg-sky-500/10 text-sky-700 dark:text-sky-300 border-l border-surface-border"
            >
              الـ Net الأول
            </th>

            <!-- مجموعة خصومات ما بعد الصافي -->
            <th
              v-if="postNetCols.length > 0"
              :colspan="postNetCols.length"
              class="px-3 py-2 text-center bg-rose-500/10 text-rose-700 dark:text-rose-300 border-l border-surface-border"
            >
              خصومات ما بعد الصافي
            </th>

            <!-- مجموعة الصافي والصرف -->
            <th
              :colspan="summaryColsSpan"
              class="px-3 py-2 text-center bg-primary/10 text-primary border-l border-surface-border"
            >
              الصافي والصرف
            </th>

            <!-- مجموعة مساهمات الشركة (تظهر تلقائياً فقط إن وجدت) -->
            <th
              v-if="companyCols.length > 0"
              :colspan="companyCols.length"
              class="px-3 py-2 text-center bg-violet-500/10 text-violet-700 dark:text-violet-300 border-l border-surface-border"
            >
              مساهمات الشركة (لا تُخصم)
            </th>

            <!-- الإجراءات -->
            <th class="px-3 py-2 text-center bg-surface-ground text-text-muted">إجراء</th>
          </tr>

          <!-- الصف الثاني: أسماء الأعمدة الفردية -->
          <tr class="border-b border-surface-border bg-surface-ground/80 text-[11px] text-text-muted">
            <!-- التحديد -->
            <th class="sticky right-0 z-20 bg-surface-ground px-2 py-2.5 text-center w-10 min-w-[40px]">
              <input
                type="checkbox"
                :checked="isAllSelected"
                :disabled="selectableCount === 0 || isLocked"
                @change="$emit('toggle-select-all', $event)"
                class="w-4 h-4 text-primary bg-surface-section border-surface-border rounded cursor-pointer disabled:opacity-40"
                title="تحديد الكل"
              />
            </th>

            <!-- الموظف -->
            <th
              class="sticky right-[40px] z-20 bg-surface-ground px-3 py-2.5 text-right min-w-[205px] border-l border-surface-border shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.18)]"
            >
              <span class="font-bold text-text-primary">الاسم / الرقم الوظيفي</span>
            </th>

            <!-- أعمدة الاستحقاقات -->
            <th
              v-for="(col, idx) in allowanceCols"
              :key="`h-alw-${col.code}`"
              class="px-3 py-2 text-left whitespace-nowrap min-w-[115px] bg-emerald-500/[0.04]"
              :class="{ 'border-l border-surface-border': !showEarningsTotal && idx === allowanceCols.length - 1 }"
            >
              <div class="font-bold text-text-primary">{{ col.name }}</div>
              <div class="text-[10px] font-mono text-text-muted opacity-75">{{ col.code }}</div>
            </th>

            <!-- إجمالي الاستحقاقات (عند تعدد بنود الاستحقاق) -->
            <th
              v-if="showEarningsTotal"
              class="px-3 py-2 text-left whitespace-nowrap min-w-[120px] bg-emerald-500/10 border-l border-surface-border"
            >
              <div class="font-bold text-emerald-700 dark:text-emerald-300">إجمالي الاستحقاقات</div>
              <div class="text-[10px] font-mono text-emerald-600/80 dark:text-emerald-400/80">GROSS</div>
            </th>

            <!-- أعمدة استقطاعات قبل الصافي -->
            <th
              v-for="(col, idx) in preNetCols"
              :key="`h-pre-${col.code}`"
              class="px-3 py-2 text-left whitespace-nowrap min-w-[115px] bg-amber-500/[0.04]"
              :class="{ 'border-l border-surface-border': idx === preNetCols.length - 1 }"
            >
              <div class="font-bold text-text-primary">{{ col.name }}</div>
              <div class="text-[10px] font-mono text-text-muted opacity-75">{{ col.code }}</div>
            </th>

            <!-- الـ Net الأول -->
            <th
              v-if="showIntermediateNet"
              class="px-3 py-2 text-left whitespace-nowrap min-w-[120px] bg-sky-500/10 border-l border-surface-border"
            >
              <div class="font-bold text-sky-700 dark:text-sky-300">الـ Net الأول</div>
              <div class="text-[10px] font-mono text-sky-600/80 dark:text-sky-400/80">PRE-POST</div>
            </th>

            <!-- أعمدة خصومات ما بعد الصافي -->
            <th
              v-for="(col, idx) in postNetCols"
              :key="`h-post-${col.code}`"
              class="px-3 py-2 text-left whitespace-nowrap min-w-[115px] bg-rose-500/[0.04]"
              :class="{ 'border-l border-surface-border': idx === postNetCols.length - 1 }"
            >
              <div class="font-bold text-text-primary">{{ col.name }}</div>
              <div class="text-[10px] font-mono text-text-muted opacity-75">{{ col.code }}</div>
            </th>

            <!-- أعمدة الصافي والصرف -->
            <th class="px-3 py-2 text-left whitespace-nowrap min-w-[120px] bg-primary/[0.05]">
              <div class="font-bold text-text-primary">صافي الشهر</div>
              <div class="text-[10px] font-mono text-text-muted opacity-75">NET</div>
            </th>
            <th
              v-if="hasArrears"
              class="px-3 py-2 text-left whitespace-nowrap min-w-[115px] bg-blue-500/[0.05]"
            >
              <div class="font-bold text-blue-700 dark:text-blue-300">تراكمي سابق</div>
              <div class="text-[10px] font-mono text-blue-600/70 dark:text-blue-400/70">ARREARS</div>
            </th>
            <th class="px-3 py-2 text-left whitespace-nowrap min-w-[125px] bg-emerald-500/[0.05]">
              <div class="font-bold text-emerald-700 dark:text-emerald-300">المقرر صرفه</div>
              <div class="text-[10px] font-mono text-emerald-600/70 dark:text-emerald-400/70">PAID</div>
            </th>
            <th
              class="px-3 py-2 text-left whitespace-nowrap min-w-[125px] bg-amber-500/[0.05] border-l border-surface-border"
            >
              <div class="font-bold text-amber-700 dark:text-amber-300">
                {{ hasArrears ? 'التراكمي الجديد' : 'المتبقي (مديونية)' }}
              </div>
              <div class="text-[10px] font-mono text-amber-600/70 dark:text-amber-400/70">DUE</div>
            </th>

            <!-- أعمدة مساهمات الشركة -->
            <th
              v-for="(col, idx) in companyCols"
              :key="`h-co-${col.code}`"
              class="px-3 py-2 text-left whitespace-nowrap min-w-[115px] bg-violet-500/[0.04]"
              :class="{ 'border-l border-surface-border': idx === companyCols.length - 1 }"
            >
              <div class="font-bold text-violet-700 dark:text-violet-300">{{ col.name }}</div>
              <div class="text-[10px] font-mono text-text-muted opacity-75">{{ col.code }}</div>
            </th>

            <!-- الإجراءات -->
            <th class="px-3 py-2 text-center whitespace-nowrap min-w-[95px]">القسيمة</th>
          </tr>
        </thead>

        <tbody class="divide-y divide-surface-border">
          <tr
            v-for="emp in employees"
            :key="emp.id"
            class="group transition-colors hover:bg-surface-ground/60"
            :class="{ 'opacity-65': !disbursementMap[emp.id] && !emp.is_processed }"
          >
            <!-- التحديد -->
            <td
              class="sticky right-0 z-10 bg-surface-section group-hover:bg-surface-ground px-2 py-2.5 text-center transition-colors"
            >
              <span
                v-if="emp.is_processed"
                class="inline-flex p-1 bg-emerald-500/10 text-emerald-600 rounded-full"
                title="تم اعتماد راتب هذا الموظف في مسير آخر لهذه الدورة"
              >
                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2.5"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </span>
              <input
                v-else
                type="checkbox"
                :checked="selectedSet.has(Number(emp.id))"
                :disabled="isLocked"
                @change="onToggleEmployee(emp.id, $event.target.checked)"
                class="w-4 h-4 text-primary bg-surface-ground border-surface-border rounded cursor-pointer disabled:opacity-50"
              />
            </td>

            <!-- بيانات الموظف (مثبّتة يميناً) -->
            <td
              class="sticky right-[40px] z-10 bg-surface-section group-hover:bg-surface-ground px-3 py-2.5 border-l border-surface-border shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.18)] transition-colors"
            >
              <div class="flex items-center gap-2">
                <div
                  class="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[11px] shrink-0"
                >
                  {{ emp.full_name?.charAt(0) || 'م' }}
                </div>
                <div class="min-w-0">
                  <div
                    class="font-bold text-xs text-text-primary truncate max-w-[155px]"
                    :class="{ 'text-text-muted line-through': emp.is_processed }"
                    :title="emp.full_name"
                  >
                    {{ emp.full_name }}
                  </div>
                  <div class="flex items-center gap-1.5 mt-0.5">
                    <span class="text-[10px] font-mono text-text-muted">#{{ emp.employee_number }}</span>
                    <span
                      class="text-[10px] font-bold px-1.5 rounded border"
                      :class="
                        emp.payment_method === 'cash'
                          ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20'
                          : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20'
                      "
                    >
                      {{ emp.payment_method === 'cash' ? 'كاش' : 'بنك' }}
                    </span>
                  </div>
                </div>
              </div>
            </td>

            <!-- خلايا الاستحقاقات -->
            <td
              v-for="(col, idx) in allowanceCols"
              :key="`c-alw-${emp.id}-${col.code}`"
              class="px-3 py-2.5 text-left font-mono whitespace-nowrap"
              :class="{ 'border-l border-surface-border': !showEarningsTotal && idx === allowanceCols.length - 1 }"
            >
              <span
                v-if="getLineAmount(emp.id, col.code) > 0"
                class="text-text-primary font-medium"
              >
                {{ formatCurrency(getLineAmount(emp.id, col.code)) }}
              </span>
              <span v-else class="text-text-muted/40">—</span>
            </td>

            <!-- إجمالي الاستحقاقات -->
            <td
              v-if="showEarningsTotal"
              class="px-3 py-2.5 text-left font-mono font-bold whitespace-nowrap bg-emerald-500/[0.04] text-emerald-700 dark:text-emerald-300 border-l border-surface-border"
            >
              <span v-if="disbursementMap[emp.id]">
                {{ formatCurrency(disbursementMap[emp.id].total_allowances) }}
              </span>
              <span v-else class="text-text-muted/40">—</span>
            </td>

            <!-- خلايا استقطاعات قبل الصافي -->
            <td
              v-for="(col, idx) in preNetCols"
              :key="`c-pre-${emp.id}-${col.code}`"
              class="px-3 py-2.5 text-left font-mono whitespace-nowrap"
              :class="{ 'border-l border-surface-border': idx === preNetCols.length - 1 }"
            >
              <span
                v-if="getLineAmount(emp.id, col.code) > 0"
                class="text-amber-700 dark:text-amber-300 font-medium"
              >
                {{ formatCurrency(getLineAmount(emp.id, col.code)) }}
              </span>
              <span v-else class="text-text-muted/40">—</span>
            </td>

            <!-- الـ Net الأول -->
            <td
              v-if="showIntermediateNet"
              class="px-3 py-2.5 text-left font-mono font-bold whitespace-nowrap bg-sky-500/[0.05] text-sky-700 dark:text-sky-300 border-l border-surface-border"
            >
              <span v-if="disbursementMap[emp.id]">
                {{ formatCurrency(disbursementMap[emp.id].net_before_post_deductions) }}
              </span>
              <span v-else class="text-text-muted/40">—</span>
            </td>

            <!-- خلايا خصومات ما بعد الصافي -->
            <td
              v-for="(col, idx) in postNetCols"
              :key="`c-post-${emp.id}-${col.code}`"
              class="px-3 py-2.5 text-left font-mono whitespace-nowrap"
              :class="{ 'border-l border-surface-border': idx === postNetCols.length - 1 }"
            >
              <span
                v-if="getLineAmount(emp.id, col.code) > 0"
                class="text-rose-600 dark:text-rose-400 font-medium"
              >
                {{ formatCurrency(getLineAmount(emp.id, col.code)) }}
              </span>
              <span v-else class="text-text-muted/40">—</span>
            </td>

            <!-- صافي الشهر -->
            <td
              class="px-3 py-2.5 text-left font-mono font-bold whitespace-nowrap bg-primary/[0.03] text-text-primary"
            >
              <span v-if="disbursementMap[emp.id]">
                {{ formatCurrency(disbursementMap[emp.id].net_salary) }}
              </span>
              <span v-else class="text-text-muted/40">—</span>
            </td>

            <!-- تراكمي سابق -->
            <td v-if="hasArrears" class="px-3 py-2.5 text-left font-mono whitespace-nowrap">
              <template v-if="disbursementMap[emp.id]">
                <span
                  v-if="disbursementMap[emp.id].previous_unpaid_balance > 0"
                  class="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 font-bold"
                >
                  {{ formatCurrency(disbursementMap[emp.id].previous_unpaid_balance) }}
                </span>
                <span v-else class="text-text-muted/40">—</span>
              </template>
              <span v-else class="text-text-muted/40">—</span>
            </td>

            <!-- المقرر صرفه -->
            <td class="px-3 py-2.5 text-left font-mono whitespace-nowrap">
              <div v-if="disbursementMap[emp.id]" class="flex flex-col items-end">
                <span class="font-bold text-emerald-600 dark:text-emerald-400">
                  {{ formatCurrency(disbursementMap[emp.id].paid_amount) }}
                </span>
                <span
                  v-if="disbursementMap[emp.id].paid_for_arrears > 0"
                  class="text-[10px] text-blue-600 dark:text-blue-400"
                >
                  +{{ formatCurrency(disbursementMap[emp.id].paid_for_arrears) }} تراكمي
                </span>
              </div>
              <span v-else class="text-text-muted/40">—</span>
            </td>

            <!-- المتبقي / التراكمي الجديد -->
            <td
              class="px-3 py-2.5 text-left font-mono whitespace-nowrap border-l border-surface-border"
            >
              <template v-if="disbursementMap[emp.id]">
                <span
                  v-if="disbursementMap[emp.id].closing_unpaid_balance > 0"
                  class="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold border border-amber-200 dark:border-amber-500/20"
                >
                  {{ formatCurrency(disbursementMap[emp.id].closing_unpaid_balance) }}
                </span>
                <span v-else class="text-text-muted">0.00</span>
              </template>
              <span v-else class="text-text-muted/40">—</span>
            </td>

            <!-- مساهمات الشركة -->
            <td
              v-for="(col, idx) in companyCols"
              :key="`c-co-${emp.id}-${col.code}`"
              class="px-3 py-2.5 text-left font-mono whitespace-nowrap bg-violet-500/[0.02]"
              :class="{ 'border-l border-surface-border': idx === companyCols.length - 1 }"
            >
              <span
                v-if="getLineAmount(emp.id, col.code) > 0"
                class="text-violet-700 dark:text-violet-300 font-medium"
              >
                {{ formatCurrency(getLineAmount(emp.id, col.code)) }}
              </span>
              <span v-else class="text-text-muted/40">—</span>
            </td>

            <!-- إجراء المعاينة -->
            <td class="px-3 py-2.5 text-center whitespace-nowrap">
              <AppButton
                size="sm"
                variant="secondary"
                @click="$emit('preview', emp)"
                class="inline-flex items-center gap-1 text-[11px] text-primary hover:bg-primary/10 border-primary/20 px-2.5 py-1"
              >
                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
                القسيمة
              </AppButton>
            </td>
          </tr>
        </tbody>

        <!-- صف الإجمالي السفلي (يجمع كل الأعمدة الظاهرة للموظفين المحددين) -->
        <tfoot v-if="calculatedEmployeesCount > 0">
          <tr
            class="border-t-2 border-primary/30 bg-surface-ground font-bold text-xs text-text-primary"
          >
            <td
              colspan="2"
              class="sticky right-0 z-20 bg-surface-ground px-3 py-3 text-right border-l border-surface-border shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.18)]"
            >
              <div class="flex items-center justify-between">
                <span>الإجمالي العام</span>
                <span class="text-[11px] font-mono text-primary">
                  ({{ calculatedEmployeesCount }} موظف)
                </span>
              </div>
            </td>

            <!-- مجاميع الاستحقاقات -->
            <td
              v-for="(col, idx) in allowanceCols"
              :key="`t-alw-${col.code}`"
              class="px-3 py-3 text-left font-mono whitespace-nowrap"
              :class="{ 'border-l border-surface-border': !showEarningsTotal && idx === allowanceCols.length - 1 }"
            >
              {{ formatCurrency(columnTotals[col.code] || 0) }}
            </td>

            <td
              v-if="showEarningsTotal"
              class="px-3 py-3 text-left font-mono whitespace-nowrap bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-l border-surface-border"
            >
              {{ formatCurrency(visibleTotals.total_allowances) }}
            </td>

            <!-- مجاميع قبل الصافي -->
            <td
              v-for="(col, idx) in preNetCols"
              :key="`t-pre-${col.code}`"
              class="px-3 py-3 text-left font-mono whitespace-nowrap text-amber-700 dark:text-amber-300"
              :class="{ 'border-l border-surface-border': idx === preNetCols.length - 1 }"
            >
              {{ formatCurrency(columnTotals[col.code] || 0) }}
            </td>

            <!-- مجموع الـ Net الأول -->
            <td
              v-if="showIntermediateNet"
              class="px-3 py-3 text-left font-mono whitespace-nowrap bg-sky-500/10 text-sky-700 dark:text-sky-300 border-l border-surface-border"
            >
              {{ formatCurrency(visibleTotals.net_before_post_deductions) }}
            </td>

            <!-- مجاميع ما بعد الصافي -->
            <td
              v-for="(col, idx) in postNetCols"
              :key="`t-post-${col.code}`"
              class="px-3 py-3 text-left font-mono whitespace-nowrap text-rose-600 dark:text-rose-400"
              :class="{ 'border-l border-surface-border': idx === postNetCols.length - 1 }"
            >
              {{ formatCurrency(columnTotals[col.code] || 0) }}
            </td>

            <!-- مجاميع الصافي والصرف -->
            <td
              class="px-3 py-3 text-left font-mono whitespace-nowrap bg-primary/10 text-text-primary"
            >
              {{ formatCurrency(visibleTotals.net_salary) }}
            </td>

            <td
              v-if="hasArrears"
              class="px-3 py-3 text-left font-mono whitespace-nowrap text-blue-700 dark:text-blue-300"
            >
              {{ formatCurrency(visibleTotals.previous_unpaid_balance) }}
            </td>

            <td
              class="px-3 py-3 text-left font-mono whitespace-nowrap text-emerald-600 dark:text-emerald-400"
            >
              {{ formatCurrency(visibleTotals.paid_amount) }}
            </td>

            <td
              class="px-3 py-3 text-left font-mono whitespace-nowrap text-amber-700 dark:text-amber-400 border-l border-surface-border"
            >
              {{ formatCurrency(visibleTotals.closing_unpaid_balance) }}
            </td>

            <!-- مجاميع مساهمات الشركة -->
            <td
              v-for="(col, idx) in companyCols"
              :key="`t-co-${col.code}`"
              class="px-3 py-3 text-left font-mono whitespace-nowrap text-violet-700 dark:text-violet-300"
              :class="{ 'border-l border-surface-border': idx === companyCols.length - 1 }"
            >
              {{ formatCurrency(columnTotals[col.code] || 0) }}
            </td>

            <td class="px-3 py-3 text-center text-text-muted">—</td>
          </tr>
        </tfoot>
      </table>
    </div>
  </AppCard>
</template>

<script setup>
import { computed } from 'vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps({
  employees: {
    type: Array,
    default: () => [],
  },
  disbursementMap: {
    type: Object,
    default: () => ({}),
  },
  ruleColumns: {
    type: Array,
    default: () => [],
  },
  hasArrears: {
    type: Boolean,
    default: false,
  },
  selectedEmployees: {
    type: Array,
    default: () => [],
  },
  isAllSelected: {
    type: Boolean,
    default: false,
  },
  selectableCount: {
    type: Number,
    default: 0,
  },
  isLocked: {
    type: Boolean,
    default: false,
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
  isSummaryLoading: {
    type: Boolean,
    default: false,
  },
  periodName: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:selectedEmployees', 'toggle-select-all', 'preview'])

const roundMoney = (val) => Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100

const formatCurrency = (value) => {
  return Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const selectedSet = computed(() => new Set(props.selectedEmployees.map((id) => Number(id))))

const onToggleEmployee = (empId, checked) => {
  if (props.isLocked) return
  const targetId = Number(empId)
  const current = [...props.selectedEmployees]
  if (checked) {
    if (!current.some((id) => Number(id) === targetId)) {
      current.push(empId)
    }
  } else {
    const idx = current.findIndex((id) => Number(id) === targetId)
    if (idx !== -1) current.splice(idx, 1)
  }
  emit('update:selectedEmployees', current)
}

// تقسيم الأعمدة الديناميكية القادمة من الباك-إند حسب الفئة والمرحلة
const allowanceCols = computed(() =>
  props.ruleColumns.filter((col) => col.category === 'allowance'),
)

const preNetCols = computed(() =>
  props.ruleColumns.filter(
    (col) => col.category === 'deduction' && col.deduction_stage !== 'post_net',
  ),
)

const postNetCols = computed(() =>
  props.ruleColumns.filter(
    (col) => col.category === 'deduction' && col.deduction_stage === 'post_net',
  ),
)

const companyCols = computed(() =>
  props.ruleColumns.filter((col) => col.category === 'company_contribution'),
)

const showEarningsTotal = computed(() => allowanceCols.value.length > 1)
const earningsSpan = computed(
  () => allowanceCols.value.length + (showEarningsTotal.value ? 1 : 0),
)
const showIntermediateNet = computed(() => postNetCols.value.length > 0)
const summaryColsSpan = computed(() => (props.hasArrears ? 4 : 3))

const getLineAmount = (empId, code) => {
  const rec = props.disbursementMap[empId]
  if (!rec || !rec.lines) return 0
  return roundMoney(rec.lines[code] ?? 0)
}

// الموظفون الظاهرون حالياً ولديهم أرقام محسوبة
const calculatedEmployees = computed(() =>
  props.employees.filter((emp) => Boolean(props.disbursementMap[emp.id])),
)

const calculatedEmployeesCount = computed(() => calculatedEmployees.value.length)

// مجاميع كل عمود ديناميكي للصفوف الظاهرة لضمان تطابق صف الإجمالي مع الفلترة
const columnTotals = computed(() => {
  const totals = {}
  for (const col of props.ruleColumns) {
    totals[col.code] = 0
  }
  for (const emp of calculatedEmployees.value) {
    const lines = props.disbursementMap[emp.id]?.lines || {}
    for (const col of props.ruleColumns) {
      totals[col.code] = roundMoney((totals[col.code] || 0) + Number(lines[col.code] || 0))
    }
  }
  return totals
})

const visibleTotals = computed(() => {
  const acc = {
    total_allowances: 0,
    total_deductions: 0,
    net_before_post_deductions: 0,
    net_salary: 0,
    previous_unpaid_balance: 0,
    paid_amount: 0,
    closing_unpaid_balance: 0,
  }
  for (const emp of calculatedEmployees.value) {
    const rec = props.disbursementMap[emp.id]
    acc.total_allowances = roundMoney(acc.total_allowances + rec.total_allowances)
    acc.total_deductions = roundMoney(acc.total_deductions + rec.total_deductions)
    acc.net_before_post_deductions = roundMoney(
      acc.net_before_post_deductions + rec.net_before_post_deductions,
    )
    acc.net_salary = roundMoney(acc.net_salary + rec.net_salary)
    acc.previous_unpaid_balance = roundMoney(
      acc.previous_unpaid_balance + rec.previous_unpaid_balance,
    )
    acc.paid_amount = roundMoney(acc.paid_amount + rec.paid_amount)
    acc.closing_unpaid_balance = roundMoney(
      acc.closing_unpaid_balance + rec.closing_unpaid_balance,
    )
  }
  return acc
})

// تصدير الكشف التفصيلي إلى ملف CSV متوافق مع Excel (UTF-8 BOM)
const escapeCsvCell = (val) => {
  const str = String(val ?? '')
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

const exportCsv = () => {
  if (calculatedEmployees.value.length === 0) return

  const headers = [
    'الرقم الوظيفي',
    'اسم الموظف',
    'الإدارة',
    'الوظيفة',
    'طريقة الصرف',
    ...allowanceCols.value.map((c) => `${c.name} (${c.code})`),
    ...(showEarningsTotal.value ? ['إجمالي الاستحقاقات'] : []),
    ...preNetCols.value.map((c) => `${c.name} (${c.code})`),
    ...(showIntermediateNet.value ? ['الـ Net الأول'] : []),
    ...postNetCols.value.map((c) => `${c.name} (${c.code})`),
    'صافي الشهر',
    ...(props.hasArrears ? ['تراكمي سابق'] : []),
    'المقرر صرفه',
    props.hasArrears ? 'التراكمي الجديد' : 'المتبقي (مديونية)',
    ...companyCols.value.map((c) => `${c.name} (${c.code})`),
  ]

  const rows = calculatedEmployees.value.map((emp) => {
    const rec = props.disbursementMap[emp.id]
    return [
      emp.employee_number || '',
      emp.full_name || '',
      emp.department?.name || '',
      emp.position?.name || '',
      emp.payment_method === 'cash' ? 'كاش' : 'بنك',
      ...allowanceCols.value.map((c) => getLineAmount(emp.id, c.code).toFixed(2)),
      ...(showEarningsTotal.value ? [rec.total_allowances.toFixed(2)] : []),
      ...preNetCols.value.map((c) => getLineAmount(emp.id, c.code).toFixed(2)),
      ...(showIntermediateNet.value ? [rec.net_before_post_deductions.toFixed(2)] : []),
      ...postNetCols.value.map((c) => getLineAmount(emp.id, c.code).toFixed(2)),
      rec.net_salary.toFixed(2),
      ...(props.hasArrears ? [rec.previous_unpaid_balance.toFixed(2)] : []),
      rec.paid_amount.toFixed(2),
      rec.closing_unpaid_balance.toFixed(2),
      ...companyCols.value.map((c) => getLineAmount(emp.id, c.code).toFixed(2)),
    ]
  })

  const totalsRow = [
    '',
    'الإجمالي العام',
    '',
    '',
    '',
    ...allowanceCols.value.map((c) => (columnTotals.value[c.code] || 0).toFixed(2)),
    ...(showEarningsTotal.value ? [visibleTotals.value.total_allowances.toFixed(2)] : []),
    ...preNetCols.value.map((c) => (columnTotals.value[c.code] || 0).toFixed(2)),
    ...(showIntermediateNet.value
      ? [visibleTotals.value.net_before_post_deductions.toFixed(2)]
      : []),
    ...postNetCols.value.map((c) => (columnTotals.value[c.code] || 0).toFixed(2)),
    visibleTotals.value.net_salary.toFixed(2),
    ...(props.hasArrears ? [visibleTotals.value.previous_unpaid_balance.toFixed(2)] : []),
    visibleTotals.value.paid_amount.toFixed(2),
    visibleTotals.value.closing_unpaid_balance.toFixed(2),
    ...companyCols.value.map((c) => (columnTotals.value[c.code] || 0).toFixed(2)),
  ]

  const csvLines = [headers, ...rows, totalsRow].map((row) =>
    row.map(escapeCsvCell).join(','),
  )

  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const safePeriod = (props.periodName || 'payroll').replace(/[\\/:*?"<>|\s]+/g, '_')
  link.href = url
  link.download = `كشف_رواتب_${safePeriod}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
</script>
