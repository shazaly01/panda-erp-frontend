export default {
  module: 'loyalty',
  title: 'دورة ولاء العملاء من أول يوم',
  keywords: ['ولاء', 'نقاط', 'عروض', 'أعضاء', 'هدايا', 'بداية'],
  when: 'كل ما تحتاجه ليكسب عملاؤك نقاطاً ويأخذوا عروضاً، من أول يوم. امشِ على الخطوات بالترتيب. إذا كان التجهيز معمولاً من قبل، فابدأ من «كل عرض». وللبيع نفسه من فتح الوردية حتى إقفالها، اقرأ «دورة المبيعات والكاشير من أول يوم».',
  phases: [
    {
      name: 'تجهيز مرة واحدة',
      note: 'يُعمل عند بداية البرنامج فقط. المستويات اختيارية.',
      steps: [
        'system/loyalty-permissions',
        'sales/loyalty-points-set',
        'sales/loyalty-segment-create',
        'sales/loyalty-level-create',
        'sales/loyalty-pin-set',
        'sales/loyalty-members-add',
      ],
    },
    {
      name: 'كل عرض',
      note: 'كلما أردت تحريك صنف أو مكافأة عملائك.',
      steps: ['sales/loyalty-offer-create', 'sales/loyalty-gift-create'],
    },
    {
      name: 'كل يوم عند الكاشير',
      steps: ['sales/loyalty-sale', 'sales/loyalty-points-pay'],
    },
    {
      name: 'عند الحاجة',
      steps: ['sales/loyalty-member-transfer'],
    },
    {
      name: 'كل شهر',
      steps: ['sales/loyalty-reports-read'],
    },
  ],
}
