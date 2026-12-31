// الولاء ميزة اختيارية: module في meta يخفي شاشاته عمّن لم يفعّلها
const screen = (path, name, component, permission, pageTitle) => ({
  path: `sales/loyalty/${path}`,
  name,
  component,
  meta: { module: 'loyalty', permission, pageTitle },
})

const loyaltyRoutes = [
  screen(
    'offers',
    'LoyaltyOffers',
    () => import('@/modules/loyalty/views/OffersList.vue'),
    'loyalty.offers.view',
    'العروض',
  ),
  screen(
    'offers/new',
    'LoyaltyOfferCreate',
    () => import('@/modules/loyalty/views/OfferForm.vue'),
    'loyalty.offers.create',
    'عرض جديد',
  ),
  screen(
    'offers/:id(\\d+)',
    'LoyaltyOfferEdit',
    () => import('@/modules/loyalty/views/OfferForm.vue'),
    'loyalty.offers.view',
    'العرض',
  ),
  screen(
    'members',
    'LoyaltyMembers',
    () => import('@/modules/loyalty/views/MembersList.vue'),
    'loyalty.members.view',
    'أعضاء الولاء',
  ),
  screen(
    'members/:id(\\d+)',
    'LoyaltyMember',
    () => import('@/modules/loyalty/views/MemberDetails.vue'),
    'loyalty.members.view',
    'العضو',
  ),
  screen(
    'reports',
    'LoyaltyReports',
    () => import('@/modules/loyalty/views/LoyaltyReports.vue'),
    'loyalty.reports.view',
    'تقارير الولاء',
  ),
  screen(
    'settings',
    'LoyaltySettings',
    () => import('@/modules/loyalty/views/LoyaltySettings.vue'),
    ['loyalty.settings.view', 'loyalty.segments.view'],
    'إعدادات الولاء',
  ),
  screen(
    'approval-pin',
    'LoyaltyApprovalPin',
    () => import('@/modules/loyalty/views/ApprovalPin.vue'),
    'loyalty.redemptions.approve',
    'رمز الموافقة',
  ),
]

export default loyaltyRoutes
