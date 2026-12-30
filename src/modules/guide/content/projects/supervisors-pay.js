export default {
  title: 'كيف أصرف نصيب المشرفين؟',
  screen: 'ProjectSupervisors',
  permission: 'projects.settlements.pay',
  keywords: ['صرف', 'مشرف', 'مشرفين', 'نصيب', 'مستحقات', 'أرباح'],
  when: 'بعد حساب نصيب المشرفين من ربح المشروع واعتماده.',
  needs: ['projects/settlement-create'],
  steps: [
    { text: 'اضغط «صرف» أمام المشرف.', action: 'click', target: 'صرف' },
    {
      text: 'راجع «المبلغ». يمكنك صرف جزء منه.',
      action: 'type',
      target: 'المبلغ',
      example: '50000',
    },
    {
      text: 'اختر الخزينة أو البنك، وراجع «التاريخ».',
      action: 'select',
      target: 'التاريخ',
    },
    { text: 'اضغط «حفظ وصرف».', action: 'click', target: 'حفظ وصرف' },
  ],
  result: 'ينقص رصيد الخزينة أو البنك، ويبقى للمشرف ما لم يُصرف. ويمكنك طباعة السند.',
  problems: [
    {
      q: 'المشرف لا يظهر في القائمة',
      a: 'لم يُعتمد نصيبه بعد. افتح صفحة المشروع واحسب نصيب المشرفين أولاً.',
    },
  ],
}
