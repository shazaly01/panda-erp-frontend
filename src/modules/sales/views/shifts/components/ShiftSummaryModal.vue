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
        class="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh] animate-scale-in"
      >
        <!-- شريط التحكم العلوي (خارج كادر التقرير المخصص للقطة الشاشة) -->
        <div
          class="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between border-b border-slate-800 shrink-0"
        >
          <div class="flex items-center gap-2">
            <span
              class="w-2.5 h-2.5 rounded-full"
              :class="isClosed ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'"
            ></span>
            <h2 class="text-xs sm:text-sm font-black tracking-wide text-slate-100">
              معاينة تقرير الوردية (Z-Report)
            </h2>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
              title="طباعة ملخص الوردية"
              @click="printShiftReport"
            >
              <PrinterIcon class="w-3.5 h-3.5" />
              <span class="hidden sm:inline">طباعة</span>
            </button>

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

        <!-- شريط إرشادي للقطة الشاشة -->
        <div
          class="bg-amber-50 border-b border-amber-200/80 px-4 py-1 text-[11px] text-amber-800 flex items-center justify-between font-semibold shrink-0"
        >
          <span
            >💡 يمكنك أخذ لقطة شاشة (Screenshot) لتقرير الوردية بالأسفل ومشاركتها أو طباعتها
            مباشرة.</span
          >
          <span class="text-[10px] text-amber-700 font-mono">Esc للإغلاق</span>
        </div>

        <!-- مساحة المعاينة -->
        <div class="p-3 sm:p-5 overflow-y-auto bg-slate-100 flex justify-center flex-1">
          <div
            id="shift-zreport-target"
            class="bg-white rounded-lg border border-slate-300 p-4 sm:p-5 shadow-sm w-full max-w-[14.8cm] text-slate-800 space-y-3.5 font-sans"
          >
            <!-- 1. الترويسة الرسمية -->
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
                    {{
                      isClosed
                        ? 'تقرير إقفال ومطابقة وردية (Z-Report)'
                        : 'ملخص حي لوردية مفتوحة (X-Report)'
                    }}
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

            <!-- 2. بيانات نقطة البيع والكاشير والأوقات -->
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
                  <strong class="text-slate-900">{{ shift.user?.name || '---' }}</strong>
                </div>
                <div v-if="isClosed">
                  <span class="text-slate-400 font-bold">أُغلقت بواسطة: </span>
                  <strong class="text-slate-900">{{
                    shift.closed_by?.name || shift.user?.name || '---'
                  }}</strong>
                </div>
                <div>
                  <span class="text-slate-400 font-bold">وقت الفتح: </span>
                  <strong class="font-mono text-slate-700">{{
                    formatDateTime(shift.opened_at)
                  }}</strong>
                </div>
                <div v-if="isClosed">
                  <span class="text-slate-400 font-bold">وقت الإغلاق: </span>
                  <strong class="font-mono text-slate-700">{{
                    formatDateTime(shift.closed_at)
                  }}</strong>
                </div>
              </div>
            </div>

            <!-- مؤشر تحميل قراءة حية للوردية المفتوحة -->
            <div
              v-if="loadingLive"
              class="py-6 text-center text-xs text-slate-500 font-bold flex items-center justify-center gap-2"
            >
              <ArrowPathIcon class="w-4 h-4 animate-spin text-orange-500" />
              <span>جاري تحديث المجاميع الحية للوردية...</span>
            </div>

            <template v-else>
              <!-- 3. جدول الملخص المالي للوردية -->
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
                  </tbody>
                </table>
              </div>

              <!-- 4. صندوق مطابقة درج الكاشير والفارق -->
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
                    <span class="font-bold text-slate-600">النقد الفعلي المعدود عند الإقفال:</span>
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
                      {{ formatSignedDifference(summaryValues.difference) }}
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

              <!-- 5. الملاحظات إن وجدت -->
              <div
                v-if="shift.notes"
                class="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px]"
              >
                <span class="font-bold text-slate-500 block mb-0.5">ملاحظات الوردية:</span>
                <p class="text-slate-700 leading-relaxed whitespace-pre-line">{{ shift.notes }}</p>
              </div>

              <!-- 6. التوقيعات -->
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
            </template>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { ArrowPathIcon, PrinterIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/authStore'
import posShiftService from '@/modules/sales/services/posShift.service'
import { formatCurrency } from '@/utils/formatters'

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

const liveTotals = ref(null)
const loadingLive = ref(false)

const isClosed = computed(() => props.shift?.status === 'closed')

const activeTotals = computed(() => props.reconcileData || liveTotals.value || null)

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

const formatSignedDifference = (val) => {
  const num = Number(val) || 0
  if (num > 0) return `+${formatCurrency(num)}`
  if (num < 0) return `-${formatCurrency(Math.abs(num))}`
  return formatCurrency(0)
}

const formatDateTime = (isoString) => {
  if (!isoString) return '---'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return date.toLocaleString('ar-EG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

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

watch([() => props.modelValue, () => props.shift?.id], () => {
  fetchLiveReconcileIfNeeded()
})

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"')

const printShiftReport = () => {
  const s = props.shift
  if (!s) return

  const vals = summaryValues.value
  const printWin = window.open('', '_blank', 'width=760,height=900')
  if (!printWin) {
    window.print()
    return
  }

  const diffColor = vals.difference === 0 ? '#047857' : vals.difference > 0 ? '#1d4ed8' : '#be123c'

  const html = `<!DOCTYPE html>
  <html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <title>تقرير الوردية - ${escapeHtml(s.shift_number || s.id)}</title>
    <style>
      * { box-sizing: border-box; font-family: Tahoma, Arial, sans-serif; }
      body { margin: 0; padding: 18px; color: #0f172a; background: #fff; font-size: 12px; }
      .card { max-width: 540px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; }
      .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f97316; padding-bottom: 10px; margin-bottom: 12px; }
      .title { font-size: 16px; font-weight: 800; margin: 0; }
      .sub { font-size: 11px; color: #c2410c; margin-top: 3px; font-weight: 700; }
      .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-right: 4px solid #f97316; border-radius: 6px; padding: 10px; margin-bottom: 12px; font-size: 11px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
      th, td { border: 1px solid #cbd5e1; padding: 7px 9px; }
      th { background: #f1f5f9; text-align: right; font-weight: 800; }
      .num { text-align: left; font-family: monospace; font-weight: 700; direction: ltr; }
      .box { border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; padding: 10px; margin-bottom: 12px; }
      .row { display: flex; justify-content: space-between; padding: 4px 0; }
      .diff { border-top: 1px dashed #cbd5e1; margin-top: 6px; padding-top: 8px; font-weight: 800; color: ${diffColor}; }
      .notes { border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; margin-bottom: 14px; font-size: 11px; }
      .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; text-align: center; margin-top: 22px; font-size: 11px; }
      .line { border-bottom: 1px dashed #94a3b8; width: 120px; margin: 22px auto 0; }
      @media print { body { padding: 0; } .card { border: none; max-width: 100%; } }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="header">
        <div>
          <h1 class="title">${escapeHtml(companyName || 'تقرير وردية نقطة البيع')}</h1>
          <div class="sub">${isClosed.value ? 'تقرير إقفال ومطابقة وردية (Z-Report)' : 'ملخص حي لوردية مفتوحة (X-Report)'}</div>
        </div>
        <div style="text-align:left; font-family:monospace; font-weight:800;">
          <div>${escapeHtml(s.shift_number || `#${s.id}`)}</div>
          <div style="font-size:11px; font-family:Tahoma; color:#475569;">${isClosed.value ? 'مغلقة' : 'مفتوحة'}</div>
        </div>
      </div>
  
      <div class="meta">
        <div>نقطة البيع: <strong>${escapeHtml(s.terminal?.name || '---')}</strong></div>
        <div>المستودع: <strong>${escapeHtml(s.warehouse?.name || '---')}</strong></div>
        <div>الكاشير: <strong>${escapeHtml(s.user?.name || '---')}</strong></div>
        ${isClosed.value ? `<div>أُغلقت بواسطة: <strong>${escapeHtml(s.closed_by?.name || s.user?.name || '---')}</strong></div>` : '<div></div>'}
        <div>وقت الفتح: <strong>${escapeHtml(formatDateTime(s.opened_at))}</strong></div>
        ${isClosed.value ? `<div>وقت الإغلاق: <strong>${escapeHtml(formatDateTime(s.closed_at))}</strong></div>` : '<div></div>'}
      </div>
  
      <table>
        <thead>
          <tr>
            <th>البند المالي</th>
            <th class="num">المبلغ</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>العهدة الافتتاحية بالدرج</td><td class="num">${escapeHtml(formatCurrency(vals.openingCash))}</td></tr>
          <tr><td>إجمالي المبيعات المؤكدة</td><td class="num">${escapeHtml(formatCurrency(vals.totalSales))}</td></tr>
          <tr><td>إجمالي المرتجعات المؤكدة</td><td class="num">${escapeHtml(formatCurrency(vals.totalReturns))}</td></tr>
          <tr><td>صافي المقبوضات النقدية</td><td class="num">${escapeHtml(formatCurrency(vals.netCash))}</td></tr>
          <tr><td>صافي الشبكة والتحويل البنكي</td><td class="num">${escapeHtml(formatCurrency(vals.netCard))}</td></tr>
        </tbody>
      </table>
  
      <div class="box">
        <div class="row"><span>النقد المتوقع بالدرج:</span><span class="num">${escapeHtml(formatCurrency(vals.expectedCash))}</span></div>
        ${
          isClosed.value
            ? `<div class="row"><span>النقد الفعلي المعدود:</span><span class="num">${escapeHtml(formatCurrency(vals.actualCash))}</span></div>
               <div class="row diff"><span>${escapeHtml(differenceLabel.value)}</span><span class="num">${escapeHtml(formatSignedDifference(vals.difference))}</span></div>`
            : ''
        }
      </div>
  
      ${s.notes ? `<div class="notes"><strong>ملاحظات:</strong><br/>${escapeHtml(s.notes)}</div>` : ''}
  
      <div class="sigs">
        <div>توقيع الكاشير<div class="line"></div></div>
        <div>توقيع المشرف / المراجع<div class="line"></div></div>
      </div>
    </div>
    <script>
      window.onload = function () { window.focus(); window.print(); };
    <\/script>
  </body>
  </html>`

  printWin.document.open()
  printWin.document.write(html)
  printWin.document.close()
}

const closeModal = () => {
  emit('update:modelValue', false)
}

const handleKeydown = (e) => {
  if (e.key === 'Escape' && props.modelValue) {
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
