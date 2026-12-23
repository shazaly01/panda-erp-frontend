// src/modules/accounting/views/reports/components/statementDocuments.js
// خريطة المستندات المصدرية التي تظهر في كشف الحساب: كيف تُعرض، وبأي نافذة تُعاين، وإلى أي شاشة تُفتح.
// لإضافة نوع جديد (مثل شاشة المرتجعات مستقبلاً) يكفي تعديل هذه الخريطة فقط.

// preview: نوع نافذة المعاينة (journal: القيد المحاسبي، voucher: السند، sales_invoice: الفاتورة)
// route: اسم مسار شاشة المستند (عرض) إن وُجدت شاشة له في الواجهة
const DOCUMENT_TYPES = {
  journal_entry: { label: 'قيد يومية', preview: 'journal' },
  receipt_voucher: { label: 'سند قبض', preview: 'voucher' },
  payment_voucher: { label: 'سند صرف', preview: 'voucher' },
  sales_invoice: { label: 'فاتورة مبيعات', preview: 'sales_invoice', route: 'sales.invoices.show' },
  sales_return: { label: 'مردود مبيعات', preview: 'journal' },
  purchase_bill: { label: 'فاتورة مشتريات', preview: 'journal', route: 'purchasing.bills.show' },
  purchase_return: { label: 'مردود مشتريات', preview: 'journal' },
  payroll_batch: { label: 'مسير رواتب', preview: 'journal' },
}

// تسمية القيد الذي ليس له مستند مصدري حسب مصدره
const JOURNAL_SOURCE_LABELS = {
  manual: 'قيد يدوي',
  opening: 'قيد افتتاحي',
}

/**
 * وصف المستند المصدري لسطر الكشف
 * @returns {{ type: string, label: string, number: string, preview: string, previewId: number, to: object|null }}
 */
export function resolveStatementDocument(tx, { router, authStore }) {
  // توافق مع استجابات أقدم لا تحتوي document: المستند هو القيد نفسه
  const document = tx.document || { type: 'journal_entry', id: tx.id, number: tx.entry_number }
  const definition = DOCUMENT_TYPES[document.type] || DOCUMENT_TYPES.journal_entry
  const isJournal = definition === DOCUMENT_TYPES.journal_entry

  const label = isJournal
    ? JOURNAL_SOURCE_LABELS[tx.source] || 'قيد آلي'
    : definition.label

  // نافذة القيد تُفتح بمعرّف القيد، وبقية النوافذ بمعرّف المستند
  const previewId = definition.preview === 'journal' ? tx.id : document.id

  return {
    type: isJournal ? 'journal_entry' : document.type,
    label,
    number: document.number || tx.entry_number,
    preview: definition.preview,
    previewId,
    to: resolveScreenRoute(tx, document, definition, isJournal, { router, authStore }),
  }
}

// مسار شاشة المستند، بشرط وجود الشاشة وامتلاك المستخدم صلاحية فتحها
function resolveScreenRoute(tx, document, definition, isJournal, { router, authStore }) {
  let to = null

  if (isJournal) {
    // شاشة القيد مخصصة للتعديل فقط: تُتاح لمسودات القيود اليدوية، والمرحّل يُعرض في نافذة المعاينة
    if (tx.source === 'manual' && tx.status === 'draft') {
      to = { name: 'journal-entries.edit', params: { id: tx.id } }
    }
  } else if (definition.route) {
    to = { name: definition.route, params: { id: document.id } }
  }

  if (!to || !router.hasRoute(to.name)) return null

  const permission = router.resolve(to).meta?.permission
  return !permission || authStore.can(permission) ? to : null
}
