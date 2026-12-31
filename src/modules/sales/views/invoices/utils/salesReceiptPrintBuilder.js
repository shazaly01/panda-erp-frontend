// src/modules/sales/views/invoices/utils/salesReceiptPrintBuilder.js
import { formatCurrency } from '@/utils/formatters'
import { pointsText } from '@/modules/loyalty/format'
import {
  escapeHtml,
  formatShiftDateTime,
  formatShiftQty,
} from '@/modules/sales/views/shifts/utils/shiftReportPrintBuilder'

const row = (label, value, classes = '') =>
  `<div class="kv ${classes}"><span>${escapeHtml(label)}</span><span class="num">${escapeHtml(value)}</span></div>`

const moneyRow = (label, amount, sign = '') =>
  Number(amount) > 0 ? row(label, `${sign}${formatCurrency(amount)}`) : ''

const itemHtml = (item) => {
  const gross = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0)
  const discount = Number(item.discount_amount) || 0
  return `
    <tr>
      <td>
        <div class="bold">${escapeHtml(item.product_name || '-')}</div>
        <div class="small">${escapeHtml(item.unit_name || '')} · ${escapeHtml(formatCurrency(item.unit_price || 0))}</div>
        ${item.loyalty_offer_name ? `<div class="small bold">عرض: ${escapeHtml(item.loyalty_offer_name)}</div>` : ''}
      </td>
      <td class="center num">${escapeHtml(formatShiftQty(item.quantity))}</td>
      <td class="num">
        ${discount > 0 ? `<s class="small">${escapeHtml(formatCurrency(gross))}</s><br />` : ''}
        ${escapeHtml(formatCurrency(item.total_amount ?? gross))}
      </td>
    </tr>`
}

const loyaltyHtml = (loyalty) => {
  if (!loyalty) return ''
  const lines = [
    loyalty.points_redeemed > 0 ? row('نقاط صُرفت', pointsText(loyalty.points_redeemed)) : '',
    loyalty.points_earned > 0
      ? row('نقاط كسبتها من الفاتورة', pointsText(loyalty.points_earned), 'bold')
      : '',
    // الرصيد وقت الطباعة، ولا يأتي في رابط الفاتورة العام
    loyalty.points_balance !== undefined
      ? row('رصيدك الآن', pointsText(loyalty.points_balance), 'bold')
      : '',
  ].join('')
  if (!lines) return ''
  const number = loyalty.member_number ? ` (عضو ${escapeHtml(loyalty.member_number)})` : ''
  return `<div class="box"><div class="center bold">نقاطك${number}</div>${lines}</div>`
}

/**
 * إيصال الفاتورة للطابعة الحرارية 80mm. يقرأ الفاتورة كما تأتي من SalesInvoiceResource
 */
export function buildSalesReceiptHtml(sale, companyName = '') {
  const customer = sale.customer_name_text || sale.partner?.name || sale.customer_name || ''
  const points = Number(sale.points_amount) || 0
  const offerSaving = (sale.items || [])
    .filter((item) => item.loyalty_offer_id)
    .reduce((sum, item) => sum + (Number(item.discount_amount) || 0), 0)

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>فاتورة ${escapeHtml(sale.invoice_number || '')}</title>
  <style>
    @page { size: 80mm auto; margin: 0; }
    * { box-sizing: border-box; font-family: Tahoma, Arial, sans-serif; color: #000; }
    body { margin: 0; padding: 3mm 3.5mm 10mm; width: 80mm; background: #fff; font-size: 11px; line-height: 1.4; }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .small { font-size: 9.5px; }
    .shop { font-size: 15px; font-weight: 800; }
    .sep { border-top: 1.5px solid #000; margin: 6px 0; }
    .kv { display: flex; justify-content: space-between; padding: 1.5px 0; gap: 6px; }
    .num { font-family: monospace; direction: ltr; text-align: left; white-space: nowrap; }
    .kv .num { unicode-bidi: plaintext; }
    table { width: 100%; border-collapse: collapse; margin: 4px 0; font-size: 10.5px; }
    th, td { padding: 3px 2px; border-bottom: 1px dashed #000; vertical-align: top; }
    th { text-align: right; border-bottom: 1.5px solid #000; font-size: 10px; }
    .grand { border: 1.5px solid #000; padding: 5px 6px; margin: 6px 0; display: flex; justify-content: space-between; font-size: 14px; font-weight: 900; }
    .box { border: 1px dashed #000; padding: 5px 6px; margin-top: 8px; }
    .foot { text-align: center; margin-top: 10px; font-weight: 700; }
    @media print { html, body { width: 80mm; margin: 0; padding: 2mm 3mm 8mm; } }
  </style>
</head>
<body>
  <div class="center">
    ${companyName ? `<div class="shop">${escapeHtml(companyName)}</div>` : ''}
    <div class="bold">فاتورة مبيعات</div>
  </div>
  <div class="sep"></div>
  ${row('رقم الفاتورة', sale.invoice_number || `#${sale.id}`, 'bold')}
  ${row('التاريخ', formatShiftDateTime(sale.created_at || sale.invoice_date))}
  ${customer ? row('العميل', customer) : ''}
  ${sale.table_label ? row('الطاولة', sale.table_label) : ''}
  ${sale.creator?.name ? row('الكاشير', sale.creator.name) : ''}

  <table>
    <thead><tr><th>الصنف</th><th class="center">العدد</th><th class="num">الإجمالي</th></tr></thead>
    <tbody>${(sale.items || []).map(itemHtml).join('')}</tbody>
  </table>

  ${moneyRow('خصم الفاتورة', sale.discount_amount, '-')}
  ${moneyRow('الضريبة', sale.vat_amount, '+')}
  ${moneyRow('رسوم الخدمة', sale.service_charge, '+')}
  ${moneyRow('التوصيل', sale.delivery_fee, '+')}
  <div class="grand"><span>الإجمالي</span><span class="num">${escapeHtml(formatCurrency(sale.total_amount || 0))}</span></div>
  ${moneyRow('مدفوع نقداً', sale.cash_amount)}
  ${moneyRow('مدفوع بنكياً', sale.bank_amount)}
  ${moneyRow('مدفوع بالنقاط', points)}
  ${moneyRow('المتبقي على العميل', sale.remaining_amount)}
  ${offerSaving > 0 ? row('وفّرت من العروض', formatCurrency(offerSaving), 'bold') : ''}

  ${loyaltyHtml(sale.loyalty)}
  ${sale.notes ? `<div class="box">ملاحظات: ${escapeHtml(sale.notes)}</div>` : ''}
  <div class="foot">شكراً لزيارتكم</div>
  <script>
    window.onload = function () { window.focus(); window.print(); };
  </script>
</body>
</html>`
}
