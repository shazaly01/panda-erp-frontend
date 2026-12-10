// src/modules/clinic/router.js
const clinicRoutes = [
  // ==========================================
  // 0. لوحة تحكم العيادات
  // ==========================================
  {
    path: 'clinic/dashboard',
    name: 'clinic.dashboard',
    component: () => import('@/modules/clinic/views/dashboard/ClinicDashboardView.vue'),
    meta: {
      permission: 'clinic.dashboard.view',
      pageTitle: 'لوحة تحكم العيادات',
    },
  },

  // ==========================================
  // 1. التشغيل اليومي والورديات والطابور
  // ==========================================
  {
    path: 'clinic/shifts',
    name: 'ClinicShiftsList',
    component: () => import('@/modules/clinic/views/shifts/ClinicShiftsList.vue'),
    meta: {
      permission: 'clinic.shifts.view',
      pageTitle: 'إدارة الورديات اليومية',
    },
  },
  {
    path: 'clinic/reception',
    name: 'ClinicReceptionQueue',
    component: () => import('@/modules/clinic/views/reception/ReceptionQueueView.vue'),
    meta: {
      permission: 'clinic.visits.view',
      pageTitle: 'الاستقبال والطابور الحي',
    },
  },
  {
    path: 'clinic/consultation',
    name: 'ClinicDoctorConsultation',
    component: () => import('@/modules/clinic/views/consultation/DoctorConsultationView.vue'),
    meta: {
      permission: 'clinic.visits.view',
      pageTitle: 'عيادة الطبيب والكشف',
    },
  },

  // ==========================================
  // 2. المرضى والأرشيف الطبي
  // ==========================================
  {
    path: 'clinic/patients',
    name: 'ClinicPatientsList',
    component: () => import('@/modules/clinic/views/patients/PatientsList.vue'),
    meta: {
      permission: 'clinic.patients.view',
      pageTitle: 'دليل ملفات المرضى',
    },
  },
  {
    path: 'clinic/medical-records',
    name: 'ClinicMedicalRecordsList',
    component: () => import('@/modules/clinic/views/medical-records/MedicalRecordsList.vue'),
    meta: {
      permission: 'clinic.medical_records.view',
      pageTitle: 'الأرشيف الطبي والمرفقات',
    },
  },

  // ==========================================
  // 3. التهيئة والبيانات الأساسية للعيادات
  // ==========================================
  {
    path: 'clinic/centers',
    name: 'ClinicCentersList',
    component: () => import('@/modules/clinic/views/centers/MedicalCentersList.vue'),
    meta: {
      permission: 'clinic.centers.view',
      pageTitle: 'المراكز الصحية والعيادات',
    },
  },
  {
    path: 'clinic/specialties',
    name: 'ClinicSpecialtiesList',
    component: () => import('@/modules/clinic/views/specialties/SpecialtiesList.vue'),
    meta: {
      permission: 'clinic.specialties.view',
      pageTitle: 'التخصصات الطبية',
    },
  },
  {
    path: 'clinic/doctors',
    name: 'ClinicDoctorsList',
    component: () => import('@/modules/clinic/views/doctors/DoctorsList.vue'),
    meta: {
      permission: 'clinic.doctors.view',
      pageTitle: 'إدارة الأطباء',
    },
  },
  {
    path: 'clinic/schedules',
    name: 'ClinicSchedulesList',
    component: () => import('@/modules/clinic/views/schedules/DoctorSchedulesList.vue'),
    meta: {
      permission: 'clinic.schedules.view',
      pageTitle: 'جداول دوام الأطباء الأسبوعية',
    },
  },
]

export default clinicRoutes
