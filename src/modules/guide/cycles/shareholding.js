export default {
  module: 'shareholding',
  title: 'دورة المساهمين من البداية',
  keywords: ['مساهم', 'مساهمين', 'أسهم', 'سهم', 'شركاء', 'أرباح', 'بداية', 'افتتاحية', 'جمعية'],
  when: 'كل ما تحتاجه لإدارة المساهمين، من أول يوم في النظام حتى توزيع أرباح السنة. امشِ على الخطوات بالترتيب. إذا كان التجهيز معمولاً من قبل، فابدأ من «مساهم جديد».',
  phases: [
    {
      name: 'تجهيز مرة واحدة',
      note: 'يُعمل عند بداية استخدام النظام فقط.',
      steps: [
        'accounting/fiscal-year-create',
        'shareholding/share-value-set',
        'shareholding/profit-rates-set',
      ],
    },
    {
      name: 'نقل ما قبل النظام',
      note: 'لمن كان يعمل قبل النظام. التزم بهذا الترتيب، والأسهم آخرها. إذا كانت المنشأة جديدة فتجاوز هذه المرحلة.',
      steps: [
        'inventory/opening-stock',
        'accounting/opening-balances',
        'shareholding/opening-shares',
      ],
    },
    {
      name: 'مساهم جديد',
      note: 'كلما انضم مساهم، أو اشترى مساهم قديم أسهماً أخرى.',
      steps: ['shareholding/member-create', 'shareholding/shares-buy'],
    },
    {
      name: 'عند التنازل أو الخروج',
      steps: ['shareholding/member-exit'],
    },
    {
      name: 'آخر السنة',
      steps: ['shareholding/profits-distribute'],
    },
  ],
}
