import { formatCurrency } from '@/utils/formatters'

// الخسارة بكلمة لا بإشارة سالبة
export function profitText(amount) {
  return amount < 0 ? `خسارة ${formatCurrency(-amount)}` : formatCurrency(amount)
}
