// src/modules/clinic/card.js
// كرت الزيارة: تقسيم نص الخيارات، والبحث فيها، وعرض الإجابات
import { parseDate } from './dates'

export const SIDES = ['يمين', 'يسار', 'الجهتان']

export const PREGNANCY_STATUSES = [
  { value: 'pregnant', label: 'حامل' },
  { value: 'disorder', label: 'اضطرابات' },
  { value: 'trying', label: 'تخطط للحمل' },
]

const sidePattern = new RegExp(`\\s*\\((${SIDES.join('|')})\\)\\s*$`)

// «كسر في الساق (يمين)، كدمة» ← [{ name, side }]
export const parseTerms = (text) =>
  String(text || '')
    .split(/[،,\n]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => ({
      name: part.replace(sidePattern, '').trim(),
      side: part.match(sidePattern)?.[1] || null,
    }))

export const joinTerms = (items) =>
  items.map(({ name, side }) => (side ? `${name} (${side})` : name)).join('، ')

const LETTER_FORMS = { أ: 'ا', إ: 'ا', آ: 'ا', ؤ: 'و', ئ: 'ي', ى: 'ي', ة: 'ه' }

export const normalize = (text) =>
  String(text || '')
    .replace(/[أإآؤئىة]/g, (letter) => LETTER_FORMS[letter])
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

// كل كلمة مكتوبة يجب أن توجد في الاسم أو كلمات البحث، وما يبدأ بها أولاً
export const searchTerms = (terms, query) => {
  const needle = normalize(query)
  const words = needle.split(' ')
  const rank = (term) => {
    const name = normalize(term.name)
    if (name.startsWith(needle)) return 0
    return name.includes(needle) ? 1 : 2
  }

  return terms
    .filter((term) => {
      const text = normalize(`${term.name} ${term.keywords || ''}`)
      return words.every((word) => text.includes(word))
    })
    .sort((a, b) => rank(a) - rank(b))
}

const fullDate = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const monthDate = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })

// المريض قد لا يذكر إلا السنة أو الشهر: «1990» أو «2025-10» أو يوم كامل
export const formatPartialDate = (value) => {
  const text = String(value || '')
  if (text.length === 4) return `سنة ${text}`
  if (text.length === 7) return monthDate.format(parseDate(`${text}-01`))
  return text ? fullDate.format(parseDate(text)) : ''
}

export const ageLabel = (patient) => {
  const months = patient?.age_in_months
  if (months !== null && months !== undefined && months < 24) {
    return months < 1 ? 'أقل من شهر' : countLabel(months, ['شهر', 'شهران', 'أشهر', 'شهراً'])
  }
  return patient?.age !== null && patient?.age !== undefined ? `${patient.age} سنة` : ''
}

const countLabel = (count, [one, two, few, many]) => {
  if (count === 1) return one
  if (count === 2) return two
  return `${count} ${count <= 10 ? few : many}`
}

export const pregnancyAge = ({ weeks, days }) =>
  [
    weeks && countLabel(weeks, ['أسبوع', 'أسبوعان', 'أسابيع', 'أسبوعاً']),
    days && countLabel(days, ['يوم', 'يومان', 'أيام', 'يوماً']),
  ]
    .filter(Boolean)
    .join(' و') || 'أقل من يوم'

// يعيد { text, details, warning } لعرض إجابة واحدة
export const describeAnswer = (answer) => {
  if (answer.type === 'date') return { text: formatPartialDate(answer.value), details: [] }
  if (answer.type !== 'pregnancy') return { text: String(answer.value ?? ''), details: [] }

  const value = answer.value || {}
  const status = PREGNANCY_STATUSES.find((item) => item.value === value.status)?.label
  const details = []
  if (answer.pregnancy)
    details.push(`الولادة المتوقعة: ${formatPartialDate(answer.pregnancy.due_date)}`)
  if (value.lmp) {
    details.push(
      `آخر دورة: ${formatPartialDate(value.lmp)}${value.is_approximate ? ' (تقريباً)' : ''}`,
    )
  }

  return {
    text: [status, answer.pregnancy && pregnancyAge(answer.pregnancy)].filter(Boolean).join('، '),
    details,
    warning: answer.pregnancy?.needs_review ? 'تجاوزت 42 أسبوعاً، راجع تاريخ آخر دورة.' : '',
  }
}

export const answersToMap = (answers) =>
  Object.fromEntries((answers || []).map((answer) => [answer.field_id, answer.value]))

export const isEmptyAnswer = (value) =>
  value === null ||
  value === undefined ||
  value === '' ||
  (typeof value === 'object' && !value.status && !value.lmp)

export const answersToPayload = (map) =>
  Object.entries(map).map(([fieldId, value]) => ({
    field_id: Number(fieldId),
    value: isEmptyAnswer(value) ? null : value,
  }))
