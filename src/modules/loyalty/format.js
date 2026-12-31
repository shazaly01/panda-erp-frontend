import { formatCurrency } from '@/utils/formatters'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

export const numberText = (value) => number.format(Number(value) || 0)

// «نقطة» لما فوق العشرة، كما تُقرأ بالعربية
export function pointsText(value) {
  const points = Math.round((Number(value) || 0) * 100) / 100
  const size = Math.abs(points)
  return `${number.format(points)} ${Number.isInteger(size) && size >= 3 && size <= 10 ? 'نقاط' : 'نقطة'}`
}

export function dateText(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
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

// لون الشريحة أو المستوى يظهر نقطة ملونة بجوار الاسم، فلا يختلط بألوان المبالغ والنقاط
export const COLORS = {
  slate: 'bg-slate-500',
  sky: 'bg-sky-500',
  blue: 'bg-blue-600',
  teal: 'bg-teal-500',
  emerald: 'bg-emerald-500',
  lime: 'bg-lime-500',
  yellow: 'bg-yellow-400',
  orange: 'bg-orange-500',
  rose: 'bg-rose-500',
  pink: 'bg-pink-500',
}

export const colorClass = (color) => COLORS[color] || COLORS.slate

// حالة العرض بلون واحد في بطاقته وشاشته
export const OFFER_STATUS_VARIANTS = {
  active: 'success',
  scheduled: 'info',
  ended: 'neutral',
  stopped: 'danger',
}

// معنى واحد لكل لون في شاشات الولاء كلها، بدرجات تُقرأ في الوضعين
export const TONES = {
  saving: 'text-emerald-700 dark:text-emerald-300',
  notice: 'text-amber-800 dark:text-amber-300',
  loss: 'text-rose-700 dark:text-rose-300',
  points: 'text-points',
}

// سعر السطر لو لم يأخذ عرضاً
export function priceBefore(line) {
  const gross = (Number(line.quantity) || 0) * (Number(line.unit_price) || 0)
  return gross * (1 + (Number(line.tax_rate) || 0) / 100)
}

export function nextLevelText(next) {
  if (!next) return ''
  const missing =
    next.basis === 'visits'
      ? `${numberText(next.remaining)} فاتورة`
      : formatCurrency(next.remaining)
  return `باقي ${missing} ليصل إلى ${next.name}`
}
