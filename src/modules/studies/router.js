const studiesRoutes = [
  {
    path: 'studies',
    name: 'StudiesList',
    component: () => import('@/modules/studies/views/StudiesList.vue'),
    meta: { permission: 'studies.studies.view', pageTitle: 'الدراسات' },
  },
  {
    path: 'studies/:id(\\d+)',
    name: 'StudyPage',
    component: () => import('@/modules/studies/views/StudyPage.vue'),
    meta: { permission: 'studies.studies.view', pageTitle: 'الدراسة' },
  },
  {
    path: 'studies/prices',
    name: 'StudyPrices',
    component: () => import('@/modules/studies/views/PricesBoard.vue'),
    meta: { permission: 'studies.prices.view', pageTitle: 'الأسعار' },
  },
  {
    path: 'studies/requests',
    name: 'StudyRequests',
    component: () => import('@/modules/studies/views/RequestsPage.vue'),
    meta: { permission: 'studies.requests.view', pageTitle: 'الطلبات والعمولات' },
  },
  {
    path: 'studies/app',
    name: 'StudiesApp',
    component: () => import('@/modules/studies/views/AppSettingsPage.vue'),
    meta: {
      permission: ['studies.app.notify', 'studies.app.settings'],
      pageTitle: 'الإشعارات والإعدادات',
    },
  },
]

export default studiesRoutes
