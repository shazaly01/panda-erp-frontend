import { formatCurrency } from '@/utils/formatters'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })

// الكمية مع وحدتها، و«—» لما لا قيمة له
export function quantityText(quantity, unitName = '') {
  if (quantity === null || quantity === undefined) return '—'
  return `${number.format(quantity)} ${unitName || ''}`.trim()
}

// الصفر لا يحتاج أن يُقرأ في الجداول الكبيرة
export function usedText(quantity, unitName = '') {
  return quantity ? quantityText(quantity, unitName) : '—'
}

// العجز والوفر بكلمة لا بإشارة
export function varianceText(value, format = formatCurrency) {
  if (value === null || value === undefined) return 'لم يُجرد'
  if (value === 0) return 'مطابق'
  return value < 0 ? `عجز ${format(-value)}` : `وفر ${format(value)}`
}

export function varianceClass(value) {
  if (!value) return 'text-text-muted'
  return value < 0 ? 'text-danger' : 'text-success'
}

export function dateTimeText(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
