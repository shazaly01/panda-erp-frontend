// src/modules/sales/views/shifts/utils/shiftReportPrintBuilder.js
import { formatCurrency } from '@/utils/formatters'

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function formatShiftQty(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0'
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  }).format(num)
}

export function formatShiftDateTime(isoString) {
  if (!isoString) return '---'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return String(isoString)
  return date.toLocaleString('ar-EG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatSignedCurrency(val) {
  const num = Number(val) || 0
  if (num > 0) return `+${formatCurrency(num)}`
  if (num < 0) return `-${formatCurrency(Math.abs(num))}`
  return formatCurrency(0)
}

export function resolveCashierName(shift) {
  return shift?.user?.name || shift?.user?.full_name || shift?.user?.username || '---'
}

export function resolveClosedByName(shift) {
  return (
    shift?.closed_by?.name ||
    shift?.closed_by?.full_name ||
    shift?.closed_by?.username ||
    resolveCashierName(shift)
  )
}

function resolveReportSubtitle(reportType, isClosed) {
  if (reportType === 'categories') {
    return 'تقرير مبيعات الوردية حسب التصنيف (مختصر)'
  }
  if (reportType === 'detailed') {
    return 'تقرير مبيعات الوردية التفصيلي بالتصنيف والأصناف'
  }
  if (reportType === 'full') {
    return isClosed
      ? 'تقرير إقفال الوردية الشامل (Z-Report + التصنيفات والأصناف)'
      : 'تقرير الوردية الحي الشامل (X-Report + التصنيفات والأصناف)'
  }
  return isClosed ? 'تقرير إقفال ومطابقة وردية (Z-Report)' : 'ملخص حي لوردية مفتوحة (X-Report)'
}

function buildStandardReconciliationFooter(summary) {
  if (!summary) return ''

  const hasAdjustments =
    Number(summary.invoice_discounts_total) > 0 ||
    Number(summary.service_charge_total) > 0 ||
    Number(summary.delivery_fee_total) > 0 ||
    Number(summary.total_returns) > 0

  return `
    <div class="box">
      <div class="row">
        <span>إجمالي مبيعات الأصناف (${escapeHtml(summary.invoices_count || 0)} فاتورة):</span>
        <span class="num">${escapeHtml(formatCurrency(summary.items_total || 0))}</span>
      </div>
      ${
        Number(summary.invoice_discounts_total) > 0
          ? `<div class="row neg"><span>خصومات إضافية على الفواتير:</span><span class="num">-${escapeHtml(formatCurrency(summary.invoice_discounts_total))}</span></div>`
          : ''
      }
      ${
        Number(summary.service_charge_total) > 0
          ? `<div class="row"><span>رسوم الخدمة:</span><span class="num">+${escapeHtml(formatCurrency(summary.service_charge_total))}</span></div>`
          : ''
      }
      ${
        Number(summary.delivery_fee_total) > 0
          ? `<div class="row"><span>رسوم التوصيل:</span><span class="num">+${escapeHtml(formatCurrency(summary.delivery_fee_total))}</span></div>`
          : ''
      }
      ${
        hasAdjustments
          ? `<div class="row strong-top"><span>إجمالي المبيعات المؤكدة:</span><span class="num">${escapeHtml(formatCurrency(summary.gross_sales || 0))}</span></div>`
          : ''
      }
      ${
        Number(summary.total_returns) > 0
          ? `<div class="row neg"><span>إجمالي المرتجعات المؤكدة (${escapeHtml(summary.returns_count || 0)}):</span><span class="num">-${escapeHtml(formatCurrency(summary.total_returns))}</span></div>
             <div class="row strong-top"><span>صافي مبيعات الوردية:</span><span class="num">${escapeHtml(formatCurrency(summary.net_sales || 0))}</span></div>`
          : ''
      }
    </div>
  `
}

function buildStandardSummarySection({ isClosed, summaryValues, activeTotals, differenceLabel }) {
  const hasCardBreakdown =
    activeTotals &&
    activeTotals.card_only_sales !== undefined &&
    activeTotals.bank_transfer_sales !== undefined

  return `
    <div class="section-heading">الملخص المالي ومطابقة درج الكاشير</div>
    <table>
      <thead>
        <tr>
          <th>البند المالي</th>
          <th class="num">المبلغ</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>العهدة الافتتاحية بالدرج</td>
          <td class="num">${escapeHtml(formatCurrency(summaryValues.openingCash))}</td>
        </tr>
        <tr>
          <td>إجمالي المبيعات المؤكدة</td>
          <td class="num">${escapeHtml(formatCurrency(summaryValues.totalSales))}</td>
        </tr>
        <tr>
          <td>إجمالي المرتجعات المؤكدة</td>
          <td class="num">${escapeHtml(formatCurrency(summaryValues.totalReturns))}</td>
        </tr>
        <tr>
          <td>صافي المقبوضات النقدية</td>
          <td class="num">${escapeHtml(formatCurrency(summaryValues.netCash))}</td>
        </tr>
        <tr>
          <td>
            صافي الشبكة والتحويل البنكي
            ${
              hasCardBreakdown
                ? `<div class="sub-note">شبكة: ${escapeHtml(formatCurrency(activeTotals.card_only_sales))} · تحويل بنكي: ${escapeHtml(formatCurrency(activeTotals.bank_transfer_sales))}</div>`
                : ''
            }
          </td>
          <td class="num">${escapeHtml(formatCurrency(summaryValues.netCard))}</td>
        </tr>
        ${
          Number(activeTotals?.points_sales) > 0
            ? `<tr>
          <td>مدفوع بنقاط الولاء<div class="sub-note">ليس في الدرج ولا في البنك</div></td>
          <td class="num">${escapeHtml(formatCurrency(activeTotals.points_sales))}</td>
        </tr>`
            : ''
        }
      </tbody>
    </table>

    <div class="box">
      <div class="row">
        <span>النقد المتوقع بالدرج (العهدة + صافي النقدي):</span>
        <span class="num">${escapeHtml(formatCurrency(summaryValues.expectedCash))}</span>
      </div>
      ${
        isClosed
          ? `<div class="row">
               <span>النقد الفعلي المعدود عند الإقفال:</span>
               <span class="num">${escapeHtml(formatCurrency(summaryValues.actualCash))}</span>
             </div>
             <div class="row diff">
               <span>${escapeHtml(differenceLabel)}</span>
               <span class="num">${escapeHtml(formatSignedCurrency(summaryValues.difference))}</span>
             </div>`
          : ''
      }
    </div>
  `
}

function buildStandardCategoriesSection(breakdown, includeFooter = true) {
  const categories = breakdown?.categories || []
  const summary = breakdown?.summary || {}

  if (categories.length === 0) {
    return `
      <div class="section-heading">ملخص المبيعات حسب التصنيف</div>
      <div class="empty-box">لا توجد مبيعات مؤكدة مسجلة في هذه الوردية.</div>
    `
  }

  const rowsHtml = categories
    .map(
      (cat, index) => `
      <tr>
        <td class="center">${index + 1}</td>
        <td><strong>${escapeHtml(cat.category_name)}</strong></td>
        <td class="center num">${escapeHtml(cat.items_count)}</td>
        <td class="center num">${escapeHtml(formatShiftQty(cat.total_quantity))}</td>
        <td class="center num">${escapeHtml(cat.percentage)}%</td>
        <td class="num">${escapeHtml(formatCurrency(cat.total_amount))}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <div class="section-heading">ملخص المبيعات حسب التصنيف (${escapeHtml(categories.length)} تصنيف)</div>
    <table>
      <thead>
        <tr>
          <th class="center" style="width:28px">#</th>
          <th>التصنيف</th>
          <th class="center" style="width:62px">الأصناف</th>
          <th class="center" style="width:66px">الكمية</th>
          <th class="center" style="width:54px">النسبة</th>
          <th class="num" style="width:115px">الإجمالي</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
      <tfoot>
        <tr class="total-row">
          <td colspan="2">الإجمالي العام للتصنيفات</td>
          <td class="center num">${escapeHtml(summary.items_count || 0)}</td>
          <td class="center num">${escapeHtml(formatShiftQty(summary.total_quantity || 0))}</td>
          <td class="center num">100%</td>
          <td class="num">${escapeHtml(formatCurrency(summary.items_total || 0))}</td>
        </tr>
      </tfoot>
    </table>
    ${includeFooter ? buildStandardReconciliationFooter(summary) : ''}
  `
}

function buildStandardDetailedSection(breakdown) {
  const categories = breakdown?.categories || []
  const summary = breakdown?.summary || {}

  if (categories.length === 0) {
    return `
      <div class="section-heading">التفصيل حسب التصنيف والأصناف</div>
      <div class="empty-box">لا توجد مبيعات أصناف مؤكدة مسجلة في هذه الوردية.</div>
    `
  }

  const groupsHtml = categories
    .map((cat) => {
      const itemsRows = (cat.items || [])
        .map(
          (item, idx) => `
          <tr>
            <td class="center">${idx + 1}</td>
            <td>${escapeHtml(item.product_name)}</td>
            <td class="center">${escapeHtml(item.unit_name || '-')}</td>
            <td class="center num">${escapeHtml(formatShiftQty(item.quantity))}</td>
            <td class="num">${escapeHtml(formatCurrency(item.total_amount))}</td>
          </tr>
        `,
        )
        .join('')

      return `
        <div class="cat-group">
          <div class="cat-header">
            <div>
              <strong>${escapeHtml(cat.category_name)}</strong>
              <span class="cat-meta">(${escapeHtml(cat.items_count)} صنف · الكمية: ${escapeHtml(formatShiftQty(cat.total_quantity))} · ${escapeHtml(cat.percentage)}%)</span>
            </div>
            <div class="num">${escapeHtml(formatCurrency(cat.total_amount))}</div>
          </div>
          <table class="group-table">
            <thead>
              <tr>
                <th class="center" style="width:26px">#</th>
                <th>الصنف</th>
                <th class="center" style="width:65px">الوحدة</th>
                <th class="center" style="width:65px">الكمية</th>
                <th class="num" style="width:110px">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
            <tfoot>
              <tr class="subtotal-row">
                <td colspan="3">إجمالي تصنيف: ${escapeHtml(cat.category_name)}</td>
                <td class="center num">${escapeHtml(formatShiftQty(cat.total_quantity))}</td>
                <td class="num">${escapeHtml(formatCurrency(cat.total_amount))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      `
    })
    .join('')

  return `
    <div class="section-heading">التفصيل حسب التصنيف والأصناف (${escapeHtml(categories.length)} تصنيف · ${escapeHtml(summary.items_count || 0)} صنف)</div>
    ${groupsHtml}
    ${buildStandardReconciliationFooter(summary)}
  `
}

/**
 * بناء HTML للطباعة القياسية (A5 / مكتبية)
 */
export function buildStandardShiftReportHtml({
  shift,
  companyName,
  isClosed,
  summaryValues,
  activeTotals,
  differenceLabel,
  breakdown,
  reportType = 'summary',
}) {
  const diffColor =
    summaryValues.difference === 0
      ? '#047857'
      : summaryValues.difference > 0
        ? '#1d4ed8'
        : '#be123c'

  const cashierName = resolveCashierName(shift)
  const closedByName = resolveClosedByName(shift)
  const subtitle = resolveReportSubtitle(reportType, isClosed)

  let bodySections = ''
  if (reportType === 'summary') {
    bodySections = buildStandardSummarySection({
      isClosed,
      summaryValues,
      activeTotals,
      differenceLabel,
    })
  } else if (reportType === 'categories') {
    bodySections = buildStandardCategoriesSection(breakdown, true)
  } else if (reportType === 'detailed') {
    bodySections = buildStandardDetailedSection(breakdown)
  } else {
    bodySections = [
      buildStandardSummarySection({ isClosed, summaryValues, activeTotals, differenceLabel }),
      buildStandardCategoriesSection(breakdown, false),
      buildStandardDetailedSection(breakdown),
    ].join('')
  }

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(subtitle)} - ${escapeHtml(shift.shift_number || shift.id)}</title>
  <style>
    * { box-sizing: border-box; font-family: Tahoma, Arial, sans-serif; }
    body { margin: 0; padding: 16px; color: #0f172a; background: #fff; font-size: 12px; }
    .card { max-width: 580px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f97316; padding-bottom: 10px; margin-bottom: 12px; gap: 10px; }
    .title { font-size: 15px; font-weight: 800; margin: 0; }
    .sub { font-size: 11px; color: #c2410c; margin-top: 3px; font-weight: 700; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-right: 4px solid #f97316; border-radius: 6px; padding: 10px; margin-bottom: 12px; font-size: 11px; }
    .section-heading { font-size: 12px; font-weight: 800; color: #0f172a; margin: 12px 0 6px; padding-right: 6px; border-right: 3px solid #f97316; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 11px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; }
    th { background: #f1f5f9; text-align: right; font-weight: 800; }
    .center { text-align: center; }
    .num { text-align: left; font-family: monospace; font-weight: 700; direction: ltr; white-space: nowrap; }
    .sub-note { font-size: 10px; color: #475569; margin-top: 2px; font-weight: 400; }
    .cat-group { margin-bottom: 10px; page-break-inside: avoid; }
    .cat-header { display: flex; justify-content: space-between; align-items: center; background: #fff7ed; border: 1px solid #fdba74; border-bottom: none; border-radius: 6px 6px 0 0; padding: 6px 9px; font-size: 11px; color: #9a3412; }
    .cat-meta { font-size: 10px; color: #7c2d12; font-weight: 400; margin-right: 6px; }
    .group-table { margin-bottom: 0; }
    .subtotal-row td { background: #f8fafc; font-weight: 800; }
    .total-row td { background: #0f172a; color: #fff; font-weight: 800; }
    .box { border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; padding: 9px 10px; margin-bottom: 12px; font-size: 11px; page-break-inside: avoid; }
    .row { display: flex; justify-content: space-between; padding: 3px 0; gap: 8px; }
    .row.neg { color: #be123c; }
    .row.strong-top { border-top: 1px solid #cbd5e1; margin-top: 4px; padding-top: 6px; font-weight: 800; font-size: 12px; }
    .diff { border-top: 1px dashed #cbd5e1; margin-top: 6px; padding-top: 7px; font-weight: 800; color: ${diffColor}; }
    .empty-box { border: 1px dashed #cbd5e1; border-radius: 6px; padding: 14px; text-align: center; color: #64748b; margin-bottom: 12px; font-size: 11px; }
    .notes { border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; margin-bottom: 14px; font-size: 11px; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; text-align: center; margin-top: 20px; font-size: 11px; page-break-inside: avoid; }
    .line { border-bottom: 1px dashed #94a3b8; width: 120px; margin: 22px auto 0; }
    .printed-at { text-align: center; font-size: 10px; color: #64748b; margin-top: 14px; font-family: monospace; }
    @media print { body { padding: 0; } .card { border: none; max-width: 100%; padding: 4px; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <h1 class="title">${escapeHtml(companyName || 'تقرير وردية نقطة البيع')}</h1>
        <div class="sub">${escapeHtml(subtitle)}</div>
      </div>
      <div style="text-align:left; font-family:monospace; font-weight:800;">
        <div>${escapeHtml(shift.shift_number || `#${shift.id}`)}</div>
        <div style="font-size:11px; font-family:Tahoma; color:#475569;">${isClosed ? 'مغلقة' : 'مفتوحة'}</div>
      </div>
    </div>

    <div class="meta">
      <div>نقطة البيع: <strong>${escapeHtml(shift.terminal?.name || '---')}</strong></div>
      <div>المستودع: <strong>${escapeHtml(shift.warehouse?.name || '---')}</strong></div>
      <div>الكاشير: <strong>${escapeHtml(cashierName)}</strong></div>
      ${isClosed ? `<div>أُغلقت بواسطة: <strong>${escapeHtml(closedByName)}</strong></div>` : '<div></div>'}
      <div>وقت الفتح: <strong>${escapeHtml(formatShiftDateTime(shift.opened_at))}</strong></div>
      ${isClosed ? `<div>وقت الإغلاق: <strong>${escapeHtml(formatShiftDateTime(shift.closed_at))}</strong></div>` : '<div></div>'}
    </div>

    ${bodySections}

    ${shift.notes ? `<div class="notes"><strong>ملاحظات الوردية:</strong><br/>${escapeHtml(shift.notes)}</div>` : ''}

    <div class="sigs">
      <div>توقيع الكاشير<div class="line"></div></div>
      <div>توقيع المشرف / المراجع<div class="line"></div></div>
    </div>

    <div class="printed-at">تاريخ الطباعة: ${escapeHtml(formatShiftDateTime(new Date().toISOString()))}</div>
  </div>
  <script>
    window.onload = function () { window.focus(); window.print(); };
  </script>
</body>
</html>`
}

function buildThermalReconciliationBlock(summary) {
  if (!summary) return ''

  return `
    <div class="sep-solid"></div>
    <div class="kv"><span>إجمالي الأصناف (${escapeHtml(summary.invoices_count || 0)} فاتورة)</span><span class="num">${escapeHtml(formatCurrency(summary.items_total || 0))}</span></div>
    ${
      Number(summary.invoice_discounts_total) > 0
        ? `<div class="kv"><span>خصم الفواتير</span><span class="num">-${escapeHtml(formatCurrency(summary.invoice_discounts_total))}</span></div>`
        : ''
    }
    ${
      Number(summary.service_charge_total) > 0
        ? `<div class="kv"><span>رسوم الخدمة</span><span class="num">+${escapeHtml(formatCurrency(summary.service_charge_total))}</span></div>`
        : ''
    }
    ${
      Number(summary.delivery_fee_total) > 0
        ? `<div class="kv"><span>رسوم التوصيل</span><span class="num">+${escapeHtml(formatCurrency(summary.delivery_fee_total))}</span></div>`
        : ''
    }
    <div class="kv bold"><span>إجمالي المبيعات</span><span class="num">${escapeHtml(formatCurrency(summary.gross_sales || 0))}</span></div>
    ${
      Number(summary.total_returns) > 0
        ? `<div class="kv"><span>المرتجعات (${escapeHtml(summary.returns_count || 0)})</span><span class="num">-${escapeHtml(formatCurrency(summary.total_returns))}</span></div>
           <div class="kv bold grand"><span>صافي المبيعات</span><span class="num">${escapeHtml(formatCurrency(summary.net_sales || 0))}</span></div>`
        : ''
    }
  `
}

function buildThermalSummarySection({ isClosed, summaryValues, activeTotals, differenceLabel }) {
  const hasCardBreakdown =
    activeTotals &&
    activeTotals.card_only_sales !== undefined &&
    activeTotals.bank_transfer_sales !== undefined

  return `
    <div class="sec-title">الملخص المالي ومطابقة الدرج</div>
    <div class="kv"><span>العهدة الافتتاحية</span><span class="num">${escapeHtml(formatCurrency(summaryValues.openingCash))}</span></div>
    <div class="kv bold"><span>إجمالي المبيعات</span><span class="num">${escapeHtml(formatCurrency(summaryValues.totalSales))}</span></div>
    <div class="kv"><span>إجمالي المرتجعات</span><span class="num">${escapeHtml(formatCurrency(summaryValues.totalReturns))}</span></div>
    <div class="sep-dash"></div>
    <div class="kv bold"><span>صافي النقدي</span><span class="num">${escapeHtml(formatCurrency(summaryValues.netCash))}</span></div>
    <div class="kv bold"><span>صافي الشبكة/البنك</span><span class="num">${escapeHtml(formatCurrency(summaryValues.netCard))}</span></div>
    ${
      hasCardBreakdown
        ? `<div class="kv small"><span>- شبكة</span><span class="num">${escapeHtml(formatCurrency(activeTotals.card_only_sales))}</span></div>
           <div class="kv small"><span>- تحويل بنكي</span><span class="num">${escapeHtml(formatCurrency(activeTotals.bank_transfer_sales))}</span></div>`
        : ''
    }
    ${
      Number(activeTotals?.points_sales) > 0
        ? `<div class="kv"><span>مدفوع بنقاط الولاء</span><span class="num">${escapeHtml(formatCurrency(activeTotals.points_sales))}</span></div>`
        : ''
    }
    <div class="sep-solid"></div>
    <div class="kv bold"><span>النقد المتوقع بالدرج</span><span class="num">${escapeHtml(formatCurrency(summaryValues.expectedCash))}</span></div>
    ${
      isClosed
        ? `<div class="kv bold"><span>النقد الفعلي المعدود</span><span class="num">${escapeHtml(formatCurrency(summaryValues.actualCash))}</span></div>
           <div class="diff-box">
             <div>${escapeHtml(differenceLabel)}</div>
             <div class="num">${escapeHtml(formatSignedCurrency(summaryValues.difference))}</div>
           </div>`
        : ''
    }
  `
}

function buildThermalCategoriesSection(breakdown, includeFooter = true) {
  const categories = breakdown?.categories || []
  const summary = breakdown?.summary || {}

  if (categories.length === 0) {
    return `
      <div class="sec-title">ملخص التصنيفات</div>
      <div class="center small">لا توجد مبيعات مؤكدة في هذه الوردية</div>
    `
  }

  const rowsHtml = categories
    .map(
      (cat) => `
      <tr>
        <td class="bold">${escapeHtml(cat.category_name)}</td>
        <td class="center num">${escapeHtml(formatShiftQty(cat.total_quantity))}</td>
        <td class="num bold">${escapeHtml(formatCurrency(cat.total_amount))}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <div class="sec-title">ملخص المبيعات حسب التصنيف</div>
    <table>
      <thead>
        <tr>
          <th>التصنيف</th>
          <th class="center">الكمية</th>
          <th class="num">الإجمالي</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
      <tfoot>
        <tr class="tfoot-row">
          <td>الإجمالي (${escapeHtml(categories.length)})</td>
          <td class="center num">${escapeHtml(formatShiftQty(summary.total_quantity || 0))}</td>
          <td class="num">${escapeHtml(formatCurrency(summary.items_total || 0))}</td>
        </tr>
      </tfoot>
    </table>
    ${includeFooter ? buildThermalReconciliationBlock(summary) : ''}
  `
}

function buildThermalDetailedSection(breakdown) {
  const categories = breakdown?.categories || []
  const summary = breakdown?.summary || {}

  if (categories.length === 0) {
    return `
      <div class="sec-title">التفصيل بالتصنيف والأصناف</div>
      <div class="center small">لا توجد مبيعات أصناف مؤكدة في هذه الوردية</div>
    `
  }

  const groupsHtml = categories
    .map((cat) => {
      const itemsHtml = (cat.items || [])
        .map((item) => {
          const unitSuffix = item.unit_name ? ` (${item.unit_name})` : ''
          return `
            <tr>
              <td>${escapeHtml(item.product_name)}${escapeHtml(unitSuffix)}</td>
              <td class="center num">${escapeHtml(formatShiftQty(item.quantity))}</td>
              <td class="num">${escapeHtml(formatCurrency(item.total_amount))}</td>
            </tr>
          `
        })
        .join('')

      return `
        <div class="cat-band">
          <span>${escapeHtml(cat.category_name)}</span>
          <span class="num">${escapeHtml(formatShiftQty(cat.total_quantity))} | ${escapeHtml(formatCurrency(cat.total_amount))}</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>الصنف</th>
              <th class="center">العدد</th>
              <th class="num">الإجمالي</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>
      `
    })
    .join('')

  return `
    <div class="sec-title">تفصيل المبيعات بالتصنيف والأصناف</div>
    ${groupsHtml}
    ${buildThermalReconciliationBlock(summary)}
  `
}

/**
 * بناء HTML للطباعة الحرارية القياسية (80mm Thermal Receipt)
 */
export function buildThermalShiftReportHtml({
  shift,
  companyName,
  isClosed,
  summaryValues,
  activeTotals,
  differenceLabel,
  breakdown,
  reportType = 'summary',
}) {
  const cashierName = resolveCashierName(shift)
  const closedByName = resolveClosedByName(shift)
  const subtitle = resolveReportSubtitle(reportType, isClosed)

  let bodySections = ''
  if (reportType === 'summary') {
    bodySections = buildThermalSummarySection({
      isClosed,
      summaryValues,
      activeTotals,
      differenceLabel,
    })
  } else if (reportType === 'categories') {
    bodySections = buildThermalCategoriesSection(breakdown, true)
  } else if (reportType === 'detailed') {
    bodySections = buildThermalDetailedSection(breakdown)
  } else {
    bodySections = [
      buildThermalSummarySection({ isClosed, summaryValues, activeTotals, differenceLabel }),
      buildThermalCategoriesSection(breakdown, false),
      buildThermalDetailedSection(breakdown),
    ].join('')
  }

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>طباعة حرارية 80mm - ${escapeHtml(shift.shift_number || shift.id)}</title>
  <style>
    @page { size: 80mm auto; margin: 0; }
    * { box-sizing: border-box; font-family: Tahoma, Arial, sans-serif; color: #000; }
    body { margin: 0; padding: 3mm 3.5mm 10mm; width: 80mm; background: #fff; font-size: 11px; line-height: 1.35; }
    .receipt { width: 100%; }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .small { font-size: 10px; }
    .shop-name { font-size: 14px; font-weight: 800; margin: 0; }
    .report-sub { font-size: 11px; font-weight: 700; margin-top: 2px; }
    .shift-no { font-family: monospace; font-size: 12px; font-weight: 800; margin-top: 3px; }
    .sep-solid { border-top: 1.5px solid #000; margin: 6px 0; }
    .sep-dash { border-top: 1px dashed #000; margin: 5px 0; }
    .kv { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; padding: 1.5px 0; }
    .kv.grand { font-size: 12px; padding-top: 3px; }
    .num { font-family: monospace; direction: ltr; text-align: left; white-space: nowrap; }
    .sec-title { text-align: center; font-weight: 800; font-size: 11px; border-top: 1.5px solid #000; border-bottom: 1.5px solid #000; padding: 3px 0; margin: 8px 0 5px; }
    .cat-band { display: flex; justify-content: space-between; align-items: center; gap: 4px; background: #000; color: #fff !important; padding: 3px 5px; margin-top: 6px; font-size: 10.5px; font-weight: 800; }
    .cat-band span { color: #fff !important; }
    table { width: 100%; border-collapse: collapse; margin: 3px 0 5px; font-size: 10.5px; }
    th, td { padding: 2.5px 2px; border-bottom: 1px dashed #000; vertical-align: top; }
    th { text-align: right; font-weight: 800; border-bottom: 1px solid #000; font-size: 10px; }
    .tfoot-row td { border-top: 1.5px solid #000; border-bottom: 1.5px solid #000; font-weight: 800; padding: 3.5px 2px; }
    .diff-box { border: 1.5px solid #000; padding: 4px 6px; margin-top: 5px; display: flex; justify-content: space-between; align-items: center; font-weight: 800; font-size: 11px; }
    .notes { border: 1px dashed #000; padding: 4px 6px; margin-top: 6px; font-size: 10px; }
    .sigs { display: flex; justify-content: space-between; gap: 8px; margin-top: 14px; text-align: center; font-size: 10px; }
    .sig-col { flex: 1; }
    .sig-line { border-bottom: 1px dashed #000; margin-top: 18px; }
    .footer-ts { text-align: center; font-size: 9.5px; font-family: monospace; margin-top: 10px; }
    @media print {
      html, body { width: 80mm; margin: 0; padding: 2mm 3mm 8mm; }
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="center">
      <div class="shop-name">${escapeHtml(companyName || 'تقرير وردية نقطة البيع')}</div>
      <div class="report-sub">${escapeHtml(subtitle)}</div>
      <div class="shift-no">${escapeHtml(shift.shift_number || `#${shift.id}`)} (${isClosed ? 'مغلقة' : 'مفتوحة'})</div>
    </div>

    <div class="sep-solid"></div>

    <div class="kv"><span>نقطة البيع:</span><span class="bold">${escapeHtml(shift.terminal?.name || '---')}</span></div>
    <div class="kv"><span>المستودع:</span><span class="bold">${escapeHtml(shift.warehouse?.name || '---')}</span></div>
    <div class="kv"><span>الكاشير:</span><span class="bold">${escapeHtml(cashierName)}</span></div>
    ${isClosed ? `<div class="kv"><span>أُغلقت بواسطة:</span><span class="bold">${escapeHtml(closedByName)}</span></div>` : ''}
    <div class="kv small"><span>الفتح:</span><span class="num">${escapeHtml(formatShiftDateTime(shift.opened_at))}</span></div>
    ${isClosed ? `<div class="kv small"><span>الإغلاق:</span><span class="num">${escapeHtml(formatShiftDateTime(shift.closed_at))}</span></div>` : ''}

    ${bodySections}

    ${shift.notes ? `<div class="notes"><div class="bold">ملاحظات:</div><div>${escapeHtml(shift.notes)}</div></div>` : ''}

    <div class="sigs">
      <div class="sig-col">توقيع الكاشير<div class="sig-line"></div></div>
      <div class="sig-col">توقيع المشرف<div class="sig-line"></div></div>
    </div>

    <div class="footer-ts">${escapeHtml(formatShiftDateTime(new Date().toISOString()))}</div>
  </div>
  <script>
    window.onload = function () { window.focus(); window.print(); };
  </script>
</body>
</html>`
}

export function openShiftPrintWindow(html, format = 'standard') {
  const features = format === 'thermal' ? 'width=390,height=780' : 'width=780,height=920'
  const printWin = window.open('', '_blank', features)
  if (!printWin) {
    window.print()
    return
  }

  printWin.document.open()
  printWin.document.write(html)
  printWin.document.close()
}
