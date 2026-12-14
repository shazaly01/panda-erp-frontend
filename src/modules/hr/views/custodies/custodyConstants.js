export const CUSTODY_STATUS_OPTIONS = [
  { id: '', name: 'كل الحالات' },
  { id: 'available', name: 'متاحة' },
  { id: 'assigned', name: 'بعهدة موظف' },
  { id: 'in_maintenance', name: 'تحت الصيانة' },
  { id: 'damaged', name: 'تالفة' },
  { id: 'lost', name: 'مفقودة' },
  { id: 'retired', name: 'مُكهّنة / مستبعدة' },
  { id: 'returned_to_warehouse', name: 'مُرجعة للمخزن' },
]

export const CUSTODY_CONDITION_OPTIONS = [
  { id: 'new', name: 'جديدة' },
  { id: 'good', name: 'جيدة' },
  { id: 'fair', name: 'متوسطة' },
  { id: 'poor', name: 'سيئة / متضررة' },
]

export const CUSTODY_SOURCE_OPTIONS = [
  { id: '', name: 'كل المصادر' },
  { id: 'manual', name: 'إدخال مباشر' },
  { id: 'purchase_issue', name: 'إذن صرف مخزني' },
]

export function getCustodyStatusVariant(status) {
  const map = {
    available: 'success',
    assigned: 'primary',
    in_maintenance: 'warning',
    damaged: 'danger',
    lost: 'danger',
    retired: 'neutral',
    returned_to_warehouse: 'info',
  }
  return map[status] || 'neutral'
}

export function getCustodyStatusLabel(status, fallbackLabel = '') {
  if (fallbackLabel) return fallbackLabel
  const map = {
    available: 'متاحة',
    assigned: 'بعهدة موظف',
    in_maintenance: 'تحت الصيانة',
    damaged: 'تالفة',
    lost: 'مفقودة',
    retired: 'مُكهّنة / مستبعدة',
    returned_to_warehouse: 'مُرجعة للمخزن',
  }
  return map[status] || status || 'غير محدد'
}

export function getCustodyConditionVariant(condition) {
  const map = {
    new: 'success',
    good: 'info',
    fair: 'warning',
    poor: 'danger',
  }
  return map[condition] || 'neutral'
}

export function getCustodyLogVariant(action) {
  const map = {
    created: 'neutral',
    assigned: 'primary',
    returned: 'success',
    returned_to_warehouse: 'info',
    transferred: 'info',
    maintenance_in: 'warning',
    maintenance_out: 'success',
    damaged: 'danger',
    lost: 'danger',
    retired: 'neutral',
  }
  return map[action] || 'neutral'
}
