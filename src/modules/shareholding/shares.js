import { formatCurrency } from '@/utils/formatters'

// العدد مع كلمة «سهم» بصيغتها الصحيحة: سهم واحد، سهمان، 5 أسهم، 20 سهماً
export function sharesText(count) {
  const n = Number(count) || 0
  if (n === 1) return 'سهم واحد'
  if (n === 2) return 'سهمان'

  const number = n.toLocaleString('en-US')
  const rest = n % 100
  if (rest >= 3 && rest <= 10) return `${number} أسهم`
  if (rest >= 11) return `${number} سهماً`
  return `${number} سهم`
}

/**
 * ما الذي يحدث بالمبلغ المدفوع، بجملة واحدة
 *
 * @param {Object} quote رد الخادم من subscriptions/quote
 */
export function describeEffect(quote) {
  if (quote.amount <= 0) return 'لن يُقبض شيء الآن، ويبقى المبلغ كاملاً عليه.'

  const parts = []
  if (quote.fee_part > 0) parts.push(`${formatCurrency(quote.fee_part)} رسوم دخول`)
  if (quote.completes_shares > 0) parts.push(`يكتمل له ${sharesText(quote.completes_shares)}`)
  if (quote.partial_after > 0) {
    parts.push(`${formatCurrency(quote.partial_after)} من السهم رقم ${quote.completed_after + 1}`)
  }

  const rest =
    quote.remaining_after > 0
      ? `يبقى عليه ${formatCurrency(quote.remaining_after)}.`
      : 'لا يبقى عليه شيء.'

  return `${parts.join('، و')}. ${rest}`
}

export const MEMBER_STATUS_VARIANTS = {
  pending: 'warning',
  active: 'success',
  suspended: 'danger',
  left: 'neutral',
}

export const REQUEST_STATUS_VARIANTS = {
  pending: 'warning',
  approved: 'success',
  settled: 'success',
  rejected: 'danger',
  cancelled: 'neutral',
}
