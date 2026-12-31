export default {
  title: 'كيف أنقل عضواً إلى شريحة أخرى؟',
  screen: 'LoyaltyMembers',
  permission: 'loyalty.members.transfer',
  keywords: ['نقل', 'شريحة', 'عضو', 'تغيير الشريحة', 'ولاء'],
  when: 'عندما يتغير وضع العميل، مثل من صار تاجر جملة.',
  steps: [
    {
      text: 'ابحث عن العضو باسمه أو هاتفه وافتح صفحته.',
      action: 'type',
      target: 'الاسم أو الهاتف أو رقم العضو',
      example: '0912345678',
    },
    { text: 'اضغط «نقل إلى شريحة».', action: 'click', target: 'نقل إلى شريحة' },
    { text: 'اختر «الشريحة الجديدة».', action: 'select', target: 'الشريحة الجديدة' },
    { text: 'اكتب «السبب».', action: 'type', target: 'السبب', example: 'فتح محلاً' },
    { text: 'أكّد النقل.', action: 'click', target: 'نقل' },
  ],
  result:
    'تشمله عروض شريحته الجديدة من الآن، ونقاطه تبقى كما هي. النقل محفوظ في صفحته باسم من نقله.',
}
