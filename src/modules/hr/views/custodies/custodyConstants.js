export const CUSTODY_STATUS_OPTIONS = [
  { id: '', name: 'كل الحالات' },
  { id: 'available', name: 'في المخزن' },
  { id: 'assigned', name: 'بعهدة موظف' },
  { id: 'in_maintenance', name: 'تحت الصيانة' },
  { id: 'damaged_or_lost', name: 'تالفة أو مفقودة' },
  { id: 'damaged', name: 'تالفة' },
  { id: 'lost', name: 'مفقودة' },
  { id: 'retired', name: 'مستهلكة / مستبعدة' },
  { id: 'returned_to_warehouse', name: 'أُعيدت لمخزن البضاعة' },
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

// من أين تخرج الكمية في كل حركة. ما عند الموظف يُستلم أو يُنقل فقط، وتلفه أو فقدانه نتيجة تُختار عند الاستلام
export const CUSTODY_ACTION_SOURCES = {
  assign: ['available'],
  receive: ['assigned'],
  return_to_stock: ['available'],
  transfer: ['assigned'],
  maintenance_in: ['available', 'damaged'],
  maintenance_out: ['in_maintenance'],
  mark_damaged: ['available', 'in_maintenance'],
  mark_lost: ['available', 'in_maintenance'],
  retire: ['available', 'in_maintenance', 'damaged'],
}

// نتيجة كل سطر عند استلام عهد الموظف
export const CUSTODY_RECEIVE_OUTCOMES = [
  { id: 'available', name: 'سليمة، ترجع للمخزن' },
  { id: 'in_maintenance', name: 'تحتاج صيانة' },
  { id: 'damaged', name: 'تالفة' },
  { id: 'lost', name: 'مفقودة' },
  { id: 'consumed', name: 'مستهلكة، لا تُرد' },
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
    distributed: 'primary',
  }
  return map[status] || 'neutral'
}

export function getCustodyStatusLabel(status, fallbackLabel = '') {
  if (fallbackLabel) return fallbackLabel
  return CUSTODY_STATUS_OPTIONS.find((s) => s.id && s.id === status)?.name || status || 'غير محدد'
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
    consumed: 'neutral',
    quantity_added: 'success',
    quantity_reduced: 'warning',
  }
  return map[action] || 'neutral'
}

/** نتيجة ما خرج من ذمة الموظف، كما تُكتب في ورقة إخلاء الطرف */
export function describeSettlement(log) {
  const map = {
    returned: 'سليمة',
    returned_to_warehouse: 'سليمة، لمخزن البضاعة',
    transferred: `نُقلت إلى ${log.to_employee?.full_name || 'موظف آخر'}`,
    maintenance_in: 'تحتاج صيانة',
    damaged: 'تالفة',
    lost: 'مفقودة',
    consumed: 'مستهلكة، لا تُرد',
  }
  return map[log.action] || log.action_label
}

/** الأجزاء التي يمكن أن تخرج منها الحركة */
export function getActionHoldings(custody, actionType) {
  const sources = CUSTODY_ACTION_SOURCES[actionType] || []
  return (custody?.holdings || []).filter((h) => sources.includes(h.status))
}

/** وصف مختصر لجزء من الكمية: أين هو ومنذ متى */
export function describeHolding(holding) {
  const place = holding.employee?.full_name || holding.status_label
  const details = [holding.condition_label, holding.received_date].filter(Boolean).join('، ')
  return `${place}${details ? ` (${details})` : ''} — ${holding.quantity}`
}

/** القطعة الجديدة التي استُعملت ترجع «جيدة» لا «جديدة» */
export function conditionAfterUse(condition) {
  return condition === 'new' ? 'good' : condition || 'good'
}
