// src/router/navigation.js
import accountingNav from '@/modules/accounting/menu'
import inventoryNav from '@/modules/inventory/menu'
import purchasingNav from '@/modules/purchasing/menu'
import salesNav from '@/modules/sales/menu'
import clinicNav from '@/modules/clinic/menu'
import {
  HomeIcon,
  Cog6ToothIcon,
  UsersIcon,
  ShieldCheckIcon,
  UserGroupIcon,
  DocumentTextIcon,
} from '@heroicons/vue/24/outline'

export const navigationMenu = [
  // ============================================
  // 1. الرئيسية
  // ============================================
  {
    name: 'الرئيسية',
    routeName: 'Dashboard',
    icon: HomeIcon,
    permission: 'dashboard.view',
  },

  // ============================================
  // 2. القطاع المالي
  // ============================================
  { isModuleHeader: true, label: 'الإدارة المالية' },
  ...accountingNav,

  // ============================================
  // 3. إدارة المبيعات ونقاط البيع
  // ============================================
  { isModuleHeader: true, label: 'إدارة المبيعات' },
  ...salesNav,

  // ============================================
  // 4. إدارة المشتريات والتوريد
  // ============================================
  { isModuleHeader: true, label: 'إدارة المشتريات' },
  ...purchasingNav,

  // ============================================
  // 5. سلسلة الإمداد (المخزون)
  // ============================================
  { isModuleHeader: true, label: 'سلسلة الإمداد' },
  ...inventoryNav,

  // ============================================
  // 6. الموارد البشرية
  // ============================================
  { isModuleHeader: true, label: 'الموارد البشرية' },
  {
    name: 'شؤون الموظفين',
    icon: UserGroupIcon,
    permission: 'hr.view',
    children: [
      { name: 'ملفات الموظفين', to: { path: '#' } },
      { name: 'الهيكل التنظيمي', to: { path: '#' } },
    ],
  },

  // ============================================
  // 7. العيادات والأرشفة الطبية
  // ============================================
  { isModuleHeader: true, label: 'العيادات والأرشفة الطبية' },
  ...clinicNav,

  // ============================================
  // 8. إدارة النظام
  // ============================================
  { isModuleHeader: true, label: 'إعدادات النظام' },
  {
    name: 'إدارة النظام',
    icon: Cog6ToothIcon,
    children: [
      {
        name: 'طلبات الدعم والمنح',
        routeName: 'GrantRequestsList',
        permission: 'grant_request.view',
        icon: DocumentTextIcon,
      },
      {
        name: 'المستخدمين',
        routeName: 'UsersList',
        permission: 'user.view',
        icon: UsersIcon,
      },
      {
        name: 'الصلاحيات',
        routeName: 'RolesList',
        permission: 'role.view',
        icon: ShieldCheckIcon,
      },
      {
        name: 'النسخ الاحتياطي',
        routeName: 'BackupsList',
        permission: 'backup.view',
      },
    ],
  },
]
