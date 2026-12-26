import { formatCurrency } from '@/utils/formatters'

const amountText = (amount) =>
  amount < 0 ? `خسارة ${formatCurrency(-amount)}` : formatCurrency(amount)

// نسب التوزيع سطراً سطراً، والباقي للمساهمين
export function policyRows(policy) {
  const used = policy.lines.reduce((sum, line) => sum + Math.round(line.percent * 100), 0)
  const rows = policy.lines.map((line) => ({ label: line.name, value: `${line.percent}%` }))
  const rest = (10000 - used) / 100

  rows.push({
    label:
      policy.members_percent === 100
        ? 'الباقي للمساهمين'
        : `الباقي، يُوزع منه على المساهمين ${policy.members_percent}%`,
    value: `${rest}%`,
    strong: true,
  })
  return rows
}

// من ربح السنة إلى نصيب المساهمين
export function distributionRows(distribution) {
  const rows = [{ label: 'صافي ربح السنة', value: amountText(distribution.net_profit) }]

  distribution.prior_adjustment_details.forEach((item) => {
    rows.push({ label: `تعديل على ربح ${item.name}`, value: amountText(item.amount) })
  })
  if (distribution.deficit_brought_forward > 0) {
    rows.push({
      label: 'ناقص خسارة سابقة',
      value: formatCurrency(distribution.deficit_brought_forward),
    })
  }
  if (distribution.deficit_carried_forward > 0) {
    rows.push({
      label: 'خسارة تُرحّل للسنة القادمة',
      value: formatCurrency(distribution.deficit_carried_forward),
      strong: true,
    })
    return rows
  }

  rows.push({ label: 'الفائض', value: formatCurrency(distribution.surplus), strong: true })
  distribution.lines.forEach((line) => {
    rows.push({
      label: line.percent === null ? line.name : `${line.name} ${line.percent}%`,
      value: formatCurrency(line.amount),
      nested: true,
    })
  })
  rows.push({
    label: 'نصيب المساهمين',
    value: formatCurrency(distribution.members_amount),
    strong: true,
  })
  return rows
}
