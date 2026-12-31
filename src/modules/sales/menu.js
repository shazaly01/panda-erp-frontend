// src/modules/sales/menu.js
import {
  BanknotesIcon,
  ClockIcon,
  Cog6ToothIcon,
  ComputerDesktopIcon,
  DocumentTextIcon,
  GiftIcon,
  KeyIcon,
  PresentationChartLineIcon,
  ScaleIcon,
  Squares2X2Icon,
  StarIcon,
  UserGroupIcon,
  UsersIcon,
} from '@heroicons/vue/24/outline'

export default [
  // --- 0. لوحة تحكم المبيعات ---
  {
    name: 'لوحة تحكم المبيعات',
    routeName: 'sales.dashboard',
    icon: PresentationChartLineIcon,
    permission: 'sales.dashboard.view',
  },

  // --- 1. البيانات الأساسية ---
  {
    name: 'البيانات الأساسية',
    icon: Squares2X2Icon,
    permission: 'core.partners.view',
    children: [
      {
        name: 'إدارة العملاء',
        routeName: 'sales.customers.index',
        icon: UsersIcon,
        permission: 'core.partners.view',
      },
      {
        name: 'إعدادات نقاط البيع',
        routeName: 'sales.terminals.index',
        icon: Cog6ToothIcon,
        permission: 'sales.terminals.view',
      },
    ],
  },

  // --- 2. العمليات ---
  {
    name: 'العمليات',
    icon: BanknotesIcon,
    permission: 'sales.invoices.view',
    children: [
      {
        name: 'فواتير المبيعات',
        routeName: 'sales.invoices.index',
        icon: DocumentTextIcon,
        permission: 'sales.invoices.view',
      },
      {
        name: 'نقطة البيع السريعة (POS)',
        routeName: 'sales.pos.standalone',
        icon: ComputerDesktopIcon,
        permission: 'sales.pos.access',
      },
      {
        name: 'إدارة الورديات',
        routeName: 'sales.shifts.index',
        icon: ClockIcon,
        permission: 'sales.shifts.view',
      },
    ],
  },

  // --- 3. ولاء العملاء (ميزة اختيارية لا تظهر إلا لمن فعّلها) ---
  {
    name: 'ولاء العملاء',
    icon: StarIcon,
    module: 'loyalty',
    children: [
      {
        name: 'العروض',
        routeName: 'LoyaltyOffers',
        icon: GiftIcon,
        permission: 'loyalty.offers.view',
      },
      {
        name: 'الأعضاء',
        routeName: 'LoyaltyMembers',
        icon: UserGroupIcon,
        permission: 'loyalty.members.view',
      },
      {
        name: 'تقارير الولاء',
        routeName: 'LoyaltyReports',
        icon: ScaleIcon,
        permission: 'loyalty.reports.view',
      },
      {
        name: 'إعدادات الولاء',
        routeName: 'LoyaltySettings',
        icon: Cog6ToothIcon,
        permission: ['loyalty.settings.view', 'loyalty.segments.view'],
      },
      {
        name: 'رمز الموافقة',
        routeName: 'LoyaltyApprovalPin',
        icon: KeyIcon,
        permission: 'loyalty.redemptions.approve',
      },
    ],
  },
]
