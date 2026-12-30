import { todayString } from '@/utils/dates'

export const PARTS = [
  { key: 'supervisor', label: 'المشرف المباشر' },
  { key: 'system', label: 'النظام' },
  { key: 'manager', label: 'المدير' },
]

export const STATUSES = {
  incomplete: { label: 'ينتظر التقييم', variant: 'warning' },
  complete: { label: 'مكتمل', variant: 'info' },
  closed: { label: 'مقفل', variant: 'success' },
  not_applicable: { label: 'لا يُقيَّم هذا الشهر', variant: 'neutral' },
}

const partLabel = (key) => PARTS.find((part) => part.key === key).label

// من لا مدير له تقيّمه الموارد البشرية
export const evaluatorsText = (part) => part.evaluators.join('، ') || 'الموارد البشرية'

// «المشرف المباشر (أحمد)، المدير (الموارد البشرية)»
export const waitingText = (result) =>
  result.missing.map((key) => `${partLabel(key)} (${evaluatorsText(result.parts[key])})`).join('، ')

export const scoreText = (part) => (part.score === null ? '—' : `${part.score} من ${part.weight}`)

const toDate = (value) => {
  const [year, month, day = 1] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}
const monthFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

export const monthLabel = (month) => monthFormat.format(toDate(month))
export const dayLabel = (date) => dayFormat.format(toDate(date))

export const currentMonth = () => todayString().slice(0, 7)

export const shiftMonth = (month, count) => {
  const date = toDate(month)
  date.setMonth(date.getMonth() + count)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

// في أول الشهر يكون العمل على الشهر الذي انتهى
export const workingMonth = () =>
  Number(todayString().slice(8)) <= 10 ? shiftMonth(currentMonth(), -1) : currentMonth()
