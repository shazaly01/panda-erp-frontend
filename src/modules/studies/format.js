import apiClient from '@/services/apiClient'
import { DEFAULT_CURRENCY } from '@/utils/formatters'

export const STATUS_VARIANTS = { draft: 'neutral', coming_soon: 'info', published: 'success' }

export const PRICE_VARIANTS = { confirmed: 'success', estimated: 'info', trial: 'warning' }

export const LEAD_VARIANTS = {
  new: 'warning',
  connected: 'info',
  bought: 'primary',
  commission_paid: 'success',
  cancelled: 'neutral',
}

export const PHASES = [
  { value: 'setup', label: 'التأسيس' },
  { value: 'running', label: 'التشغيل' },
  { value: 'marketing', label: 'التسويق والبيع' },
]

// من الأفضل إلى الأسوأ، كما يرتبها الخادم
export const SCENARIOS = [
  { type: 'good', label: 'كويس', tone: 'success', hint: 'كل شيء مشى أحسن من المتوقع' },
  { type: 'expected', label: 'متوقع', tone: 'info', hint: 'الوضع العادي بأسعار اليوم' },
  { type: 'bad', label: 'سيئ', tone: 'warning', hint: 'مشاكل معقولة تحصل كثيراً' },
  { type: 'disaster', label: 'كارثة', tone: 'danger', hint: 'أسوأ ما يمكن، ولازم تظهر فيه خسارة' },
]

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })

export const formatNumber = (value) => numberFormat.format(Number(value))

/** ثلاثة أيام، يومين، 15 يوم */
export function daysText(days) {
  if (days === 1) return 'يوم واحد'
  if (days === 2) return 'يومين'
  return `${formatNumber(days)} ${days >= 3 && days <= 10 ? 'أيام' : 'يوم'}`
}

export function ageText(days) {
  if (days <= 0) return 'اليوم'
  return days === 1 ? 'أمس' : `قبل ${daysText(days)}`
}

/** الخادم يعيد مسار الصورة دون نطاقه */
export function photoUrl(path) {
  return path ? apiClient.defaults.baseURL.replace(/\/api\/?$/, '') + path : ''
}

export function pricesText(count) {
  if (count === 1) return 'السعر'
  if (count === 2) return 'السعرين'
  return `${count} ${count <= 10 ? 'أسعار' : 'سعراً'}`
}

/** اتفاق العمولة بجملة واحدة */
export function termsLabel(terms) {
  return terms.commission_type === 'percent'
    ? `${formatNumber(terms.commission_value)}% من قيمة الشراء`
    : `${formatNumber(terms.commission_value)} ${DEFAULT_CURRENCY} عن كل طلب`
}
