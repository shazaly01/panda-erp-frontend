// src/modules/hr/views/leaves/leaveDisplay.js
// عرض الإجازة نفسه في شاشة الإدارة وفي «طلباتي»

export const LEAVE_STATUSES = {
  pending: { label: 'قيد الانتظار', variant: 'warning' },
  approved: { label: 'معتمدة', variant: 'success' },
  rejected: { label: 'مرفوضة', variant: 'danger' },
  cancelled: { label: 'ملغاة', variant: 'neutral' },
}

/** ملاحظة القرار: للرفض والإلغاء سببٌ يُسبق بعنوانه، والعودة المبكرة جملة كاملة */
export function decisionText(leave) {
  if (!leave.decision_note) return null
  const label = { rejected: 'سبب الرفض', cancelled: 'سبب الإلغاء' }[leave.status]
  return label ? `${label}: ${leave.decision_note}` : leave.decision_note
}

/** 1 ← «يوم واحد»، 5 ← «5 أيام»، 12 ← «12 يوماً» */
export function daysLabel(count) {
  const days = Number(count)
  if (days === 1) return 'يوم واحد'
  if (days === 2) return 'يومان'
  if (days >= 3 && days <= 10) return `${days} أيام`
  return `${days} يوماً`
}

/** أيام الفترة كلها، ومنها الراحة والعطلات كما يحسبها الخادم */
export function countDays(start, end) {
  if (!start || !end || end < start) return 0
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1
}

/** اليوم بتوقيت الجهاز بصيغة حقل التاريخ */
export function todayDate() {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
}
