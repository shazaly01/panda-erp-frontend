// src/modules/hr/router.js

// ==========================================
// 0. لوحة تحكم الموارد البشرية (Dashboard)
// ==========================================
const HRDashboardView = () => import('./views/dashboard/HRDashboardView.vue')

// ==========================================
// 1. إعدادات الموارد البشرية (الهيكل والورديات)
// ==========================================
const DepartmentsList = () => import('./views/departments/DepartmentsList.vue')
const PositionsList = () => import('./views/positions/PositionsList.vue')
const ShiftsList = () => import('./views/shifts/ShiftsList.vue')

// 🌟 إضافات الجدولة الذكية (قوالب دورات العمل)
const WorkingSchedulesList = () => import('./views/working-schedules/WorkingSchedulesList.vue')
const WorkingScheduleFormPage = () =>
  import('./views/working-schedules/WorkingScheduleFormPage.vue')

// ==========================================
// 2. شؤون الموظفين والعقود
// ==========================================
const EmployeesList = () => import('./views/employees/EmployeesList.vue')
const EmployeeFormPage = () => import('./views/employees/EmployeeFormPage.vue')
const EmployeeProfile = () => import('./views/employees/EmployeeProfile.vue')

// النقل والترقية وإنهاء الخدمة
const EmployeeActionsList = () => import('./views/employee-actions/EmployeeActionsList.vue')
const EmployeeActionPrint = () => import('./views/employee-actions/EmployeeActionPrint.vue')

const ContractsList = () => import('./views/contracts/ContractsList.vue')
const ContractFormPage = () => import('./views/contracts/ContractFormPage.vue')
// 🌟 إضافات منظومة التدريب الأكاديمي
const InternshipApplicationsList = () =>
  import('./views/internships/InternshipApplicationsList.vue')

// ==========================================
// 3. الحضور والطلبات والعمليات
// ==========================================
const AttendanceList = () => import('./views/attendance/AttendanceLogList.vue')
const AttendanceSummaryPrint = () => import('./views/attendance/AttendanceSummaryPrint.vue')
const DepartmentMonthlyAttendancePrint = () =>
  import('./views/attendance/DepartmentMonthlyAttendancePrint.vue')
const TeamAttendancePage = () => import('./views/attendance/TeamAttendancePage.vue')
const LeavesList = () => import('./views/leaves/LeavesList.vue')
const LeaveSettings = () => import('./views/leaves/LeaveSettings.vue')
const MyRequests = () => import('./views/my-requests/MyRequests.vue')
const LoansList = () => import('./views/loans/LoansList.vue')
const CustodiesList = () => import('./views/custodies/CustodiesList.vue')
const EmployeeCustodiesPrint = () => import('./views/custodies/EmployeeCustodiesPrint.vue')

// 🌟 منظومة اللوائح والمخالفات والجزاءات التأديبية
const ViolationTypesList = () => import('./views/disciplinary/ViolationTypesList.vue')
const DisciplinaryActionsList = () => import('./views/disciplinary/DisciplinaryActionsList.vue')

// تقييم الأداء الشهري
const TeamRating = () => import('./views/appraisals/TeamRating.vue')
const AppraisalResults = () => import('./views/appraisals/AppraisalResults.vue')
const AppraisalPolicyPage = () => import('./views/appraisals/AppraisalPolicyPage.vue')
const AppraisalPrint = () => import('./views/appraisals/AppraisalPrint.vue')

// 🌟 إضافات الجدولة الذكية (التجاوزات الفردية والطوارئ)
const ShiftOverridesList = () => import('./views/schedules/ShiftOverridesList.vue')
const CalendarExceptionsList = () => import('./views/schedules/CalendarExceptionsList.vue')

// 🌟 إضافة شاشة أكواد الإنترنت
const InternetVouchersList = () => import('./views/internet_vouchers/InternetVouchersList.vue')
// 🌟 إضافات منظومة أذونات الخروج المؤقت والأمن والسلامة
const LeavePassesList = () => import('./views/leave-passes/LeavePassesList.vue')
const EmergencyMuster = () => import('./views/leave-passes/EmergencyMuster.vue')
// 🌟 إضافة منظومة إدارة سجلات الزوار والبوابات الأمنية
const VisitorsList = () => import('./views/visitors/VisitorsList.vue')

// ==========================================
// 4. الرواتب والأجور
// ==========================================
const SalaryRulesList = () => import('./views/payroll/SalaryRulesList.vue')
const SalaryStructuresList = () => import('./views/payroll/SalaryStructuresList.vue')
const SalaryStructureForm = () => import('./views/payroll/SalaryStructureFormPage.vue')

const PayGroupsList = () => import('./views/pay-groups/PayGroupsList.vue')
const PayPeriodsList = () => import('./views/pay-periods/PayPeriodsList.vue')

const OvertimePoliciesList = () => import('./views/overtime-policies/OvertimePoliciesList.vue')
const OvertimePolicyFormPage = () => import('./views/overtime-policies/OvertimePolicyFormPage.vue')

const PayrollInputsList = () => import('./views/payroll/PayrollInputsList.vue')
const PayrollBatchesList = () => import('./views/payroll/batches/PayrollBatchesList.vue')

export const hrDashboardRoutes = [
  {
    path: 'hr',
    children: [
      // --- لوحة تحكم الموارد البشرية ---
      {
        path: 'dashboard',
        name: 'hr.dashboard',
        component: HRDashboardView,
        meta: {
          permission: 'hr.dashboard.view',
          pageTitle: 'لوحة تحكم الموارد البشرية وشؤون الموظفين',
        },
      },

      // --- شؤون الموظفين ---
      {
        path: 'employees',
        name: 'EmployeesList',
        component: EmployeesList,
        meta: { permission: 'hr.employees.view' },
      },
      {
        path: 'employees/create',
        name: 'employees.create',
        component: EmployeeFormPage,
        meta: { permission: 'hr.employees.create' },
      },
      {
        path: 'employees/:id',
        name: 'EmployeeProfile',
        component: EmployeeProfile,
        meta: { permission: 'hr.employees.view' },
      },
      {
        path: 'employees/:id/edit',
        name: 'employees.edit',
        component: EmployeeFormPage,
        meta: { permission: 'hr.employees.update' },
      },
      {
        path: 'employee-actions',
        name: 'hr.employee-actions',
        component: EmployeeActionsList,
        meta: { permission: 'hr.employee_actions.view', pageTitle: 'الإجراءات الوظيفية' },
      },
      {
        path: 'employee-actions/:id/print',
        name: 'hr.employee-actions.print',
        component: EmployeeActionPrint,
        meta: {
          permission: 'hr.employee_actions.view',
          title: 'طباعة قرار وظيفي',
          layout: 'blank',
        },
      },

      // --- إدارة التدريب والمتدربين (لوحة التحكم) ---
      {
        path: 'internship-applications',
        name: 'InternshipApplicationsList',
        component: InternshipApplicationsList,
        meta: {
          permission: [
            'hr.internship_applications.view_pending',
            'hr.internship_applications.view_active',
            'hr.internship_applications.view_completed',
            'hr.internship_applications.view_rejected',
          ],
        },
      },

      // --- العقود ---
      {
        path: 'contracts',
        name: 'ContractsList',
        component: ContractsList,
        meta: { permission: 'hr.contracts.view' },
      },
      {
        path: 'contracts/create',
        name: 'contracts.create',
        component: ContractFormPage,
        meta: { permission: 'hr.contracts.manage' },
      },
      {
        path: 'contracts/:id/edit',
        name: 'contracts.edit',
        component: ContractFormPage,
        meta: { permission: 'hr.contracts.manage' },
      },

      // --- الحضور والعمليات والجدولة الذكية ---
      {
        path: 'attendance',
        name: 'AttendanceList',
        component: AttendanceList,
        meta: { permission: 'hr.attendance.view' },
      },
      {
        path: '/hr/attendance/kiosk',
        name: 'attendance.kiosk',
        component: () => import('@/modules/hr/views/attendance/AttendanceKiosk.vue'),
        meta: {
          title: 'شاشة الاستقبال - الباركود',
        },
      },
      {
        path: 'leave-passes/gate',
        name: 'GateDashboard',
        component: () => import('@/modules/hr/views/leave-passes/GateDashboard.vue'),
        meta: { permission: 'hr_leave_passes.gate_check' },
      },

      {
        path: 'attendance/summary-print',
        name: 'hr.attendance.summary.print',
        component: AttendanceSummaryPrint,
        meta: {
          title: 'طباعة الحضور',
          layout: 'blank',
        },
      },
      {
        path: 'attendance/department-monthly-print',
        name: 'hr.attendance.department-monthly.print',
        component: DepartmentMonthlyAttendancePrint,
        meta: {
          title: 'طباعة كشف الحضور الشهري للقسم',
          layout: 'blank',
        },
      },

      {
        path: 'team-attendance',
        name: 'TeamAttendance',
        component: TeamAttendancePage,
        meta: { permission: 'hr.team_attendance.manage' },
      },

      {
        path: 'leaves',
        name: 'LeavesList',
        component: LeavesList,
        meta: { permission: ['hr.leaves.view', 'hr.leaves.manage'] },
      },
      {
        path: 'leave-settings',
        name: 'LeaveSettings',
        component: LeaveSettings,
        meta: { permission: ['hr.leaves.view', 'hr.leaves.manage'] },
      },
      {
        path: 'my-requests',
        name: 'MyRequests',
        component: MyRequests,
        meta: { permission: ['hr.leaves.request', 'hr.loans.request'] },
      },
      {
        path: 'loans',
        name: 'LoansList',
        component: LoansList,
        meta: { permission: ['hr.loans.view', 'hr.loans.manage'] },
      },
      {
        path: 'custodies',
        name: 'CustodiesList',
        component: CustodiesList,
        meta: {
          permission: 'hr.custodies.view',
          pageTitle: 'العهد العينية',
        },
      },
      {
        path: 'custodies/employee/:id/print',
        name: 'hr.custodies.employee.print',
        component: EmployeeCustodiesPrint,
        meta: {
          permission: 'hr.custodies.view',
          title: 'طباعة عهد الموظف',
          layout: 'blank',
        },
      },
      {
        path: 'disciplinary-actions',
        name: 'DisciplinaryActionsList',
        component: DisciplinaryActionsList,
        meta: {
          pageTitle: 'سجل المخالفات والجزاءات التأديبية',
        },
      },

      // --- تقييم الأداء ---
      {
        path: 'appraisals/team',
        name: 'hr.appraisals.team',
        component: TeamRating,
        meta: { permission: 'hr.appraisals.rate', pageTitle: 'تقييم فريقي' },
      },
      {
        path: 'appraisals',
        name: 'hr.appraisals.results',
        component: AppraisalResults,
        meta: { permission: 'hr.appraisals.view', pageTitle: 'نتائج التقييم' },
      },
      {
        path: 'appraisals/policy',
        name: 'hr.appraisals.policy',
        component: AppraisalPolicyPage,
        meta: { permission: 'hr.appraisals.manage', pageTitle: 'إعداد تقييم الأداء' },
      },
      {
        path: 'appraisals/print',
        name: 'hr.appraisals.print',
        component: AppraisalPrint,
        meta: { permission: 'hr.appraisals.view', title: 'طباعة نتائج التقييم', layout: 'blank' },
      },
      {
        path: 'appraisals/employees/:id/print',
        name: 'hr.appraisals.employee.print',
        component: AppraisalPrint,
        meta: { permission: 'hr.appraisals.view', title: 'طباعة تقييم موظف', layout: 'blank' },
      },

      {
        path: 'shift-overrides',
        name: 'ShiftOverridesList',
        component: ShiftOverridesList,
        meta: { permission: 'hr.shift_overrides.view' },
      },
      {
        path: 'calendar-exceptions',
        name: 'CalendarExceptionsList',
        component: CalendarExceptionsList,
        meta: { permission: 'hr.calendar_exceptions.view' },
      },

      {
        path: 'internet-vouchers',
        name: 'InternetVouchersList',
        component: InternetVouchersList,
        meta: { permission: 'internet_vouchers.view' },
      },

      // --- أذونات الخروج المؤقت والسلامة الصناعية (HSE) ---
      {
        path: 'leave-passes',
        name: 'LeavePassesList',
        component: LeavePassesList,
        meta: { permission: 'hr_leave_passes.view' },
      },
      {
        path: 'leave-passes/emergency-muster',
        name: 'EmergencyMuster',
        component: EmergencyMuster,
        meta: { permission: 'hr_leave_passes.view' },
      },
      {
        path: 'visitors',
        name: 'VisitorsList',
        component: VisitorsList,
        meta: { permission: 'hr_visitors.view' },
      },

      // --- الرواتب والمدخلات ---
      {
        path: 'payroll-inputs',
        name: 'PayrollInputsList',
        component: PayrollInputsList,
        meta: { permission: 'hr.payroll_inputs.view' },
      },
      {
        path: 'payroll-batches',
        name: 'PayrollBatchesList',
        component: PayrollBatchesList,
        meta: { permission: 'hr.payroll.view' },
      },

      // --- الإعدادات (الهيكل التنظيمي) ---
      {
        path: 'departments',
        name: 'DepartmentsList',
        component: DepartmentsList,
        meta: { permission: 'hr.departments.view' },
      },
      {
        path: 'positions',
        name: 'PositionsList',
        component: PositionsList,
        meta: { permission: 'hr.positions.view' },
      },

      // --- الإعدادات (الجدولة والورديات) ---
      {
        path: 'shifts',
        name: 'ShiftsList',
        component: ShiftsList,
        meta: { permission: 'hr.shifts.view' },
      },
      {
        path: 'working-schedules',
        name: 'WorkingSchedulesList',
        component: WorkingSchedulesList,
        meta: { permission: 'hr.working_schedules.view' },
      },
      {
        path: 'working-schedules/create',
        name: 'working-schedules.create',
        component: WorkingScheduleFormPage,
        meta: { permission: 'hr.working_schedules.create' },
      },
      {
        path: 'working-schedules/:id/edit',
        name: 'working-schedules.edit',
        component: WorkingScheduleFormPage,
        meta: { permission: 'hr.working_schedules.update' },
      },

      // --- الإعدادات (هياكل وقواعد الرواتب واللوائح) ---
      {
        path: 'salary-rules',
        name: 'SalaryRulesList',
        component: SalaryRulesList,
        meta: { permission: 'hr.settings.manage' },
      },
      {
        path: 'salary-structures',
        name: 'SalaryStructuresList',
        component: SalaryStructuresList,
        meta: { permission: 'hr.settings.manage' },
      },
      {
        path: 'salary-structures/create',
        name: 'salary-structures.create',
        component: SalaryStructureForm,
        meta: { permission: 'hr.settings.manage' },
      },
      {
        path: 'salary-structures/:id/edit',
        name: 'salary-structures.edit',
        component: SalaryStructureForm,
        meta: { permission: 'hr.settings.manage' },
      },
      {
        path: 'pay-groups',
        name: 'PayGroupsList',
        component: PayGroupsList,
        meta: { permission: 'hr.pay_groups.view' },
      },
      {
        path: 'pay-periods',
        name: 'PayPeriodsList',
        component: PayPeriodsList,
        meta: { permission: 'hr.pay_periods.view' },
      },
      {
        path: 'overtime-policies',
        name: 'OvertimePoliciesList',
        component: OvertimePoliciesList,
        meta: { permission: 'hr.overtime_policies.view' },
      },
      {
        path: 'overtime-policies/create',
        name: 'overtime-policies.create',
        component: OvertimePolicyFormPage,
        meta: { permission: 'hr.overtime_policies.manage' },
      },
      {
        path: 'overtime-policies/:id/edit',
        name: 'overtime-policies.edit',
        component: OvertimePolicyFormPage,
        meta: { permission: 'hr.overtime_policies.manage' },
      },
      {
        path: 'violation-types',
        name: 'ViolationTypesList',
        component: ViolationTypesList,
        meta: {
          permission: 'hr.settings.manage',
          pageTitle: 'لوائح المخالفات وسلالم الجزاءات',
        },
      },
    ],
  },
]

export const hrPublicRoutes = [
  {
    path: '/register-visit',
    name: 'PublicVisitorRegister',
    component: () => import('@/modules/hr/views/visitors/PublicVisitorRegister.vue'),
    meta: { layout: 'blank' },
  },
  {
    path: '/verify-visitor/:token',
    name: 'VerifyVisitor',
    component: () => import('@/modules/hr/views/visitors/VerifyVisitor.vue'),
    meta: { layout: 'blank' },
  },
  // 🌟 رابط التقديم الخارجي العام للمتدربين (التقاط صورة الكاميرا أونلاين)
  {
    path: '/internship/apply',
    name: 'PublicInternshipApply',
    component: () => import('@/modules/hr/views/internships/PublicInternshipApply.vue'),
    meta: { layout: 'blank' },
  },
  // 🌟 الرابط الخارجي العام لكشف وتفاصيل حضور وانصراف الموظف (أسبوعي / شهري)
  {
    path: '/employee/attendance-report',
    name: 'PublicEmployeeAttendanceReport',
    component: () => import('@/modules/hr/views/attendance/PublicEmployeeAttendanceReport.vue'),
    meta: { layout: 'blank' },
  },
]
