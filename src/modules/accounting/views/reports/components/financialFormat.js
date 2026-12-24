// src/modules/accounting/views/reports/components/financialFormat.js
// تنسيق المبالغ في القوائم المالية: السالب بين قوسين حسب العرف المحاسبي.

const NUMBER_FORMAT = { minimumFractionDigits: 2, maximumFractionDigits: 2 }

export const formatAmount = (value) => {
  const num = Number(value || 0)
  const text = Math.abs(num).toLocaleString('en-US', NUMBER_FORMAT)
  return num < -0.004 ? `(${text})` : text
}

// نسبة المبلغ من أساس (مثل الإيرادات التشغيلية)؛ شرطة عند غياب الأساس
export const formatPercentOf = (value, base) => {
  if (!base) return '-'
  const percent = (Number(value || 0) / base) * 100
  return `${percent.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
}
