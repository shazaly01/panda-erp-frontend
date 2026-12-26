const shareholdingRoutes = [
  {
    path: 'shareholding',
    name: 'ShareholdingHome',
    component: () => import('@/modules/shareholding/views/home/ShareholdingHome.vue'),
    meta: { permission: 'shareholding.reports.view', pageTitle: 'المساهمون' },
  },
  {
    path: 'shareholding/members',
    name: 'ShareholdingMembers',
    component: () => import('@/modules/shareholding/views/members/MembersList.vue'),
    meta: { permission: 'shareholding.members.view', pageTitle: 'المساهمون' },
  },
  {
    path: 'shareholding/members/:id(\\d+)',
    name: 'ShareholdingMember',
    component: () => import('@/modules/shareholding/views/members/MemberPage.vue'),
    meta: { permission: 'shareholding.members.view', pageTitle: 'صفحة المساهم' },
  },
  {
    path: 'shareholding/requests',
    name: 'ShareholdingRequests',
    component: () => import('@/modules/shareholding/views/requests/RequestsList.vue'),
    meta: { permission: 'shareholding.requests.view', pageTitle: 'طلبات المساهمين' },
  },
  {
    path: 'shareholding/distribution',
    name: 'ShareholdingDistribution',
    component: () => import('@/modules/shareholding/views/distribution/DistributionPage.vue'),
    meta: { permission: 'shareholding.distributions.view', pageTitle: 'توزيع الأرباح' },
  },
  {
    path: 'shareholding/settings',
    name: 'ShareholdingSettings',
    component: () => import('@/modules/shareholding/views/settings/ShareholdingSettings.vue'),
    meta: { permission: 'shareholding.share_terms.view', pageTitle: 'إعدادات المساهمين' },
  },
]

// تُطبع في صفحة مستقلة بلا قوائم
export const shareholdingStandaloneRoutes = [
  {
    path: '/shareholding/certificates/:id(\\d+)/print',
    name: 'ShareCertificatePrint',
    component: () => import('@/modules/shareholding/views/members/ShareCertificatePrint.vue'),
    meta: { requiresAuth: true, permission: 'shareholding.members.view' },
  },
]

export default shareholdingRoutes
