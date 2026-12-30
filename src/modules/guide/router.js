// الدليل متاح لكل مستخدم، وكل شرح يظهر لمن يملك صلاحية شاشته فقط (guideContent.js)
const guideRoutes = [
  {
    path: 'guide',
    name: 'GuideHome',
    component: () => import('@/modules/guide/views/GuideHome.vue'),
    meta: { pageTitle: 'دليل الاستخدام' },
  },
  {
    path: 'guide/cycles/:slug',
    name: 'GuideCycle',
    component: () => import('@/modules/guide/views/GuideCycle.vue'),
    meta: { pageTitle: 'دليل الاستخدام' },
  },
  {
    path: 'guide/:module/:slug',
    name: 'GuideArticle',
    component: () => import('@/modules/guide/views/GuideArticle.vue'),
    meta: { pageTitle: 'دليل الاستخدام' },
  },
]

export default guideRoutes
