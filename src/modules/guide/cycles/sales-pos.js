export default {
  title: 'دورة المبيعات والكاشير من أول يوم',
  keywords: ['مبيعات', 'بيع', 'كاشير', 'نقطة بيع', 'وردية', 'باركود', 'تحصيل', 'بداية', 'POS'],
  when: 'كل ما تحتاجه لتبيع من الكاشير، من تجهيز أول نقطة بيع حتى استلام نقود الدرج. إذا كنت كاشيراً والتجهيز معمول من قبل، فابدأ من «أول الوردية».',
  phases: [
    {
      name: 'تجهيز مرة واحدة',
      note: 'يعمله المدير عند بداية استخدام النظام.',
      steps: [
        'inventory/product-create',
        'inventory/opening-stock',
        'sales/pos-terminal-create',
        'system/pos-cashier-permissions',
        'system/user-approve',
      ],
    },
    {
      name: 'أول الوردية',
      steps: ['sales/pos-shift-open'],
    },
    {
      name: 'كل بيع',
      steps: ['sales/pos-sale', 'sales/pos-payment-methods'],
    },
    {
      module: 'loyalty',
      name: 'إذا كان العميل عضواً في برنامج الولاء',
      note: 'اسأل كل عميل عن رقم هاتفه قبل التحصيل.',
      steps: ['sales/loyalty-sale', 'sales/loyalty-points-pay'],
    },
    {
      name: 'عند الحاجة',
      steps: [
        'sales/pos-scan-unknown',
        'sales/pos-suspend',
        'sales/customer-create',
        'sales/invoice-correct',
      ],
    },
    {
      name: 'آخر الوردية',
      steps: ['sales/pos-shift-close'],
    },
    {
      name: 'كل يوم عند المدير',
      steps: ['sales/pos-shifts-review'],
    },
  ],
}
