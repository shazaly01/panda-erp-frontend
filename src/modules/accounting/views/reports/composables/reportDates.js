// src/modules/accounting/views/reports/composables/reportDates.js
// تواريخ التقارير بالتوقيت المحلي (YYYY-MM-DD) بدلاً من toISOString التي تُحوِّل إلى UTC
// فتُرجع تاريخ الأمس في الساعات الأولى من اليوم.

const pad = (n) => String(n).padStart(2, '0')

export const toDateInput = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const parseDateInput = (value) => {
  const [y, m, d] = String(value).split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayInput = () => toDateInput(new Date())

export const addDays = (value, days) => {
  const date = parseDateInput(value)
  date.setDate(date.getDate() + days)
  return toDateInput(date)
}

export const endOfLastMonth = () => {
  const now = new Date()
  return toDateInput(new Date(now.getFullYear(), now.getMonth(), 0))
}

export const startOfYear = (value = todayInput()) => `${String(value).substr(0, 4)}-01-01`

/**
 * فترات جاهزة لقائمة الدخل (حتى اليوم للفترات الجارية)
 * @returns {Array<{ key: string, label: string, from: string, to: string }>}
 */
export const incomePeriodPresets = () => {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  const today = toDateInput(now)
  const quarterStart = new Date(y, Math.floor(m / 3) * 3, 1)

  return [
    { key: 'this_month', label: 'هذا الشهر', from: toDateInput(new Date(y, m, 1)), to: today },
    {
      key: 'last_month',
      label: 'الشهر الماضي',
      from: toDateInput(new Date(y, m - 1, 1)),
      to: toDateInput(new Date(y, m, 0)),
    },
    { key: 'this_quarter', label: 'هذا الربع', from: toDateInput(quarterStart), to: today },
    { key: 'year_to_date', label: 'منذ بداية السنة', from: `${y}-01-01`, to: today },
    { key: 'last_year', label: 'السنة الماضية', from: `${y - 1}-01-01`, to: `${y - 1}-12-31` },
  ]
}

export const isValidDateInput = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))
