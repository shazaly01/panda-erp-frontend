import {
  HomeIcon,
  UsersIcon,
  ClipboardDocumentListIcon,
  ChartPieIcon,
  Cog6ToothIcon,
} from '@heroicons/vue/24/outline'

const shareholdingMenu = [
  {
    name: 'الرئيسية',
    routeName: 'ShareholdingHome',
    icon: HomeIcon,
    permission: 'shareholding.reports.view',
  },
  {
    name: 'المساهمون',
    routeName: 'ShareholdingMembers',
    icon: UsersIcon,
    permission: 'shareholding.members.view',
  },
  {
    name: 'الطلبات',
    routeName: 'ShareholdingRequests',
    icon: ClipboardDocumentListIcon,
    permission: 'shareholding.requests.view',
  },
  {
    name: 'توزيع الأرباح',
    routeName: 'ShareholdingDistribution',
    icon: ChartPieIcon,
    permission: 'shareholding.distributions.view',
  },
  {
    name: 'الإعدادات',
    routeName: 'ShareholdingSettings',
    icon: Cog6ToothIcon,
    permission: 'shareholding.share_terms.view',
  },
]

export default shareholdingMenu
