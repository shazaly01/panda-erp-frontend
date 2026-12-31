import { format } from 'date-fns'
import { dateText, numberText } from './format'
import { formatCurrency } from '@/utils/formatters'

export const OFFER_TYPES = [
  { value: 'price', label: 'سعر أقل', hint: 'خصم أو سعر خاص على أصناف تختارها' },
  { value: 'gift', label: 'هدية مع الشراء', hint: 'اشترِ كمية وخذ الهدية مجاناً' },
]
export const DISCOUNT_TYPES = [
  { value: 'percentage', label: 'نسبة %' },
  { value: 'amount', label: 'مبلغ من الوحدة' },
  { value: 'fixed_price', label: 'سعر محدد' },
]
export const AUDIENCES = [
  { value: 'everyone', label: 'كل العملاء' },
  { value: 'members', label: 'كل الأعضاء' },
  { value: 'segments', label: 'شرائح محددة' },
]

let lastKey = 0

/** سطر في العرض: صنف أو تصنيف، أو «أي صنف» إن خلا منهما */
export function offerRow(data = {}) {
  return {
    key: ++lastKey,
    product_id: null,
    category_id: null,
    product_unit_id: null,
    title: 'أي صنف',
    quantity: 1,
    units: data.product_unit_id ? [{ id: data.product_unit_id, name: data.unit_name }] : [],
    ...data,
  }
}

export const rowOfProduct = (product) =>
  offerRow({
    product_id: product.id,
    title: product.name,
    units: (product.units || []).map((unit) => ({ id: unit.id, name: unit.unit_name })),
  })

export const emptyOffer = () => ({
  name: '',
  type: 'price',
  discount_type: 'percentage',
  discount_value: '',
  audience: 'everyone',
  segment_ids: [],
  code: '',
  start_date: format(new Date(), 'yyyy-MM-dd'),
  start_time: '',
  end_date: '',
  end_time: '',
  max_per_invoice: '',
  max_per_member: '',
  max_uses: '',
  notes: '',
  targets: [],
  buy_items: [],
  gift: null,
})

const DAY_START = '00:00'
const DAY_END = '23:59'

// الأوقات تُقرأ كما أرسلها الخادم بتوقيته، فلا يزيحها توقيت الجهاز
export function offerToForm(offer) {
  const startTime = offer.starts_at.slice(11, 16)
  const endTime = offer.ends_at?.slice(11, 16) || ''
  const isTimed = startTime !== DAY_START || (endTime && endTime !== DAY_END)

  return {
    ...emptyOffer(),
    ...Object.fromEntries(['name', 'type', 'audience'].map((field) => [field, offer[field]])),
    ...Object.fromEntries(
      ['code', 'max_per_invoice', 'max_per_member', 'max_uses', 'notes'].map((field) => [
        field,
        offer[field] ?? '',
      ]),
    ),
    discount_type: offer.discount_type || 'percentage',
    discount_value: offer.discount_value ?? '',
    segment_ids: offer.segments.map((segment) => segment.id),
    start_date: offer.starts_at.slice(0, 10),
    start_time: isTimed ? startTime : '',
    end_date: offer.ends_at?.slice(0, 10) || '',
    end_time: isTimed ? endTime : '',
    targets: offer.targets.map(offerRow),
    buy_items: offer.buy_items.map(offerRow),
    gift: offer.gift ? offerRow(offer.gift) : null,
  }
}

const startOf = (form) => `${form.start_date} ${form.start_time || DAY_START}:00`
// التاريخ وحده يعني آخر اليوم، والخادم يكمله
const endOf = (form) => {
  if (!form.end_date) return null
  return form.end_time ? `${form.end_date} ${form.end_time}:00` : form.end_date
}

const rowPayload = (row, withQuantity) => ({
  product_id: row.product_id,
  category_id: row.category_id,
  product_unit_id: row.product_unit_id || null,
  ...(withQuantity ? { quantity: row.quantity } : {}),
})

export function offerPayload(form) {
  const isPrice = form.type === 'price'
  const forMembers = form.audience !== 'everyone'

  return {
    name: form.name.trim(),
    type: form.type,
    audience: form.audience,
    segment_ids: form.audience === 'segments' ? form.segment_ids : [],
    code: form.code.trim() || null,
    starts_at: startOf(form),
    ends_at: endOf(form),
    max_per_member: forMembers ? form.max_per_member || null : null,
    max_uses: form.max_uses || null,
    notes: form.notes.trim() || null,
    ...(isPrice
      ? {
          discount_type: form.discount_type,
          discount_value: form.discount_value,
          targets: form.targets.map((row) => rowPayload(row, false)),
        }
      : {
          max_per_invoice: form.max_per_invoice || null,
          buy_items: form.buy_items.map((row) => rowPayload(row, true)),
          gift: form.gift ? rowPayload(form.gift, true) : null,
        }),
  }
}

/** ما يكفي لحساب أثر العرض على الربح، ولو لم يكتمل الاسم والمدة */
export const hasOfferContent = (form) =>
  form.type === 'price'
    ? Number(form.discount_value) > 0 && form.targets.length > 0
    : form.buy_items.length > 0 &&
      form.buy_items.every((row) => Number(row.quantity) > 0) &&
      Number(form.gift?.quantity) > 0

const listText = (names) =>
  names.length > 3 ? `${names.slice(0, 2).join('، ')} و${names.length - 2} غيرها` : names.join('، ')

const rowText = (row) => {
  const unit = row.units.find((item) => item.id === row.product_unit_id)?.name
  return `${numberText(row.quantity)} ${unit ? `${unit} ` : ''}${row.title}`
}

export function discountText(type, value) {
  if (type === 'percentage') return `خصم ${numberText(value)}%`
  if (type === 'amount') return `خصم ${formatCurrency(value)} من كل وحدة`
  return `الوحدة بـ ${formatCurrency(value)}`
}

/** العرض بجملة واحدة كما يقوله الكاشير للعميل */
export function offerSentence(form, segments = []) {
  if (!hasOfferContent(form)) return ''

  const content =
    form.type === 'price'
      ? `${discountText(form.discount_type, form.discount_value)} على ${listText(form.targets.map((row) => row.title))}`
      : `اشترِ ${form.buy_items.map(rowText).join(' و')} وخذ ${rowText(form.gift)} هدية`

  const chosen = segments.filter((segment) => form.segment_ids.includes(segment.id))
  const audience =
    form.audience === 'segments'
      ? `لشريحة ${chosen.map((segment) => segment.name).join('، ') || '…'}`
      : `ل${AUDIENCES.find((item) => item.value === form.audience).label}`

  const period = form.end_date
    ? `من ${dateText(form.start_date)} إلى ${dateText(form.end_date)}`
    : `من ${dateText(form.start_date)} حتى توقفه`

  return [content, audience, period, form.code.trim() ? `بالكود ${form.code.trim()}` : '']
    .filter(Boolean)
    .join('، ')
}
