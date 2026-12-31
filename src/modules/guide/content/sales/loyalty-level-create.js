export default {
  title: 'كيف أعمل مستويات مثل فضي وذهبي؟',
  screen: 'LoyaltySettings',
  permission: 'loyalty.settings.update',
  keywords: ['مستوى', 'مستويات', 'ذهبي', 'فضي', 'مضاعف', 'ولاء'],
  when: 'عندما تريد أن يكسب العميل الأكثر شراءً نقاطاً أكثر. المستويات اختيارية.',
  needs: ['sales/loyalty-points-set'],
  steps: [
    { text: 'افتح تبويب «المستويات».', action: 'click', target: 'المستويات' },
    {
      text: 'اختر كيف يصل العضو إلى المستوى: بقيمة مشترياته أو بعدد فواتيره.',
      action: 'click',
      target: 'كيف يصل العضو إلى المستوى؟',
    },
    { text: 'اضغط «مستوى جديد».', action: 'click', target: 'مستوى جديد' },
    {
      text: 'اكتب «اسم المستوى»، ومن أي قيمة يبدأ.',
      action: 'type',
      target: 'اسم المستوى',
      example: 'ذهبي',
    },
    {
      text: 'اكتب «مضاعف النقاط». الرقم 2 يعني أن صاحبه يكسب الضعف.',
      action: 'type',
      target: 'مضاعف النقاط',
      example: '2',
    },
    { text: 'اضغط «حفظ».', action: 'click', target: 'حفظ' },
  ],
  result: 'يرتفع العضو وحده عندما يصل إلى الحد، ويرى الكاشير كم بقي له.',
}
