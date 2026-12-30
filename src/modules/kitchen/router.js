const kitchenRoutes = [
  {
    path: 'kitchen',
    name: 'KitchenSections',
    component: () => import('@/modules/kitchen/views/SectionsBoard.vue'),
    meta: { permission: 'kitchen.sections.view', pageTitle: 'أقسام الإنتاج' },
  },
  {
    path: 'kitchen/cooks',
    name: 'KitchenCooks',
    component: () => import('@/modules/kitchen/views/CooksList.vue'),
    meta: { permission: 'kitchen.cooks.view', pageTitle: 'الطباخون' },
  },
  {
    path: 'kitchen/reports',
    name: 'KitchenReports',
    component: () => import('@/modules/kitchen/views/KitchenReports.vue'),
    meta: { permission: 'kitchen.reports.view', pageTitle: 'تقارير الإنتاج' },
  },
]

export default kitchenRoutes
