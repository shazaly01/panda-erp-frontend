<!--src/modules/accounting/views/vouchers/components/VoucherForm.vue-->
<template>
  <form
    @submit.prevent
    @keydown.ctrl.enter.prevent="handleCtrlEnter"
    class="space-y-3.5 font-sans text-right"
    dir="rtl"
  >
    <!-- تنبيه يظهر فقط عند تعديل سند مُرحّل مسبقاً -->
    <div
      v-if="isPostedEdit"
      class="flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-bold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/30"
    >
      <span>تعديل مباشر لسند مُرحّل — سيتم تحديث القيد المحاسبي المرتبط بنفس الرقم.</span>
    </div>

    <!-- البطاقة 1: الطرف الأول (طريقة الدفع + الخزينة/البنك + الرصيد الحالي + التاريخ) -->
    <div
      class="voucher-card bg-surface-section/70 border border-surface-border p-4 rounded-xl transition-all duration-200"
    >
      <!-- حالة الدفع النقدي (خزينة) - صف واحد (4 حقول) -->
      <div
        v-if="paymentMethodType === 'box'"
        class="grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
      >
        <!-- طريقة الدفع -->
        <div class="md:col-span-3 flex flex-col">
          <label class="block text-xs font-bold text-text-secondary mb-1.5">طريقة الدفع *</label>
          <div
            class="grid grid-cols-2 gap-1 p-1 bg-surface-card border border-surface-border rounded-lg h-[40px] items-center box-border"
          >
            <button
              type="button"
              @click="handlePaymentMethodChange('box')"
              class="flex items-center justify-center gap-1.5 h-full rounded-md text-xs font-black transition-all duration-200 select-none cursor-pointer bg-emerald-600 text-white shadow-xs"
            >
              <span class="text-sm">💵</span>
              <span>نقدي</span>
            </button>
            <button
              type="button"
              @click="handlePaymentMethodChange('bank')"
              class="flex items-center justify-center gap-1.5 h-full rounded-md text-xs font-black transition-all duration-200 select-none cursor-pointer text-text-secondary hover:text-text-primary hover:bg-surface-ground/70"
            >
              <span class="text-sm">🏦</span>
              <span>بنك</span>
            </button>
          </div>
        </div>

        <!-- الخزينة المحددة -->
        <div class="md:col-span-3">
          <label for="voucher-box" class="block text-xs font-bold text-text-secondary mb-1.5">
            الخزينة المحددة *
          </label>
          <AppDropdown
            id="voucher-box"
            v-model="form.box_id"
            :options="boxes"
            option-label="name"
            option-value="id"
            placeholder="اختر الخزينة..."
            class="bg-surface-card"
            required
          />
        </div>

        <!-- الرصيد الحالي للخزينة -->
        <div class="md:col-span-3">
          <label class="block text-xs font-bold text-text-secondary mb-1.5">الرصيد الحالي</label>
          <div
            class="h-[40px] px-3 rounded-lg border flex items-center justify-between gap-2 font-mono font-black text-xs select-none transition-colors"
            :class="
              !selectedTreasury
                ? 'bg-surface-card border-surface-border text-text-muted'
                : isBalanceInsufficient
                  ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/35'
                  : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
            "
          >
            <span v-if="selectedTreasury" class="truncate">
              {{ formatCurrency(currentTreasuryBalance) }}
            </span>
            <span v-else class="font-sans font-normal">—</span>
          </div>
        </div>

        <!-- تاريخ السند -->
        <div class="md:col-span-3">
          <label for="voucher-date" class="block text-xs font-bold text-text-secondary mb-1.5">
            تاريخ السند *
          </label>
          <AppInput
            id="voucher-date"
            type="date"
            v-model="form.date"
            class="bg-surface-card font-mono font-bold"
            dir="ltr"
            required
          />
          <p v-if="fiscalYearError" class="mt-1 text-xs text-danger font-bold">
            {{ fiscalYearError }}
          </p>
        </div>
      </div>

      <!-- حالة التحويل البنكي - صف واحد مدمج (5 حقول: 2 + 3 + 3 + 2 + 2 = 12) -->
      <div v-else class="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
        <!-- طريقة الدفع -->
        <div class="md:col-span-2 flex flex-col">
          <label class="block text-xs font-bold text-text-secondary mb-1.5">طريقة الدفع *</label>
          <div
            class="grid grid-cols-2 gap-1 p-1 bg-surface-card border border-surface-border rounded-lg h-[40px] items-center box-border"
          >
            <button
              type="button"
              @click="handlePaymentMethodChange('box')"
              class="flex items-center justify-center gap-1 h-full rounded-md text-xs font-black transition-all duration-200 select-none cursor-pointer text-text-secondary hover:text-text-primary hover:bg-surface-ground/70"
            >
              <span class="text-sm">💵</span>
              <span>نقدي</span>
            </button>
            <button
              type="button"
              @click="handlePaymentMethodChange('bank')"
              class="flex items-center justify-center gap-1 h-full rounded-md text-xs font-black transition-all duration-200 select-none cursor-pointer bg-sky-600 text-white shadow-xs"
            >
              <span class="text-sm">🏦</span>
              <span>بنك</span>
            </button>
          </div>
        </div>

        <!-- الحساب البنكي المحدد -->
        <div class="md:col-span-3">
          <label for="voucher-bank" class="block text-xs font-bold text-text-secondary mb-1.5">
            الحساب البنكي *
          </label>
          <AppDropdown
            id="voucher-bank"
            v-model="form.bank_account_id"
            :options="formattedBankAccounts"
            option-label="displayName"
            option-value="id"
            placeholder="اختر الحساب..."
            class="bg-surface-card"
            required
          />
        </div>

        <!-- الرصيد الحالي للحساب البنكي -->
        <div class="md:col-span-3">
          <label class="block text-xs font-bold text-text-secondary mb-1.5">الرصيد الحالي</label>
          <div
            class="h-[40px] px-3 rounded-lg border flex items-center justify-between gap-2 font-mono font-black text-xs select-none transition-colors"
            :class="
              !selectedTreasury
                ? 'bg-surface-card border-surface-border text-text-muted'
                : isBalanceInsufficient
                  ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/35'
                  : 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25'
            "
          >
            <span v-if="selectedTreasury" class="truncate">
              {{ formatCurrency(currentTreasuryBalance) }}
            </span>
            <span v-else class="font-sans font-normal">—</span>
          </div>
        </div>

        <!-- رقم الشيك / العملية -->
        <div class="md:col-span-2">
          <label for="bank-ref-number" class="block text-xs font-bold text-text-secondary mb-1.5">
            رقم العملية / الشيك
          </label>
          <AppInput
            id="bank-ref-number"
            type="text"
            v-model="form.bank_ref_number"
            @keydown.enter.prevent="focusInput('voucher-date')"
            placeholder="رقم العملية..."
            class="bg-surface-card"
          />
        </div>

        <!-- تاريخ السند -->
        <div class="md:col-span-2">
          <label for="voucher-date" class="block text-xs font-bold text-text-secondary mb-1.5">
            تاريخ السند *
          </label>
          <AppInput
            id="voucher-date"
            type="date"
            v-model="form.date"
            class="bg-surface-card font-mono font-bold"
            dir="ltr"
            required
          />
          <p v-if="fiscalYearError" class="mt-1 text-xs text-danger font-bold">
            {{ fiscalYearError }}
          </p>
        </div>
      </div>
    </div>

    <!-- البطاقة 2: الطرف المقابل والمبلغ ومركز التكلفة (حساب واحد افتراضياً) -->
    <div
      class="voucher-card bg-surface-card/85 border border-primary/35 p-4 rounded-xl shadow-2xs transition-all duration-200"
    >
      <!-- أ) الوضع الافتراضي المبسط: حساب واحد فقط -->
      <div
        v-if="!isMultiAccountMode && singleLine"
        class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start"
      >
        <!-- اختيار الحساب المالي أو الجهة + زر التبديل لتعدد الحسابات -->
        <div class="md:col-span-6">
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <label class="block text-xs font-bold text-text-secondary">
              {{ isReceipt ? 'الحساب / جهة القبض *' : 'الحساب / جهة الصرف *' }}
            </label>
            <button
              type="button"
              @click="toggleMultiAccountMode"
              class="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary-dark hover:underline cursor-pointer transition-colors"
            >
              <span>+ تعدد الحسابات</span>
            </button>
          </div>

          <!-- وضع البحث -->
          <div v-if="!singleLine.account_id" class="single-account-search w-full">
            <AccountPartySearchGrid
              :placeholder="
                isReceipt
                  ? 'ابحث عن حساب، عميل، أو مصدر الإيراد...'
                  : 'ابحث عن حساب مصروف، مورد، موظف، أو جهة صرف...'
              "
              :context="searchContext"
              @select="handleSelectAccount(0, $event)"
            />
          </div>

          <!-- وضع الحساب المختار -->
          <div
            v-else
            class="h-[40px] px-3 rounded-lg border border-surface-border bg-surface-section flex items-center justify-between gap-2"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span
                class="text-[11px] px-1.5 py-0.5 rounded font-mono font-bold bg-primary/10 text-primary border border-primary/25 shrink-0"
              >
                {{ singleLine.account_code }}
              </span>
              <span
                class="text-xs sm:text-[13px] font-bold text-text-primary truncate"
                :title="singleLine.account_name"
              >
                {{ singleLine.account_name }}
              </span>
              <span
                v-if="singleLine.reference_label"
                class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-warning/15 text-warning border border-warning/30 shrink-0"
              >
                {{ singleLine.reference_label }}
              </span>
            </div>

            <button
              type="button"
              @click="resetLineAccount(0)"
              class="px-2 py-0.5 text-[11px] font-bold rounded border border-surface-border bg-surface-card hover:border-primary hover:text-primary text-text-secondary transition-colors shrink-0 cursor-pointer"
              title="تغيير الحساب"
            >
              تغيير
            </button>
          </div>

          <!-- رصيد الطرف الحالي ورابط تخصيص السداد على فواتيره المفتوحة -->
          <div
            v-if="singleLine.account_id && hasPartyBalance(singleLine)"
            class="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-bold"
          >
            <span class="text-text-muted">
              الرصيد الحالي:
              <span class="font-mono font-black text-text-primary" dir="ltr">
                {{ formatNumber(Math.abs(singleLine._party.balance)) }}
              </span>
              <span v-if="singleLine._party.balance_hint" class="mr-1">
                {{ singleLine._party.balance_hint }}
              </span>
            </span>
            <button
              v-if="canAllocate(singleLine) && !(allocation.open && allocation.index === 0)"
              type="button"
              @click="openAllocation(0)"
              class="text-primary hover:text-primary-dark hover:underline cursor-pointer"
            >
              تخصيص على الفواتير
            </button>
          </div>
        </div>

        <!-- حقل المبلغ (حقل عملة) -->
        <div class="md:col-span-3">
          <label for="single-amount" class="block text-xs font-bold text-text-secondary mb-1.5">
            المبلغ *
          </label>
          <AppCurrencyInput
            id="single-amount"
            v-model="singleLine.amount"
            :symbol="selectedCurrencyCode"
            placeholder="0.00"
            :input-class="`h-[40px] !bg-surface-section !border-primary/50 focus:!border-primary rounded-lg text-base font-black ${
              isReceipt ? '!text-emerald-600 dark:!text-emerald-400' : '!text-primary'
            }`"
            @keydown.enter.prevent="focusInput('single-cost-center')"
            required
          />
        </div>

        <!-- مركز التكلفة -->
        <div class="md:col-span-3">
          <label
            for="single-cost-center"
            class="block text-xs font-bold text-text-secondary mb-1.5"
          >
            مركز التكلفة
          </label>
          <div class="relative w-full h-[40px] flex items-center">
            <select
              id="single-cost-center"
              v-model="singleLine.cost_center_id"
              @mousedown="isCostCenterKeyNav = false"
              @keydown.up="isCostCenterKeyNav = true"
              @keydown.down="isCostCenterKeyNav = true"
              @keydown.home="isCostCenterKeyNav = true"
              @keydown.end="isCostCenterKeyNav = true"
              @change="handleSingleCostCenterChange"
              @keydown.enter.prevent="handleSingleCostCenterEnter"
              class="w-full h-[40px] pr-3 pl-7 bg-surface-section border border-surface-border focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-text-primary text-xs font-bold outline-none appearance-none cursor-pointer transition-all"
            >
              <option value="" class="bg-surface-section text-text-muted">-- بدون مركز --</option>
              <option
                v-for="cc in costCenters"
                :key="cc.id"
                :value="cc.id"
                class="bg-surface-section text-text-primary font-bold"
              >
                {{ cc.name }}
              </option>
            </select>
            <span
              class="absolute left-2.5 inset-y-0 flex items-center text-text-muted pointer-events-none text-[9px]"
            >
              ▼
            </span>
          </div>
        </div>
      </div>

      <!-- ب) وضع تعدد الحسابات (يظهر فقط عند اختيار تعدد الحسابات) -->
      <div
        v-else
        class="invoice-stage-3d rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200"
      >
        <div
          class="px-3.5 py-2 bg-surface-ground/70 border-b border-surface-border flex items-center justify-between gap-2"
        >
          <span class="text-xs font-bold text-text-secondary">
            {{ isReceipt ? 'توزيع المقبوضات على عدة حسابات' : 'توزيع المصروفات على عدة حسابات' }}
          </span>
          <button
            type="button"
            @click="toggleMultiAccountMode"
            class="text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            العودة لحساب واحد
          </button>
        </div>

        <div class="overflow-x-auto min-h-[160px] flex flex-col justify-between">
          <table class="w-full border-collapse text-right text-xs">
            <thead class="invoice-thead-3d select-none h-10 tracking-tight">
              <tr>
                <th class="px-3 py-2 w-14 text-center text-slate-400 dark:text-slate-600 font-mono">
                  #
                </th>
                <th
                  class="px-3 py-2 min-w-[240px] text-right font-black text-white dark:text-slate-900 text-[13px]"
                >
                  {{ isReceipt ? 'الحساب المقبوض منه' : 'الحساب المصروف له' }}
                </th>
                <th
                  class="px-3 py-2 min-w-[150px] w-40 text-center font-bold text-slate-200 dark:text-slate-800"
                >
                  مركز التكلفة
                </th>
                <th
                  class="px-3 py-2 min-w-[160px] w-44 text-center font-black text-primary-light dark:text-primary-dark text-[13px]"
                >
                  المبلغ ({{ selectedCurrencyCode }})
                </th>
                <th
                  class="px-3 py-2 min-w-[160px] w-44 text-right font-bold text-slate-200 dark:text-slate-800"
                >
                  ملاحظة السطر
                </th>
                <th class="px-3 py-2 w-12 text-center font-bold text-slate-400 dark:text-slate-600">
                  إجراء
                </th>
              </tr>
            </thead>

            <tbody class="divide-y divide-surface-border/70">
              <tr
                v-for="(line, index) in form.details"
                :key="line._key"
                class="invoice-row-3d animate-row-enter"
                :class="line.account_id ? 'invoice-row-filled' : 'invoice-row-empty'"
              >
                <td class="px-3 py-2 text-center font-mono align-middle">
                  <span
                    class="w-5 h-5 rounded-md inline-flex items-center justify-center font-black text-[11px]"
                    :class="
                      line.account_id
                        ? 'bg-primary text-white shadow-2xs'
                        : 'bg-surface-ground text-text-muted border border-surface-border'
                    "
                  >
                    {{ index + 1 }}
                  </span>
                </td>

                <td class="px-3 py-2 align-middle">
                  <div
                    v-if="!line.account_id"
                    :id="`account-search-${index}`"
                    class="voucher-account-search w-full"
                  >
                    <AccountPartySearchGrid
                      :placeholder="
                        isReceipt
                          ? 'ابحث عن حساب، عميل، أو مصدر الإيراد...'
                          : 'ابحث عن حساب مصروف، مورد، موظف، أو جهة صرف...'
                      "
                      :context="searchContext"
                      @select="handleSelectAccount(index, $event)"
                    />
                  </div>

                  <div v-else class="flex items-center justify-between gap-2">
                    <div class="flex flex-col min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span
                          class="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-primary/10 text-primary border border-primary/25"
                        >
                          {{ line.account_code }}
                        </span>
                        <span
                          v-if="line.reference_label"
                          class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-warning/15 text-warning border border-warning/30 truncate"
                        >
                          {{ line.reference_label }}
                        </span>
                      </div>
                      <span
                        class="text-xs sm:text-[13px] font-bold text-text-primary truncate mt-0.5"
                        :title="line.account_name"
                      >
                        {{ line.account_name }}
                      </span>
                    </div>

                    <div class="flex items-center gap-1 shrink-0">
                      <button
                        v-if="canAllocate(line)"
                        type="button"
                        @click="openAllocation(index)"
                        class="px-2 py-1 text-[11px] font-bold rounded-lg border border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                        title="تخصيص السداد على الفواتير المفتوحة"
                      >
                        تخصيص
                      </button>
                      <button
                        type="button"
                        @click="resetLineAccount(index)"
                        class="px-2 py-1 text-[11px] font-bold rounded-lg border border-surface-border bg-surface-card hover:border-primary hover:text-primary text-text-secondary transition-colors shrink-0 cursor-pointer"
                        title="تغيير الحساب"
                      >
                        تغيير
                      </button>
                    </div>
                  </div>
                </td>

                <td class="px-3 py-2 align-middle">
                  <template v-if="line.account_id">
                    <div class="relative w-full h-9 flex items-center">
                      <select
                        :id="`costCenter-${index}`"
                        v-model="line.cost_center_id"
                        @keydown.enter.prevent="focusInput(`amount-${index}`)"
                        class="invoice-pill-editable w-full h-9 pr-3 pl-6 border rounded-xl text-text-secondary text-xs font-bold outline-none appearance-none cursor-pointer transition-all"
                      >
                        <option value="" class="bg-surface-section text-text-muted">
                          -- بدون مركز --
                        </option>
                        <option
                          v-for="cc in costCenters"
                          :key="cc.id"
                          :value="cc.id"
                          class="bg-surface-section text-text-primary font-bold"
                        >
                          {{ cc.name }}
                        </option>
                      </select>
                      <span
                        class="absolute left-2.5 inset-y-0 flex items-center text-text-muted pointer-events-none text-[8px]"
                      >
                        ▼
                      </span>
                    </div>
                  </template>
                  <div
                    v-else
                    class="h-9 flex items-center justify-center text-text-muted/35 font-mono select-none"
                  >
                    —
                  </div>
                </td>

                <td class="px-3 py-2 align-middle">
                  <template v-if="line.account_id">
                    <div class="h-9 flex items-center justify-center">
                      <AppCurrencyInput
                        :id="`amount-${index}`"
                        v-model="line.amount"
                        :symbol="selectedCurrencyCode"
                        variant="sales"
                        placeholder="0.00"
                        :input-class="`invoice-pill-editable h-9 rounded-xl border text-center font-mono font-black text-sm ${
                          isReceipt ? '!text-success' : '!text-primary'
                        }`"
                        @keydown.enter.prevent="focusInput(`desc-${index}`)"
                        required
                      />
                    </div>
                  </template>
                  <div
                    v-else
                    class="h-9 flex items-center justify-center text-text-muted/35 font-mono select-none"
                  >
                    —
                  </div>
                </td>

                <td class="px-3 py-2 align-middle">
                  <template v-if="line.account_id">
                    <div class="h-9 flex items-center">
                      <input
                        :id="`desc-${index}`"
                        type="text"
                        v-model="line.description"
                        @keydown.enter.prevent="handleLineDescEnter(index)"
                        placeholder="ملاحظة السطر..."
                        class="invoice-pill-editable w-full h-9 px-3 border rounded-xl text-text-primary text-xs font-semibold outline-none transition-all placeholder:text-text-muted placeholder:font-normal"
                      />
                    </div>
                  </template>
                  <div
                    v-else
                    class="h-9 flex items-center justify-center text-text-muted/35 font-mono select-none"
                  >
                    —
                  </div>
                </td>

                <td class="px-3 py-2 text-center align-middle">
                  <div class="h-9 flex items-center justify-center">
                    <button
                      v-if="line.account_id || form.details.length > 1"
                      type="button"
                      @click="removeLine(index)"
                      class="p-2 rounded-xl text-text-muted hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                      title="حذف هذا السطر"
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
                    <span v-else class="text-text-muted/35 font-mono select-none">—</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          class="px-4 py-2 bg-surface-ground/60 border-t border-surface-border/80 flex flex-wrap items-center justify-between gap-2"
        >
          <button
            type="button"
            @click="addNewEmptyLine"
            class="h-8 px-3.5 bg-surface-card hover:bg-primary hover:text-white text-primary border border-primary/45 hover:border-primary text-xs font-black rounded-xl transition-all flex items-center gap-1.5 active:scale-95 shadow-2xs cursor-pointer"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.2"
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span>إضافة حساب آخر</span>
          </button>

          <span
            class="px-2.5 py-1 rounded-lg bg-surface-card border border-surface-border font-mono text-xs text-text-secondary"
          >
            الحسابات المدرجة:
            <strong class="text-primary font-black text-sm mr-1">
              {{ form.details.filter((l) => l.account_id).length }}
            </strong>
          </span>
        </div>
      </div>

      <!-- ج) تخصيص السداد على الفواتير المفتوحة للعميل / المورد (اختياري: بدونه يُسجَّل المبلغ على الحساب) -->
      <div
        v-if="allocation.open"
        class="mt-3.5 rounded-xl border border-primary/35 bg-surface-section overflow-hidden"
      >
        <div
          class="px-3.5 py-2 bg-surface-ground/70 border-b border-surface-border flex flex-wrap items-center justify-between gap-2"
        >
          <div class="text-xs font-bold text-text-secondary">
            الفواتير المفتوحة —
            <span class="text-text-primary">{{ allocation.partyName }}</span>
            <span class="mr-2 text-text-muted">
              الرصيد:
              <span class="font-mono font-black text-text-primary" dir="ltr">
                {{ formatNumber(Math.abs(allocation.balance)) }}
              </span>
            </span>
          </div>
          <div class="flex items-center gap-2">
            <button
              v-if="allocation.documents.length"
              type="button"
              @click="autoAllocate"
              class="h-7 px-3 text-[11px] font-black rounded-lg border border-primary/45 bg-surface-card text-primary hover:bg-primary hover:text-white transition-all cursor-pointer"
            >
              توزيع تلقائي (الأقدم أولاً)
            </button>
            <button
              type="button"
              @click="closeAllocation"
              class="h-7 px-3 text-[11px] font-bold rounded-lg border border-surface-border bg-surface-card text-text-secondary hover:border-primary hover:text-primary transition-colors cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>

        <div v-if="allocation.loading" class="p-4 text-center text-xs font-bold text-text-muted">
          جارٍ تحميل الفواتير المفتوحة...
        </div>

        <div
          v-else-if="!allocation.documents.length"
          class="p-4 text-center text-xs font-bold text-text-muted"
        >
          لا توجد فواتير مفتوحة، وسيُسجَّل المبلغ دفعةً على الحساب.
        </div>

        <template v-else>
          <div class="overflow-x-auto max-h-64 overflow-y-auto">
            <table class="w-full text-right text-xs">
              <thead class="bg-surface-card text-text-secondary font-black sticky top-0">
                <tr>
                  <th class="px-3 py-2">رقم الفاتورة</th>
                  <th class="px-3 py-2">التاريخ</th>
                  <th class="px-3 py-2">الاستحقاق</th>
                  <th class="px-3 py-2 text-left">الإجمالي</th>
                  <th class="px-3 py-2 text-left">المتبقي</th>
                  <th class="px-3 py-2 w-40 text-center">المبلغ المخصص</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-surface-border/60">
                <tr v-for="doc in allocation.documents" :key="doc.reference_id">
                  <td class="px-3 py-2 font-mono font-bold text-primary">{{ doc.number }}</td>
                  <td class="px-3 py-2 font-mono text-text-secondary">{{ doc.date }}</td>
                  <td class="px-3 py-2 font-mono text-text-secondary">{{ doc.due_date || '—' }}</td>
                  <td class="px-3 py-2 font-mono text-left text-text-secondary" dir="ltr">
                    {{ formatNumber(doc.total_amount) }}
                  </td>
                  <td class="px-3 py-2 font-mono font-black text-left text-text-primary" dir="ltr">
                    {{ formatNumber(doc.remaining) }}
                  </td>
                  <td class="px-3 py-1.5">
                    <input
                      v-model.number="allocation.amounts[doc.reference_id]"
                      type="number"
                      min="0"
                      step="0.01"
                      :max="doc.remaining"
                      placeholder="0.00"
                      class="w-full h-8 px-2 text-center font-mono font-black text-xs rounded-lg border border-surface-border bg-surface-card text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div
            class="px-3.5 py-2 bg-surface-ground/60 border-t border-surface-border flex flex-wrap items-center justify-between gap-2 text-xs font-bold"
          >
            <div class="flex items-center gap-4 text-text-secondary">
              <span>
                المخصص على الفواتير:
                <strong class="font-mono text-primary" dir="ltr">{{ formatNumber(allocatedTotal) }}</strong>
              </span>
              <span>
                دفعة على الحساب:
                <strong class="font-mono text-text-primary" dir="ltr">
                  {{ formatNumber(allocationOnAccount) }}
                </strong>
              </span>
            </div>
            <button
              type="button"
              @click="applyAllocation"
              :disabled="allocatedTotal <= 0"
              class="h-8 px-4 text-xs font-black rounded-lg bg-primary text-white hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              تطبيق التخصيص
            </button>
          </div>
        </template>
      </div>
    </div>

    <!-- البطاقة 3: اسم المستفيد / الدافع والبيان العام للسند -->
    <div
      class="voucher-card bg-surface-section/70 border border-surface-border p-4 rounded-xl transition-all duration-200"
    >
      <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
        <div class="md:col-span-5">
          <label for="payee-name" class="block text-xs font-bold text-text-secondary mb-1.5">
            {{ isReceipt ? 'استلمنا من السيد / الجهة *' : 'يُصرف للسيد / الجهة *' }}
          </label>
          <AppInput
            id="payee-name"
            type="text"
            v-model="form.payee_name"
            @blur="handlePayeeBlur"
            @keydown.enter.prevent="focusInput('voucher-description')"
            :placeholder="isReceipt ? 'اسم الدافع أو الجهة...' : 'اسم المستفيد أو الجهة...'"
            class="bg-surface-card"
            required
          />
        </div>

        <div class="md:col-span-7">
          <label
            for="voucher-description"
            class="block text-xs font-bold text-text-secondary mb-1.5"
          >
            البيان العام للسند *
          </label>
          <AppInput
            id="voucher-description"
            type="text"
            v-model="form.description"
            @keydown.enter.prevent="focusInput('btn-primary-submit')"
            placeholder="شرح سبب الصرف أو القبض..."
            class="bg-surface-card"
            required
          />
        </div>
      </div>
    </div>

    <!-- تنبيه فوري عند تجاوز مبلغ الصرف للرصيد المتاح -->
    <div
      v-if="isBalanceInsufficient"
      class="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold"
    >
      <svg
        class="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
      </svg>
      <span>
        لا يمكن إتمام الصرف: إجمالي المبلغ ({{ formatNumber(computedTotalAmount) }}
        {{ selectedCurrencyCode }}) يتجاوز الرصيد المتاح ({{
          formatCurrency(effectiveAvailableBalance)
        }}).
      </span>
    </div>

    <!-- الشريط السفلي المتوازن (الأزرار في اليمين والإجمالي النهائي في أقصى اليسار) -->
    <div
      class="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1.5"
    >
      <div class="flex flex-wrap items-center gap-2.5 justify-start">
        <template v-if="isPostedEdit">
          <AppButton
            id="btn-primary-submit"
            type="button"
            @click="handleSubmit(false)"
            :disabled="isSaving || computedTotalAmount <= 0 || isBalanceInsufficient"
            class="bg-primary text-white font-black px-5 py-2 rounded-xl focus:ring-2 focus:ring-primary/40"
          >
            <span v-if="isSaving">جاري حفظ التعديلات...</span>
            <span v-else>حفظ التعديلات وتحديث القيد</span>
          </AppButton>
        </template>

        <template v-else>
          <AppButton
            id="btn-primary-submit"
            type="button"
            @click="handleSubmit(true)"
            :disabled="isSaving || computedTotalAmount <= 0 || isBalanceInsufficient"
            class="bg-primary text-white font-black px-5 py-2 rounded-xl focus:ring-2 focus:ring-primary/40"
          >
            <span v-if="isSaving">جاري الحفظ...</span>
            <span v-else>{{ isEditMode ? 'تحديث وترحيل مباشر' : 'حفظ وترحيل مباشر' }}</span>
          </AppButton>

          <AppButton
            type="button"
            variant="secondary"
            @click="handleSubmit(false)"
            :disabled="isSaving || computedTotalAmount <= 0 || isBalanceInsufficient"
            class="font-bold rounded-xl"
          >
            <span v-if="isSaving">جاري الحفظ...</span>
            <span v-else>{{ isEditMode ? 'تحديث السند' : 'حفظ كمسودة' }}</span>
          </AppButton>
        </template>

        <AppButton
          type="button"
          variant="secondary"
          @click="$emit('cancel')"
          :disabled="isSaving"
          class="font-bold rounded-xl"
        >
          إلغاء
        </AppButton>
      </div>

      <div
        class="flex items-center justify-between sm:justify-end gap-3 px-4 py-2 rounded-xl bg-surface-section border border-surface-border border-r-4 border-r-primary shadow-xs"
      >
        <span class="text-xs font-black text-text-secondary">
          إجمالي {{ isReceipt ? 'القبض' : 'الصرف' }}:
        </span>
        <div
          class="flex items-baseline gap-1.5 px-3 py-1 rounded-lg border"
          :class="
            isReceipt
              ? 'bg-emerald-500/12 border-emerald-500/35 text-success'
              : isBalanceInsufficient
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-400'
                : 'bg-primary/12 border-primary/35 text-primary'
          "
        >
          <span class="font-mono text-xl font-black tracking-tight">
            {{ formatNumber(computedTotalAmount) }}
          </span>
          <span class="text-[11px] font-bold uppercase opacity-85">
            {{ selectedCurrencyCode }}
          </span>
        </div>
      </div>
    </div>
  </form>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useToast } from 'vue-toastification'

import AppInput from '@/components/ui/AppInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AccountPartySearchGrid from '@/components/ui/AccountPartySearchGrid.vue'
import partySearchService from '@/modules/accounting/services/partySearch.service'
import { formatCurrency } from '@/utils/formatters'

const props = defineProps({
  initialData: { type: Object, default: null },
  type: { type: String, required: true },
  isSaving: { type: Boolean, default: false },
  boxes: { type: Array, default: () => [] },
  bankAccounts: { type: Array, default: () => [] },
  currencies: { type: Array, default: () => [] },
  costCenters: { type: Array, default: () => [] },
  defaultCostCenterId: { type: [Number, String], default: '' },
  fiscalYearError: { type: String, default: '' },
})

const emit = defineEmits(['submit', 'cancel'])
const toast = useToast()

const isReceipt = computed(() => props.type === 'receipt')
// سياق البحث: في القبض يظهر العملاء أولاً، وفي الصرف الموردون والموظفون أولاً
const searchContext = computed(() => (isReceipt.value ? 'receipt' : 'payment'))
// نوع الطرف الذي تُخصَّص فواتيره في هذا السند: القبض من العملاء، والصرف للموردين
const allocationPartyType = computed(() => (isReceipt.value ? 'customer' : 'supplier'))
const isEditMode = computed(() => !!props.initialData?.id)
const isPostedEdit = computed(() => isEditMode.value && props.initialData?.status === 'posted')

const paymentMethodType = ref('box')
const isMultiAccountMode = ref(false)
const lastAutoDescription = ref('')
const isCostCenterKeyNav = ref(false)

const createEmptyLine = () => ({
  _key: Date.now() + Math.random(),
  _autoDescription: '',
  account_id: null,
  account_code: '',
  account_name: '',
  cost_center_id: props.defaultCostCenterId || '',
  amount: '',
  description: '',
  party_type: null,
  party_id: null,
  reference_type: null,
  reference_id: null,
  reference_label: null,
  _party: null,
})

const form = ref({
  id: null,
  type: props.type,
  date: new Date().toISOString().split('T')[0],
  branch_id: null,
  box_id: '',
  bank_account_id: null,
  bank_ref_number: '',
  currency_id: '',
  payee_name: '',
  description: '',
  details: [createEmptyLine()],
})

const singleLine = computed(() => form.value.details[0])

const formattedBankAccounts = computed(() =>
  props.bankAccounts.map((b) => ({
    ...b,
    displayName: `${b.bank_name} - ${b.account_number}`,
  })),
)

const selectedCurrencyCode = computed(() => {
  const currency = props.currencies.find((c) => c.id === form.value.currency_id)
  return currency ? currency.code : props.currencies[0]?.code || ''
})

const selectedTreasury = computed(() => {
  if (paymentMethodType.value === 'bank') {
    if (!form.value.bank_account_id) return null
    return props.bankAccounts.find((b) => b.id === form.value.bank_account_id) || null
  }
  if (!form.value.box_id) return null
  return props.boxes.find((b) => b.id === form.value.box_id) || null
})

const currentTreasuryBalance = computed(() => {
  if (!selectedTreasury.value) return 0
  return Number(selectedTreasury.value.balance ?? selectedTreasury.value.account?.balance ?? 0)
})

const effectiveAvailableBalance = computed(() => {
  let available = currentTreasuryBalance.value
  if (!isReceipt.value && isPostedEdit.value && props.initialData) {
    const oldBoxId =
      props.initialData.payment_method?.type === 'box'
        ? props.initialData.payment_method.id
        : props.initialData.box_id || null
    const oldBankId =
      props.initialData.payment_method?.type === 'bank'
        ? props.initialData.payment_method.id
        : props.initialData.bank_account_id || null
    const oldAmount = Number(props.initialData.amount || 0)

    if (paymentMethodType.value === 'box' && form.value.box_id && form.value.box_id === oldBoxId) {
      available += oldAmount
    } else if (
      paymentMethodType.value === 'bank' &&
      form.value.bank_account_id &&
      form.value.bank_account_id === oldBankId
    ) {
      available += oldAmount
    }
  }
  return available
})

const selectedTreasuryName = computed(() => {
  if (!selectedTreasury.value) return ''
  if (paymentMethodType.value === 'bank') {
    return `${selectedTreasury.value.bank_name} - ${selectedTreasury.value.account_number}`
  }
  return selectedTreasury.value.name || ''
})

const computedTotalAmount = computed(() => {
  return form.value.details.reduce((sum, line) => sum + (Number(line.amount) || 0), 0)
})

const isBalanceInsufficient = computed(() => {
  if (isReceipt.value || !selectedTreasury.value) return false
  return computedTotalAmount.value > effectiveAvailableBalance.value + 0.0001
})

const formatNumber = (num) =>
  Number(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

watch(
  () => props.initialData,
  (newVal) => {
    lastAutoDescription.value = ''
    if (newVal) {
      const isBank =
        newVal.payment_method?.type === 'bank' ||
        Boolean(newVal.bank_account_id) ||
        Boolean(newVal.bank_account)

      paymentMethodType.value = isBank ? 'bank' : 'box'

      const resolvedBranchId = newVal.branch?.id || newVal.branch_id || null

      const resolvedBoxId = !isBank
        ? newVal.payment_method?.type === 'box'
          ? newVal.payment_method.id
          : newVal.box_id || (props.boxes[0]?.id ?? null)
        : null

      const resolvedBankId = isBank
        ? newVal.payment_method?.type === 'bank'
          ? newVal.payment_method.id
          : newVal.bank_account_id || (props.bankAccounts[0]?.id ?? null)
        : null

      const hasExistingDetails = Array.isArray(newVal.details) && newVal.details.length > 0
      isMultiAccountMode.value = hasExistingDetails && newVal.details.length > 1

      form.value = {
        id: newVal.id || null,
        type: newVal.type || props.type,
        date: newVal.date || new Date().toISOString().split('T')[0],
        branch_id: resolvedBranchId,
        box_id: resolvedBoxId,
        bank_account_id: resolvedBankId,
        bank_ref_number: newVal.bank_ref_number || newVal.payment_method?.bank_ref_number || '',
        currency_id: newVal.currency?.id || newVal.currency_id || (props.currencies[0]?.id ?? ''),
        payee_name: newVal.payee_name || '',
        description: newVal.description || '',
        details: hasExistingDetails
          ? newVal.details.map((d, i) => ({
              _key: Date.now() + i,
              _autoDescription: '',
              account_id: d.account?.id || d.account_id,
              // سطر على طرف مساعد يُعرض باسم الطرف وكوده (كما اختير عند الإنشاء) لا باسم الحساب الرئيسي
              account_code: d.party?.code || d.account?.code || d.account_code || '',
              account_name: d.party?.name || d.account?.name || d.account_name || '',
              _party: d.party
                ? {
                    statement_type: d.party.statement_type || null,
                    statement_id: d.party.id,
                    balance: null,
                    balance_hint: null,
                  }
                : null,
              cost_center_id: d.cost_center?.id || d.cost_center_id || '',
              amount: Number(d.amount) || '',
              description: d.description || '',
              party_type: d.party_type || null,
              party_id: d.party_id ? String(d.party_id) : null,
              reference_type: d.reference_type || null,
              reference_id: d.reference_id ? Number(d.reference_id) : null,
              reference_label: d.reference_label || null,
            }))
          : [createEmptyLine()],
      }
    } else {
      isMultiAccountMode.value = false
      paymentMethodType.value = 'box'
      form.value = {
        id: null,
        type: props.type,
        date: new Date().toISOString().split('T')[0],
        branch_id: null,
        box_id: props.boxes[0]?.id ?? '',
        bank_account_id: null,
        bank_ref_number: '',
        currency_id: props.currencies[0]?.id || '',
        payee_name: '',
        description: '',
        details: [createEmptyLine()],
      }
    }
  },
  { immediate: true, deep: true },
)

const toggleMultiAccountMode = () => {
  if (!isMultiAccountMode.value) {
    isMultiAccountMode.value = true
    if (form.value.details.length === 1 && form.value.details[0].account_id) {
      addNewEmptyLine()
    }
  } else {
    const filledLines = form.value.details.filter((l) => l.account_id)
    if (filledLines.length > 1) {
      form.value.details = [filledLines[0]]
      toast.info('تم التبديل لوضع الحساب الواحد والاحتفاظ بالحساب الأول.')
    } else if (filledLines.length === 1) {
      form.value.details = [filledLines[0]]
    } else {
      form.value.details = [createEmptyLine()]
    }
    isMultiAccountMode.value = false
  }
}

const handlePaymentMethodChange = (newValue) => {
  paymentMethodType.value = newValue
  if (newValue === 'box') {
    form.value.bank_account_id = null
    form.value.bank_ref_number = ''
    if (!form.value.box_id && props.boxes.length > 0) {
      form.value.box_id = props.boxes[0].id
    }
  } else {
    form.value.box_id = null
    if (!form.value.bank_account_id && props.bankAccounts.length > 0) {
      form.value.bank_account_id = props.bankAccounts[0].id
    }
  }
}

const handlePayeeBlur = () => {
  const cleanPayee = (form.value.payee_name || '').trim()
  if (
    cleanPayee &&
    (!form.value.description || form.value.description === lastAutoDescription.value)
  ) {
    form.value.description = cleanPayee
    lastAutoDescription.value = cleanPayee
  }
}

const handleSelectAccount = (index, item) => {
  const line = form.value.details[index]
  if (!line) return

  if (!item?.account_id) {
    toast.error(item?.disabled_reason || 'العنصر المختار غير مربوط بحساب مالي.')
    return
  }

  // الحساب والطرف يأتيان صريحين من محرك البحث (الحساب الرئيسي + هوية العميل/المورد/الموظف)
  line.account_id = item.account_id
  line.account_code = item.code
  line.account_name = item.name
  line.party_type = item.party_type || null
  line.party_id = item.party_id ? String(item.party_id) : null
  line.reference_type = null
  line.reference_id = null
  line.reference_label = null
  line._party = item.statement_type
    ? {
        statement_type: item.statement_type,
        statement_id: item.statement_id,
        balance: item.balance ?? null,
        balance_hint: item.balance_hint || null,
      }
    : null

  if (!line.cost_center_id && props.defaultCostCenterId) {
    line.cost_center_id = props.defaultCostCenterId
  }

  const generatedDesc = (item.name || '').trim()
  const prevGeneralAuto = lastAutoDescription.value

  if (generatedDesc && (!form.value.description || form.value.description === prevGeneralAuto)) {
    form.value.description = generatedDesc
    lastAutoDescription.value = generatedDesc
  }

  if (
    generatedDesc &&
    (!line.description ||
      line.description === line._autoDescription ||
      line.description === prevGeneralAuto)
  ) {
    line.description = generatedDesc
    line._autoDescription = generatedDesc
  }

  nextTick(() => {
    focusInput(isMultiAccountMode.value ? `amount-${index}` : 'single-amount')
  })

  // عرض الفواتير المفتوحة تلقائياً للعميل في القبض وللمورد في الصرف (تُغلق بصمت إن لم توجد فواتير)
  if (canAllocate(line)) {
    openAllocation(index, { silentWhenEmpty: true })
  }
}

// ============================================
// تخصيص السداد على الفواتير المفتوحة
// ============================================
const allocation = ref({
  open: false,
  loading: false,
  index: null,
  partyName: '',
  balance: 0,
  documents: [],
  amounts: {},
})

const hasPartyBalance = (line) =>
  line?._party && line._party.balance !== null && line._party.balance !== undefined

const canAllocate = (line) =>
  Boolean(
    line?.account_id &&
      !line.reference_id &&
      line._party?.statement_type === allocationPartyType.value &&
      line._party?.statement_id,
  )

const allocatedTotal = computed(() =>
  Number(
    allocation.value.documents
      .reduce((sum, doc) => sum + (Number(allocation.value.amounts[doc.reference_id]) || 0), 0)
      .toFixed(2),
  ),
)

const allocationOnAccount = computed(() => {
  const line = form.value.details[allocation.value.index]
  const lineAmount = Number(line?.amount) || 0
  return lineAmount > allocatedTotal.value ? Number((lineAmount - allocatedTotal.value).toFixed(2)) : 0
})

const closeAllocation = () => {
  allocation.value = { open: false, loading: false, index: null, partyName: '', balance: 0, documents: [], amounts: {} }
}

const openAllocation = async (index, { silentWhenEmpty = false } = {}) => {
  const line = form.value.details[index]
  if (!canAllocate(line)) return

  allocation.value = {
    open: !silentWhenEmpty,
    loading: true,
    index,
    partyName: line.account_name,
    balance: line._party.balance ?? 0,
    documents: [],
    amounts: {},
  }

  try {
    const data = await partySearchService.getOpenDocuments(allocationPartyType.value, line._party.statement_id)
    // تجاهل الاستجابة إن تغيّر السطر أثناء التحميل
    if (allocation.value.index !== index || form.value.details[index] !== line) return

    allocation.value.documents = data.documents || []
    allocation.value.balance = data.balance ?? allocation.value.balance
    line._party.balance = allocation.value.balance
    allocation.value.open = allocation.value.documents.length > 0 || !silentWhenEmpty
  } catch {
    if (!silentWhenEmpty) toast.error('تعذر جلب الفواتير المفتوحة لهذا الطرف.')
    closeAllocation()
  } finally {
    allocation.value.loading = false
  }
}

const autoAllocate = () => {
  const line = form.value.details[allocation.value.index]
  const totalOpen = allocation.value.documents.reduce((sum, doc) => sum + Number(doc.remaining || 0), 0)
  // بدون مبلغ مكتوب: تُسدَّد كل الفواتير المفتوحة، ومع مبلغ: يُوزَّع على الأقدم فالأحدث
  let remaining = Number(line?.amount) > 0 ? Number(line.amount) : totalOpen
  const amounts = {}

  for (const doc of allocation.value.documents) {
    const value = Math.min(remaining, Number(doc.remaining || 0))
    amounts[doc.reference_id] = value > 0 ? Number(value.toFixed(2)) : ''
    remaining = Number((remaining - Math.max(value, 0)).toFixed(2))
  }

  allocation.value.amounts = amounts
}

const applyAllocation = () => {
  const index = allocation.value.index
  const line = form.value.details[index]
  if (!line) return closeAllocation()

  for (const doc of allocation.value.documents) {
    const value = Number(allocation.value.amounts[doc.reference_id]) || 0
    if (value < 0 || value > Number(doc.remaining) + 0.009) {
      return toast.error(`المبلغ المخصص للفاتورة ${doc.number} يتجاوز المتبقي عليها.`)
    }
  }

  const total = allocatedTotal.value
  if (total <= 0) return toast.error('حدد مبلغاً لفاتورة واحدة على الأقل.')

  const lineAmount = Number(line.amount) > 0 ? Number(line.amount) : total
  if (total > lineAmount + 0.009) {
    return toast.error('مجموع المبالغ المخصصة أكبر من مبلغ السطر. عدّل المبلغ أو التخصيص.')
  }

  const prefix = isReceipt.value ? 'سداد فاتورة' : 'سداد فاتورة شراء'
  const baseLine = {
    account_id: line.account_id,
    account_code: line.account_code,
    account_name: line.account_name,
    cost_center_id: line.cost_center_id,
    party_type: line.party_type,
    party_id: line.party_id,
    _party: line._party,
  }

  const newLines = allocation.value.documents
    .filter((doc) => (Number(allocation.value.amounts[doc.reference_id]) || 0) > 0)
    .map((doc) => ({
      ...createEmptyLine(),
      ...baseLine,
      amount: Number(allocation.value.amounts[doc.reference_id]),
      description: `${prefix} ${doc.number} - ${line.account_name}`,
      reference_type: doc.reference_type,
      reference_id: doc.reference_id,
      reference_label: `${isReceipt.value ? 'فاتورة' : 'فاتورة شراء'} ${doc.number}`,
    }))

  const onAccount = Number((lineAmount - total).toFixed(2))
  if (onAccount > 0.009) {
    newLines.push({
      ...createEmptyLine(),
      ...baseLine,
      amount: onAccount,
      description: `دفعة على الحساب - ${line.account_name}`,
    })
  }

  form.value.details.splice(index, 1, ...newLines)
  if (form.value.details.length > 1) {
    isMultiAccountMode.value = true
  }

  closeAllocation()
  toast.success('تم تخصيص السداد على الفواتير المحددة.')
}

const resetLineAccount = (index) => {
  if (allocation.value.index === index) {
    closeAllocation()
  }

  const line = form.value.details[index]
  if (line) {
    if (line.description === line._autoDescription) {
      line.description = ''
    }
    line._autoDescription = ''

    if (form.value.details.length === 1 && form.value.description === lastAutoDescription.value) {
      form.value.description = ''
      lastAutoDescription.value = ''
    }

    line.account_id = null
    line.account_code = ''
    line.account_name = ''
    line.party_type = null
    line.party_id = null
    line.reference_type = null
    line.reference_id = null
    line.reference_label = null
    line._party = null
  }
}

const addNewEmptyLine = () => {
  form.value.details.push(createEmptyLine())
}

const removeLine = (index) => {
  // حذف سطر يغيّر ترتيب الأسطر، فيُغلق لوح التخصيص حتى لا يُطبَّق على سطر آخر
  if (allocation.value.open) {
    closeAllocation()
  }

  if (form.value.details.length > 1) {
    form.value.details.splice(index, 1)
  } else {
    form.value.details = [createEmptyLine()]
    lastAutoDescription.value = ''
  }
}

const handleSingleCostCenterChange = () => {
  if (!isCostCenterKeyNav.value) {
    focusInput('payee-name')
  }
}

const handleSingleCostCenterEnter = () => {
  isCostCenterKeyNav.value = false
  focusInput('payee-name')
}

const handleLineDescEnter = (index) => {
  const nextIndex = index + 1
  if (nextIndex < form.value.details.length) {
    const nextLine = form.value.details[nextIndex]
    focusInput(nextLine.account_id ? `amount-${nextIndex}` : `account-search-${nextIndex}`)
  } else {
    focusInput('payee-name')
  }
}

const handleCtrlEnter = () => {
  if (props.isSaving || computedTotalAmount.value <= 0 || isBalanceInsufficient.value) return
  handleSubmit(!isPostedEdit.value)
}

const focusInput = (elementId) => {
  const el = document.getElementById(elementId)
  if (el) {
    const target =
      el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'BUTTON'
        ? el
        : el.querySelector('input, select, button')
    if (target) {
      target.focus()
      if (typeof target.select === 'function') {
        target.select()
      }
    }
  }
}

const handleSubmit = (postAfterSave = false) => {
  if (props.fiscalYearError) {
    return toast.error('لا يمكن الحفظ: ' + props.fiscalYearError)
  }
  if (!form.value.date) return toast.error('تاريخ السند مطلوب.')

  const isBank = paymentMethodType.value === 'bank'
  if (!isBank && !form.value.box_id) {
    return toast.error('الرجاء اختيار الخزينة.')
  }
  if (isBank && !form.value.bank_account_id) {
    return toast.error('الرجاء اختيار الحساب البنكي.')
  }

  if (isBalanceInsufficient.value) {
    return toast.error(
      `رصيد ${selectedTreasuryName.value} غير كافٍ للصرف. الرصيد المتاح: ${formatCurrency(effectiveAvailableBalance.value)}`,
    )
  }

  const unassignedLine = form.value.details.some((l) => !l.account_id || Number(l.amount) <= 0)
  if (unassignedLine) {
    return toast.error(
      isMultiAccountMode.value
        ? 'يرجى التأكد من اختيار الحساب وكتابة مبلغ صحيح لكل سطر.'
        : 'يرجى اختيار الحساب المقابل وإدخال مبلغ صحيح.',
    )
  }

  if (computedTotalAmount.value <= 0) {
    return toast.error('إجمالي السند يجب أن يكون أكبر من الصفر.')
  }

  if (!form.value.payee_name || !form.value.payee_name.trim()) {
    return toast.error(`الرجاء كتابة اسم ${isReceipt.value ? 'الدافع' : 'المستفيد'}.`)
  }
  if (!form.value.description || !form.value.description.trim()) {
    return toast.error('الرجاء كتابة البيان العام للسند.')
  }

  const selectedCurrency =
    props.currencies.find((c) => c.id === form.value.currency_id) || props.currencies[0]
  const exchangeRate = selectedCurrency?.exchange_rate || 1

  const cleanDetails = form.value.details.map((line) => ({
    account_id: line.account_id,
    cost_center_id: line.cost_center_id || null,
    amount: Number(line.amount),
    description: line.description || null,
    party_type: line.party_type || null,
    party_id: line.party_id ? String(line.party_id) : null,
    reference_type: line.reference_type || null,
    reference_id: line.reference_id ? Number(line.reference_id) : null,
  }))

  const payload = {
    type: props.type,
    branch_id: form.value.branch_id || null,
    date: form.value.date,
    payee_name: form.value.payee_name.trim(),
    description: form.value.description.trim(),
    box_id: isBank ? null : form.value.box_id || null,
    bank_account_id: isBank ? form.value.bank_account_id || null : null,
    bank_ref_number: isBank ? form.value.bank_ref_number || null : null,
    currency_id: form.value.currency_id || selectedCurrency?.id,
    exchange_rate: exchangeRate,
    amount: computedTotalAmount.value,
    details: cleanDetails,
    post_after_save: postAfterSave,
  }

  emit('submit', payload)
}
</script>

<style scoped>
/* توحيد ارتفاع وحواف جميع حقول الإدخال والقوائم المنسدلة داخل البطاقات (40px) */
.voucher-card :deep(input),
.voucher-card :deep(.p-dropdown),
.voucher-card :deep([data-pc-name='dropdown']),
.voucher-card :deep([data-pc-section='root']) {
  height: 40px !important;
  min-height: 40px !important;
  border-radius: 0.5rem !important;
  box-sizing: border-box !important;
}

.voucher-card :deep(input) {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  font-size: 0.75rem !important;
  font-weight: 700 !important;
}

.voucher-card :deep(input[type='date']) {
  color-scheme: inherit;
}

.voucher-card :deep(.p-dropdown),
.voucher-card :deep([data-pc-name='dropdown']) {
  display: inline-flex !important;
  align-items: center !important;
}

.voucher-card :deep(.p-dropdown-label),
.voucher-card :deep([data-pc-section='input']) {
  font-size: 0.75rem !important;
  font-weight: 700 !important;
  display: flex !important;
  align-items: center !important;
}

/* توحيد ارتفاع وشكل حقل البحث في وضع الحساب الواحد مع بقية الحقول (40px) */
.single-account-search :deep(input) {
  background-color: rgb(var(--color-surface-section)) !important;
  border-color: rgb(var(--color-surface-border)) !important;
  color: rgb(var(--color-text-primary)) !important;
  height: 40px !important;
  min-height: 40px !important;
  border-radius: 0.5rem !important;
  font-size: 0.75rem !important;
  font-weight: 700 !important;
  box-sizing: border-box !important;
}

.single-account-search :deep(input:focus) {
  border-color: rgb(var(--color-primary)) !important;
  box-shadow: 0 0 0 2px rgba(var(--primary-rgb), 0.2) !important;
}

/* توحيد خلفية وإطار حقل البحث الداخلي في جدول تعدد الحسابات */
.voucher-account-search :deep(input) {
  background-color: rgb(var(--color-surface-card)) !important;
  border-color: rgba(var(--primary-rgb), 0.45) !important;
  color: rgb(var(--color-text-primary)) !important;
  height: 40px !important;
  border-radius: 0.75rem !important;
  font-weight: 700 !important;
}

.voucher-account-search :deep(input:focus) {
  border-color: rgb(var(--color-primary)) !important;
  box-shadow: 0 0 0 3px rgba(var(--primary-rgb), 0.25) !important;
}
</style>
