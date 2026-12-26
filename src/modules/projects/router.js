const projectsRoutes = [
  {
    path: 'projects',
    name: 'ProjectsList',
    component: () => import('@/modules/projects/views/ProjectsList.vue'),
    meta: { permission: 'projects.projects.view', pageTitle: 'المشاريع' },
  },
  {
    path: 'projects/supervisors',
    name: 'ProjectSupervisors',
    component: () => import('@/modules/projects/views/SupervisorBalances.vue'),
    meta: { permission: 'projects.settlements.view', pageTitle: 'مستحقات المشرفين' },
  },
  {
    path: 'projects/:id(\\d+)',
    name: 'ProjectPage',
    component: () => import('@/modules/projects/views/ProjectPage.vue'),
    meta: { permission: 'projects.projects.view', pageTitle: 'صفحة المشروع' },
  },
]

export default projectsRoutes
