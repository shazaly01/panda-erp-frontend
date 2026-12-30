export default {
  module: 'projects',
  title: 'دورة المشاريع من البداية',
  keywords: ['مشروع', 'مشاريع', 'مشروعات', 'إدارة المشاريع', 'مشرف', 'مشرفين', 'بداية', 'ربح'],
  when: 'كل ما تحتاجه لتعرف ربح كل مشروع وحده، من إضافته حتى صرف نصيب مشرفيه. تصلح لأي نشاط: سوبرماركت، إيجار معدات، مزرعة، أو غيرها.',
  phases: [
    {
      name: 'تجهيز مرة واحدة',
      note: 'السنة المالية مرة واحدة للمنشأة كلها، ثم أضف مشاريعك واحداً واحداً.',
      steps: ['accounting/fiscal-year-create', 'projects/project-create'],
    },
    {
      name: 'ربط المشروع بأماكن عمله',
      note: 'لمشروع له مستودع أو كاشير خاص به، مثل السوبرماركت. إذا لم يكن له ذلك فتجاوز هذه المرحلة.',
      steps: ['inventory/warehouse-cost-center', 'sales/pos-cost-center'],
    },
    {
      name: 'العمل اليومي',
      note: 'في الفاتورة وإذن الصرف اختر المشروع من خانة المشروع. بيع الكاشير المربوط يُحسب تلقائياً.',
      steps: [
        'sales/invoice-create',
        'accounting/project-expense',
        'purchasing/issue-create',
        'projects/project-follow',
      ],
    },
    {
      name: 'آخر السنة',
      note: 'لمشروع له مشرفون يأخذون نصيباً من ربحه.',
      steps: ['projects/settlement-create', 'projects/supervisors-pay'],
    },
  ],
}
