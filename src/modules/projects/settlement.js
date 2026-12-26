import { profitText } from './format'
import { formatCurrency } from '@/utils/formatters'

/**
 * سطور حساب نصيب المشرفين، من معاينة أو من تسوية محفوظة
 */
export function settlementRows(settlement) {
  const rows = [{ label: 'ربح المشروع في السنة', value: profitText(settlement.profit) }]

  settlement.prior_adjustment_details.forEach((item) => {
    rows.push({ label: `تعديل على ربح ${item.name}`, value: profitText(item.amount) })
  })
  if (settlement.loss_brought_forward > 0) {
    rows.push({
      label: 'ناقص خسارة سابقة',
      value: formatCurrency(settlement.loss_brought_forward),
    })
  }
  if (rows.length > 1) {
    rows.push({ label: 'الربح بعد ذلك', value: formatCurrency(settlement.base_amount) })
  }

  rows.push({
    label: `نصيب المشرفين ${settlement.supervisors_percent}%`,
    value: formatCurrency(settlement.supervisors_amount),
    strong: true,
  })
  settlement.lines.forEach((line) => {
    rows.push({ label: line.name, value: formatCurrency(line.amount), nested: true })
  })

  return rows
}
