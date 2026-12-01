// src/modules/sales/router.js

// --- استيراد لوحة تحكم المبيعات ونقاط البيع (Lazy Loading) ---
const SalesDashboardView = () => import('./views/dashboard/SalesDashboardView.vue')

// --- استيراد شاشات فواتير المبيعات القياسية (Lazy Loading) ---
const SalesInvoicesListView = () => import('./views/invoices/SalesInvoicesListView.vue')
const SalesInvoiceFormView = () => import('./views/invoices/SalesInvoiceFormView.vue')

// --- استيراد شاشة إدارة العملاء (Lazy Loading) ---
const CustomersListView = () => import('./views/customers/CustomersList.vue')

// --- استيراد شاشات نقاط البيع والكاشير الموحد وإدارة الورديات (Lazy Loading) ---
const PosTerminalsView = () => import('./views/terminals/PosTerminalsView.vue')
const PosCashierView = () => import('./views/pos/PosCashierView.vue')
const PosShiftsView = () => import('./views/shifts/PosShiftsView.vue')

// مسار شاشة الكاشير المستقلة (خارج AppLayout لتعمل بكامل مساحة الشاشة بدون القوائم الجانبية)
export const salesPosStandaloneRoutes = [
  {
    path: '/pos',
    name: 'sales.pos.standalone',
    component: PosCashierView,
    meta: {
      requiresAuth: true,
      isPos: true,
      permission: 'sales.pos.access',
      pageTitle: 'نقطة البيع السريعة (POS)',
    },
  },
]

// مسارات موديول المبيعات داخل التطبيق (/app/sales/...)
export default [
  {
    path: 'sales',
    children: [
      // ==========================================
      // 0. لوحة تحكم المبيعات ونقاط البيع (Dashboard)
      // ==========================================
      {
        path: 'dashboard',
        name: 'sales.dashboard',
        component: SalesDashboardView,
        meta: {
          permission: 'sales.dashboard.view',
          pageTitle: 'لوحة تحكم المبيعات ونقاط البيع',
        },
      },

      // ==========================================
      // 1. فواتير المبيعات (Sales Invoices)
      // ==========================================
      {
        path: 'invoices',
        name: 'sales.invoices.index',
        component: SalesInvoicesListView,
        meta: {
          permission: 'sales.invoices.view',
          pageTitle: 'إدارة فواتير المبيعات',
        },
      },
      {
        path: 'invoices/create',
        name: 'sales.invoices.create',
        component: SalesInvoiceFormView,
        meta: {
          permission: 'sales.invoices.create',
          pageTitle: 'إصدار فاتورة مبيعات جديدة',
        },
      },
      {
        path: 'invoices/:id/edit',
        name: 'sales.invoices.edit',
        component: SalesInvoiceFormView,
        meta: {
          permission: 'sales.invoices.update',
          pageTitle: 'تعديل فاتورة مبيعات',
        },
      },
      {
        path: 'invoices/:id',
        name: 'sales.invoices.show',
        component: SalesInvoiceFormView,
        meta: {
          permission: 'sales.invoices.view',
          pageTitle: 'عرض تفاصيل فاتورة المبيعات',
        },
      },

      // ==========================================
      // 2. إدارة العملاء (Customers)
      // ==========================================
      {
        path: 'customers',
        name: 'sales.customers.index',
        component: CustomersListView,
        meta: {
          permission: 'core.partners.view',
          pageTitle: 'إدارة العملاء',
        },
      },

      // ==========================================
      // 3. نقطة البيع السريعة (POS) داخل التطبيق
      // ==========================================
      {
        path: 'pos',
        name: 'sales.pos.index',
        component: PosCashierView,
        meta: {
          isPos: true,
          permission: 'sales.pos.access',
          pageTitle: 'نقطة البيع السريعة (POS)',
        },
      },

      // ==========================================
      // 4. إعدادات نقاط البيع (POS Terminals)
      // ==========================================
      {
        path: 'terminals',
        name: 'sales.terminals.index',
        component: PosTerminalsView,
        meta: {
          permission: 'sales.terminals.view',
          pageTitle: 'إعدادات نقاط البيع (POS)',
        },
      },

      // ==========================================
      // 5. إدارة ومراقبة الورديات (POS Shifts)
      // ==========================================
      {
        path: 'shifts',
        name: 'sales.shifts.index',
        component: PosShiftsView,
        meta: {
          permission: 'sales.shifts.view',
          pageTitle: 'إدارة ومراقبة الورديات (POS Shifts)',
        },
      },
    ],
  },
]
