// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { useAppStore } from '@/stores/appStore'
import {
  canAccessRoute,
  detectModuleFromRoute,
  resolveBestLandingTarget,
} from '@/core/navigation/accessResolver'

// --- استيراد التخطيطات الرئيسية (Layouts) ---
import AppLayout from '@/components/layout/AppLayout.vue'
import AuthLayout from '@/components/layout/AuthLayout.vue'

// --- استيراد المكونات بشكل كسول (Lazy Loading) للموديولات ---
const UsersList = () => import('@/views/users/UsersList.vue')
const RolesList = () => import('@/views/roles/RolesList.vue')
const BackupsList = () => import('@/views/settings/BackupsList.vue')
const UnauthorizedView = () => import('@/views/errors/UnauthorizedView.vue')

// --- استيراد مكونات موديول طلبات الدعم والمنح ---
const GrantRequestsList = () => import('@/views/grantRequests/GrantRequestsListView.vue')
const GrantRequestFormView = () => import('@/views/grantRequests/GrantRequestFormView.vue')
const GrantRequestPrintView = () => import('@/views/grantRequests/GrantRequestPrintView.vue')

// --- استيراد شاشات الطباعة المستقلة للسندات والتقارير المالية ---
const VoucherPrintModal = () =>
  import('@/modules/accounting/views/vouchers/components/VoucherPrintModal.vue')
const ExpensesReportPrintView = () =>
  import('@/modules/accounting/views/vouchers/ExpensesReportPrintView.vue')

// --- استيراد مكونات التوثيق الجديدة المنفصلة مع الحفاظ على الهيكلية العالمية ---
const RegisterView = () => import('@/views/RegisterView.vue')
const ForgotPasswordView = () => import('@/views/ForgotPasswordView.vue')
const ResetPasswordView = () => import('@/views/ResetPasswordView.vue')

// --- استيراد الصفحات الأساسية الثابتة ---
import LoginView from '@/views/LoginView.vue'
import DashboardView from '@/views/dashboard/DashboardView.vue'

// ==============================================================
// 🌟 استيراد مسارات الموديولات (المحاسبة، الموارد البشرية، المخازن، المشتريات، المبيعات، العيادات)
// ==============================================================
import accountingRoutes, { accountingStandaloneRoutes } from '@/modules/accounting/router'
import { hrDashboardRoutes, hrPublicRoutes } from '@/modules/hr/router'
import inventoryRoutes from '@/modules/inventory/router'
import purchasingRoutes from '@/modules/purchasing/router'
import salesRoutes, { salesPosStandaloneRoutes } from '@/modules/sales/router'
import loyaltyRoutes from '@/modules/loyalty/router'
import clinicRoutes from '@/modules/clinic/router'
import shareholdingRoutes, { shareholdingStandaloneRoutes } from '@/modules/shareholding/router'
import projectsRoutes from '@/modules/projects/router'
import kitchenRoutes from '@/modules/kitchen/router'
import studiesRoutes from '@/modules/studies/router'
import guideRoutes from '@/modules/guide/router'

const routes = [
  // --- المسارات العامة (لا تتطلب مصادقة) ---
  {
    path: '/',
    component: AuthLayout,
    meta: { requiresGuest: true },
    children: [
      { path: 'login', name: 'Login', component: LoginView },
      { path: 'register', name: 'Register', component: RegisterView },
      { path: 'forgot-password', name: 'ForgotPassword', component: ForgotPasswordView },
      { path: 'reset-password', name: 'ResetPassword', component: ResetPasswordView },
      { path: '', redirect: '/login' },
    ],
  },

  // --- مسارات الطباعة المستقلة (خارج AppLayout لتعمل كصفحات بيور تماماً بدون القوائم) ---
  {
    path: '/grant-requests/:id/print',
    name: 'GrantRequestPrint',
    component: GrantRequestPrintView,
    meta: { requiresAuth: true, permission: 'grant_request.print' },
  },
  {
    path: '/accounting/vouchers/:id/print',
    name: 'VoucherPrint',
    component: VoucherPrintModal,
    meta: { requiresAuth: true },
  },
  {
    path: '/accounting/reports/expenses/print',
    name: 'ExpensesReportPrint',
    component: ExpensesReportPrintView,
    meta: { requiresAuth: true },
  },
  ...shareholdingStandaloneRoutes,

  // --- المسارات المحمية (تتطلب مصادقة وتعمل داخل AppLayout) ---
  {
    path: '/app',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: DashboardView,
        meta: { permission: 'dashboard.view' },
      },
      {
        path: 'unauthorized',
        name: 'Unauthorized',
        component: UnauthorizedView,
      },

      // ==============================================================
      // 🌟 دمج مسارات الموديولات هنا كأبناء لـ AppLayout
      // ==============================================================
      ...accountingRoutes,
      ...hrDashboardRoutes,
      ...inventoryRoutes,
      ...purchasingRoutes,
      ...salesRoutes,
      ...loyaltyRoutes,
      ...clinicRoutes,
      ...shareholdingRoutes,
      ...projectsRoutes,
      ...kitchenRoutes,
      ...studiesRoutes,
      ...guideRoutes,

      // --- مسارات طلبات الدعم والمنح المؤسسية ---
      {
        path: 'grant-requests',
        name: 'GrantRequestsList',
        component: GrantRequestsList,
        meta: { permission: 'grant_request.view' },
      },
      {
        path: 'grant-requests/create',
        name: 'GrantRequestCreate',
        component: GrantRequestFormView,
        meta: { permission: 'grant_request.create' },
      },
      {
        path: 'grant-requests/:id/edit',
        name: 'GrantRequestEdit',
        component: GrantRequestFormView,
        meta: { permission: 'grant_request.update' },
      },

      {
        path: 'users',
        name: 'UsersList',
        component: UsersList,
        meta: { permission: 'user.view' },
      },
      {
        path: 'roles',
        name: 'RolesList',
        component: RolesList,
        meta: { permission: 'role.view' },
      },
      {
        path: 'settings/backups',
        name: 'BackupsList',
        component: BackupsList,
        meta: { permission: 'backup.view' },
      },
      {
        path: '',
        redirect: () => {
          const authStore = useAuthStore()
          const appStore = useAppStore()
          return resolveBestLandingTarget(authStore, appStore, router)
        },
      },
    ],
  },

  ...accountingStandaloneRoutes,
  ...salesPosStandaloneRoutes,
  ...hrPublicRoutes,
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// --- حارس التنقل العام (Global Navigation Guard) ---
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  const appStore = useAppStore()

  const requiresAuth = to.matched.some((record) => record.meta?.requiresAuth)
  const requiresGuest = to.matched.some((record) => record.meta?.requiresGuest)

  if (requiresAuth) {
    if (!authStore.isAuthenticated) {
      authStore.returnUrl = to.fullPath
      next({ name: 'Login' })
      return
    }

    if (!canAccessRoute(to, authStore)) {
      console.warn(
        `Access denied to route "${String(to.name || to.path)}" due to missing permission.`,
      )

      // عند الدخول الأولي عبر رابط محفوظ (مثل /app/dashboard) بدون صلاحية، نوجّه لأول شاشة متاحة
      if (!from.name && to.name === 'Dashboard') {
        next(resolveBestLandingTarget(authStore, appStore, router))
      } else {
        next({ name: 'Unauthorized' })
      }
      return
    }

    // مزامنة الموديول النشط تلقائياً عند التنقل المباشر إلى أي مسار تابع لموديول
    const detectedModule = detectModuleFromRoute(to)
    if (detectedModule && appStore.activeModule !== detectedModule) {
      appStore.setActiveModule(detectedModule)
    }

    next()
  } else if (requiresGuest && authStore.isAuthenticated) {
    next(resolveBestLandingTarget(authStore, appStore, router))
  } else {
    next()
  }
})

export default router
