// src/modules/clinic/dates.js
// تواريخ العيادة بصيغة Y-m-d المحلية، دون تحويل إلى UTC حتى لا يتغير اليوم
export const toDateString = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const parseDate = (value) => {
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const addDays = (value, days) => {
  const date = parseDate(value)
  date.setDate(date.getDate() + days)
  return toDateString(date)
}

export const today = () => toDateString(new Date())

const dayFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

// «الأحد، 10 يناير»، مع «اليوم» و«غداً» لأقرب يومين
export const formatDay = (value) => {
  const text = dayFormat.format(parseDate(value))
  if (value === today()) return `اليوم، ${text}`
  if (value === addDays(today(), 1)) return `غداً، ${text}`
  return text
}
