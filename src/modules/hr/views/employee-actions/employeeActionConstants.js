import { formatCurrency } from '@/utils/formatters'

export const TYPES = [
  { value: 'transfer', label: 'نقل' },
  { value: 'promotion', label: 'ترقية' },
  { value: 'termination', label: 'إنهاء خدمة' },
]

export const REINSTATEMENT = { value: 'reinstatement', label: 'إعادة للخدمة' }

export const STATUSES = [
  { value: 'pending', label: 'بانتظار الاعتماد' },
  { value: 'approved', label: 'معتمد وينتظر موعده' },
  { value: 'executed', label: 'تم' },
  { value: 'rejected', label: 'مرفوض' },
  { value: 'cancelled', label: 'ملغى' },
]

const STATUS_VARIANTS = {
  pending: 'warning',
  approved: 'info',
  executed: 'success',
  rejected: 'danger',
  cancelled: 'secondary',
}

// المعتمد الذي تعذر تنفيذه يحتاج انتباهاً
export const statusVariant = (action) =>
  action.execution_error ? 'danger' : STATUS_VARIANTS[action.status]

export const statusLabel = (action) =>
  action.execution_error ? 'معتمد وتعذر تنفيذه' : action.status_label

export const changeText = (change, side) => {
  const value = change[side]
  if (value === null || value === undefined) return '—'
  return change.is_money ? formatCurrency(value) : value
}

export const dateLabel = (type) => (type === 'termination' ? 'آخر يوم عمل' : 'تاريخ السريان')
