export default {
  title: 'كيف أضيف مساهماً جديداً؟',
  screen: 'ShareholdingMembers',
  permission: 'shareholding.members.create',
  keywords: ['مساهم', 'مساهمين', 'عضو', 'عضوية', 'شريك'],
  when: 'عند قبول عضو جديد، وقبل بيع أسهم له.',
  steps: [
    { text: 'اضغط «+ مساهم جديد».', action: 'click', target: '+ مساهم جديد' },
    {
      text: 'اختر: شخص، أو جهة أو شركة، ثم اكتب «الاسم» و«الهاتف».',
      action: 'type',
      target: 'الاسم',
      example: 'محمد أحمد',
    },
    {
      text: 'اكتب «الرقم الوطني» و«العنوان» إن وُجدا.',
      action: 'type',
      target: 'الرقم الوطني',
    },
    {
      text: 'إذا كان المساهم موظفاً أو عميلاً عندك فاضغط «+ بيانات إضافية» واربطه به.',
      action: 'click',
      target: '+ بيانات إضافية',
    },
    { text: 'اضغط «حفظ».', action: 'click', target: 'حفظ' },
  ],
  result: 'يأخذ المساهم رقم عضوية، ويظهر زر «شراء أسهم الآن» لإكمال الشراء مباشرة.',
}
