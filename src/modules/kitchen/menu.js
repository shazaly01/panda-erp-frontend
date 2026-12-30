import { FireIcon, UserGroupIcon, ChartBarIcon } from '@heroicons/vue/24/outline'

const kitchenMenu = [
  {
    name: 'الأقسام',
    routeName: 'KitchenSections',
    icon: FireIcon,
    permission: 'kitchen.sections.view',
  },
  {
    name: 'الطباخون',
    routeName: 'KitchenCooks',
    icon: UserGroupIcon,
    permission: 'kitchen.cooks.view',
  },
  {
    name: 'التقارير',
    routeName: 'KitchenReports',
    icon: ChartBarIcon,
    permission: 'kitchen.reports.view',
  },
]

export default kitchenMenu
