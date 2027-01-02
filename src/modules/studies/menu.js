import {
  BanknotesIcon,
  Cog6ToothIcon,
  InboxArrowDownIcon,
  LightBulbIcon,
} from '@heroicons/vue/24/outline'

const studiesMenu = [
  {
    name: 'الدراسات',
    routeName: 'StudiesList',
    icon: LightBulbIcon,
    permission: 'studies.studies.view',
  },
  {
    name: 'الأسعار',
    routeName: 'StudyPrices',
    icon: BanknotesIcon,
    permission: 'studies.prices.view',
  },
  {
    name: 'الطلبات والعمولات',
    routeName: 'StudyRequests',
    icon: InboxArrowDownIcon,
    permission: 'studies.requests.view',
  },
  {
    name: 'الإشعارات والإعدادات',
    routeName: 'StudiesApp',
    icon: Cog6ToothIcon,
    permission: ['studies.app.notify', 'studies.app.settings'],
  },
]

export default studiesMenu
