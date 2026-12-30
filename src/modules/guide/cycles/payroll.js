export default {
  title: 'دورة المرتبات',
  keywords: ['مرتب', 'مرتبات', 'راتب', 'رواتب', 'مسير', 'أجور', 'ماهية'],
  when: 'كل ما تحتاجه لصرف المرتبات، من تعريف قواعد الراتب حتى تسجيل الصرف. إذا كان التجهيز معمولاً من قبل، فابدأ من «كل شهر».',
  phases: [
    {
      name: 'تجهيز مرة واحدة',
      note: 'يُعمل عند بداية استخدام النظام فقط.',
      steps: [
        'hr/salary-rule-create',
        'hr/salary-structure-create',
        'hr/pay-group-create',
        'hr/pay-periods-generate',
        'hr/working-schedule-create',
      ],
    },
    {
      name: 'لكل موظف',
      note: 'مرة واحدة عند تعيينه.',
      steps: ['hr/employee-create', 'hr/contract-create'],
    },
    {
      name: 'كل شهر',
      steps: ['hr/payroll-input-create', 'hr/payroll-post', 'hr/payroll-disburse'],
    },
  ],
}
