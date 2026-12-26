// قراءة الصفوف المنسوخة من Excel: الأعمدة بترتيب ثابت، والأول والثاني فقط مطلوبان
export const COLUMNS = [
  'الاسم',
  'عدد الأسهم',
  'المدفوع',
  'قيمة السهم',
  'تاريخ العضوية',
  'الهاتف',
  'الرقم الوطني',
]

const toLatinDigits = (text) =>
  text
    .replace(/[٠-٩]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
    .replace(/٫/g, '.')
    .replace(/٬/g, ',')

// يرجع null للخلية الفارغة وNaN لما ليس رقماً
const readNumber = (text) => {
  const clean = text.replace(/,/g, '').trim()
  if (clean === '') return null
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN
}

// 2020-01-31 أو 31/1/2020. يرجع null للفارغ و'' لما لا يُفهم
const readDate = (text) => {
  const clean = text.trim()
  if (clean === '') return null
  const parts = clean.split(/[/\-.]/).map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return ''
  const [year, month, day] = parts[0] > 31 ? parts : [parts[2], parts[1], parts[0]]
  const date = new Date(year, month - 1, day)
  const isReal =
    year > 1900 &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  if (!isReal) return ''
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * @param {string} text النص الملصق
 * @param {{ shareValue: number, asOf: string }} defaults ما يُستخدم للخلايا الفارغة
 * @returns {Array<{ line: number, member: Object, error: string }>}
 */
export function parseOpeningShares(text, { shareValue, asOf }) {
  const rows = toLatinDigits(text)
    .split(/\r?\n/)
    .map((line, index) => ({ line: index + 1, cells: line.split('\t').map((cell) => cell.trim()) }))
    .filter(({ cells }) => cells.some((cell) => cell !== ''))

  // صف العناوين إن نُسخ معها
  if (rows.length > 0 && rows[0].cells[0] === COLUMNS[0]) rows.shift()

  return rows.map(({ line, cells }) => {
    const [name = '', count = '', paid = '', value = '', date = '', phone = '', nationalId = ''] =
      cells
    const sharesCount = readNumber(count)
    const rowValue = readNumber(value) ?? shareValue
    const paidAmount = readNumber(paid) ?? Math.round(sharesCount * rowValue * 100) / 100
    const joinedAt = readDate(date) ?? asOf

    let error = ''
    if (name === '') error = 'الاسم ناقص'
    else if (!Number.isInteger(sharesCount) || sharesCount < 1) error = 'عدد الأسهم غير صحيح'
    else if (!(rowValue > 0)) error = 'قيمة السهم غير صحيحة'
    else if (Number.isNaN(paidAmount)) error = 'المدفوع غير صحيح'
    else if (paidAmount > sharesCount * rowValue) error = 'المدفوع أكبر من قيمة الأسهم'
    else if (joinedAt === '') error = 'التاريخ غير مفهوم. اكتبه مثل 31/12/2020'
    else if (joinedAt > asOf) error = 'تاريخ العضوية بعد تاريخ الأرصدة'

    return {
      line,
      error,
      member: {
        name,
        shares_count: sharesCount,
        share_value: rowValue,
        paid_amount: paidAmount,
        date: joinedAt,
        phone: phone || null,
        national_id: nationalId || null,
      },
    }
  })
}
