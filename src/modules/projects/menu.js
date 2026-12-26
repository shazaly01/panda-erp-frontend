import { BriefcaseIcon, WalletIcon } from '@heroicons/vue/24/outline'

const projectsMenu = [
  {
    name: 'المشاريع',
    routeName: 'ProjectsList',
    icon: BriefcaseIcon,
    permission: 'projects.projects.view',
  },
  {
    name: 'مستحقات المشرفين',
    routeName: 'ProjectSupervisors',
    icon: WalletIcon,
    permission: 'projects.settlements.view',
  },
]

export default projectsMenu
