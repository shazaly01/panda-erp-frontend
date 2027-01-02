// src/core/menus/modules.js
import {
  BanknotesIcon,
  ReceiptPercentIcon,
  UserGroupIcon,
  CubeIcon,
  ShoppingCartIcon,
  HeartIcon,
  ChartPieIcon,
  BriefcaseIcon,
  FireIcon,
  LightBulbIcon,
} from '@heroicons/vue/24/outline'

// أسماء الموديولات وأيقوناتها كما تظهر في الشريط العلوي وفي دليل الاستخدام
export const erpModules = [
  { key: 'accounting', label: 'المحاسبة', icon: BanknotesIcon },
  { key: 'sales', label: 'المبيعات', icon: ReceiptPercentIcon },
  { key: 'purchasing', label: 'المشتريات', icon: ShoppingCartIcon },
  { key: 'inventory', label: 'المخازن', icon: CubeIcon },
  { key: 'hr', label: 'الموارد البشرية', icon: UserGroupIcon },
  { key: 'clinic', label: 'العيادات', icon: HeartIcon },
  { key: 'shareholding', label: 'المساهمون', icon: ChartPieIcon },
  { key: 'projects', label: 'المشاريع', icon: BriefcaseIcon },
  { key: 'kitchen', label: 'الإنتاج', icon: FireIcon },
  { key: 'studies', label: 'دراسات الجدوى', icon: LightBulbIcon },
]
