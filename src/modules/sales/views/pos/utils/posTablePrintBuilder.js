// src/modules/sales/views/pos/utils/posTablePrintBuilder.js
import { formatCurrency } from '@/utils/formatters'
import {
  escapeHtml,
  formatShiftDateTime,
  formatShiftQty,
} from '@/modules/sales/views/shifts/utils/shiftReportPrintBuilder'

/**
 * بناء بون المطبخ الحراري 80mm (يعرض فقط الأصناف المضافة حديثاً بكميات واضحة بدون أسعار)
 */
export function buildKitchenTicketHtml({
  tableName,
  section,
  invoiceNumber,
  action = 'opened',
  cashierName,
  items = [],
  notes = '',
}) {
  const isAppend = action === 'appended'
  const badgeText = isAppend ? 'إضافة جديدة على الطاولة (+)' : 'طلب طاولة جديد'

  const itemsHtml = (items || [])
    .map((item) => {
      const unitText = item.unit_name ? ` (${item.unit_name})` : ''
      const noteHtml = item.notes
        ? `<div class="item-note">ملاحظة: ${escapeHtml(item.notes)}</div>`
        : ''
      return `
        <tr>
          <td class="qty-cell">${escapeHtml(formatShiftQty(item.quantity))}×</td>
          <td class="name-cell">
            <div class="item-name">${escapeHtml(item.product_name)}${escapeHtml(unitText)}</div>
            ${noteHtml}
          </td>
        </tr>
      `
    })
    .join('')

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>بون مطبخ - ${escapeHtml(tableName || 'طاولة')}</title>
  <style>
    @page { size: 80mm auto; margin: 0; }
    * { box-sizing: border-box; font-family: Tahoma, Arial, sans-serif; color: #000; }
    body { margin: 0; padding: 3mm 3.5mm 10mm; width: 80mm; background: #fff; font-size: 12px; }
    .banner { background: #000; color: #fff !important; text-align: center; padding: 6px 4px; font-weight: 800; }
    .banner-table { font-size: 18px; color: #fff !important; }
    .banner-sub { font-size: 11px; color: #fff !important; margin-top: 2px; }
    .meta { margin: 6px 0; font-size: 10.5px; border-bottom: 1.5px solid #000; padding-bottom: 5px; }
    .kv { display: flex; justify-content: space-between; padding: 1px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 4px; }
    td { padding: 5px 3px; border-bottom: 1px dashed #000; vertical-align: top; }
    .qty-cell { width: 42px; font-family: monospace; font-size: 16px; font-weight: 900; text-align: center; direction: ltr; }
    .item-name { font-size: 13px; font-weight: 800; line-height: 1.35; }
    .item-note { font-size: 10.5px; font-weight: 700; margin-top: 2px; }
    .order-notes { border: 1.5px dashed #000; padding: 5px 6px; margin-top: 8px; font-size: 11px; font-weight: 700; }
    .ts { text-align: center; font-family: monospace; font-size: 10px; margin-top: 10px; }
    @media print { html, body { width: 80mm; margin: 0; padding: 2mm 3mm 8mm; } }
  </style>
</head>
<body>
  <div class="banner">
    <div class="banner-table">${escapeHtml(tableName || 'طاولة')}</div>
    <div class="banner-sub">${escapeHtml(badgeText)}${section ? ` · ${escapeHtml(section)}` : ''}</div>
  </div>

  <div class="meta">
    ${invoiceNumber ? `<div class="kv"><span>رقم الطلب:</span><strong style="font-family:monospace">${escapeHtml(invoiceNumber)}</strong></div>` : ''}
    ${cashierName ? `<div class="kv"><span>الكاشير:</span><strong>${escapeHtml(cashierName)}</strong></div>` : ''}
    <div class="kv"><span>الوقت:</span><span style="font-family:monospace">${escapeHtml(formatShiftDateTime(new Date().toISOString()))}</span></div>
  </div>

  <table>
    <tbody>${itemsHtml}</tbody>
  </table>

  ${notes ? `<div class="order-notes">ملاحظات الطلب: ${escapeHtml(notes)}</div>` : ''}

  <div class="ts">*** بون تحضير للمطبخ ***</div>
  <script>
    window.onload = function () { window.focus(); window.print(); };
  </script>
</body>
</html>`
}

/**
 * بناء فاتورة مبدئية (شيك طاولة) حرارية 80mm لعرض الحساب للزبون قبل التحصيل
 */
export function buildTablePreCheckHtml({
  companyName,
  tableName,
  section,
  invoiceNumber,
  cashierName,
  customerName,
  items = [],
  subtotal = 0,
  discountAmount = 0,
  serviceCharge = 0,
  deliveryFee = 0,
  vatAmount = 0,
  grandTotal = 0,
  notes = '',
}) {
  const rowsHtml = (items || [])
    .map(
      (item) => `
      <tr>
        <td class="bold">${escapeHtml(item.product_name)}</td>
        <td class="center num">${escapeHtml(formatShiftQty(item.quantity))}</td>
        <td class="num">${escapeHtml(formatCurrency(item.total_amount ?? Number(item.quantity) * Number(item.unit_price)))}</td>
      </tr>
    `,
    )
    .join('')

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>فاتورة مبدئية - ${escapeHtml(tableName || 'طاولة')}</title>
  <style>
    @page { size: 80mm auto; margin: 0; }
    * { box-sizing: border-box; font-family: Tahoma, Arial, sans-serif; color: #000; }
    body { margin: 0; padding: 3mm 3.5mm 10mm; width: 80mm; background: #fff; font-size: 11px; line-height: 1.35; }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .shop { font-size: 14px; font-weight: 800; }
    .tag { display: inline-block; border: 1.5px solid #000; padding: 2px 8px; margin-top: 4px; font-weight: 800; font-size: 11px; }
    .sep-solid { border-top: 1.5px solid #000; margin: 6px 0; }
    .kv { display: flex; justify-content: space-between; padding: 1.5px 0; gap: 6px; }
    .num { font-family: monospace; direction: ltr; text-align: left; white-space: nowrap; }
    table { width: 100%; border-collapse: collapse; margin: 4px 0; font-size: 10.5px; }
    th, td { padding: 3px 2px; border-bottom: 1px dashed #000; }
    th { text-align: right; border-bottom: 1.5px solid #000; font-weight: 800; font-size: 10px; }
    .grand { border: 1.5px solid #000; padding: 5px 6px; margin-top: 6px; display: flex; justify-content: space-between; font-size: 13px; font-weight: 900; }
    .notes { border: 1px dashed #000; padding: 4px 6px; margin-top: 6px; font-size: 10px; }
    .foot { text-align: center; font-size: 10px; margin-top: 10px; font-weight: 700; }
    @media print { html, body { width: 80mm; margin: 0; padding: 2mm 3mm 8mm; } }
  </style>
</head>
<body>
  <div class="center">
    <div class="shop">${escapeHtml(companyName || 'المطعم')}</div>
    <div class="tag">فاتورة مبدئية (شيك طاولة)</div>
  </div>

  <div class="sep-solid"></div>

  <div class="kv"><span>الطاولة:</span><strong style="font-size:13px">${escapeHtml(tableName || '---')}${section ? ` (${escapeHtml(section)})` : ''}</strong></div>
  ${invoiceNumber ? `<div class="kv"><span>الطلب:</span><span class="num bold">${escapeHtml(invoiceNumber)}</span></div>` : ''}
  ${customerName ? `<div class="kv"><span>العميل:</span><span class="bold">${escapeHtml(customerName)}</span></div>` : ''}
  ${cashierName ? `<div class="kv"><span>الكاشير:</span><span>${escapeHtml(cashierName)}</span></div>` : ''}
  <div class="kv"><span>التاريخ:</span><span class="num">${escapeHtml(formatShiftDateTime(new Date().toISOString()))}</span></div>

  <div class="sep-solid"></div>

  <table>
    <thead>
      <tr>
        <th>الصنف</th>
        <th class="center">العدد</th>
        <th class="num">الإجمالي</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div class="kv"><span>المجموع الفرعي:</span><span class="num">${escapeHtml(formatCurrency(subtotal))}</span></div>
  ${Number(discountAmount) > 0 ? `<div class="kv"><span>الخصم:</span><span class="num">-${escapeHtml(formatCurrency(discountAmount))}</span></div>` : ''}
  ${Number(serviceCharge) > 0 ? `<div class="kv"><span>رسوم الخدمة:</span><span class="num">+${escapeHtml(formatCurrency(serviceCharge))}</span></div>` : ''}
  ${Number(deliveryFee) > 0 ? `<div class="kv"><span>التوصيل:</span><span class="num">+${escapeHtml(formatCurrency(deliveryFee))}</span></div>` : ''}
  ${Number(vatAmount) > 0 ? `<div class="kv"><span>الضريبة:</span><span class="num">+${escapeHtml(formatCurrency(vatAmount))}</span></div>` : ''}

  <div class="grand">
    <span>المطلوب للسداد</span>
    <span class="num">${escapeHtml(formatCurrency(grandTotal))}</span>
  </div>

  ${notes ? `<div class="notes"><strong>ملاحظات:</strong> ${escapeHtml(notes)}</div>` : ''}

  <div class="foot">شكراً لزيارتكم — هذا الكشف للمراجعة قبل السداد</div>
  <script>
    window.onload = function () { window.focus(); window.print(); };
  </script>
</body>
</html>`
}

export function openThermalReceiptWindow(html) {
  const printWin = window.open('', '_blank', 'width=390,height=740')
  if (!printWin) {
    window.print()
    return
  }
  printWin.document.open()
  printWin.document.write(html)
  printWin.document.close()
}
