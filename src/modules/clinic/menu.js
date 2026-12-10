// src/modules/clinic/menu.js
import {
  PresentationChartLineIcon,
  ClockIcon,
  QueueListIcon,
  ClipboardDocumentCheckIcon,
  UsersIcon,
  FolderOpenIcon,
  BuildingOfficeIcon,
  TagIcon,
  UserGroupIcon,
  CalendarDaysIcon,
  Cog6ToothIcon,
} from '@heroicons/vue/24/outline'

const clinicMenu = [
  // ==========================================
  // 0. لوحة تحكم العيادات
  // ==========================================
  {
    name: 'لوحة تحكم العيادات',
    routeName: 'clinic.dashboard',
    icon: PresentationChartLineIcon,
  },

  // ==========================================
  // 1. التشغيل اليومي والورديات والطابور
  // ==========================================
  {
    name: 'التشغيل اليومي',
    icon: ClockIcon,
    children: [
      {
        name: 'إدارة الورديات اليومية',
        routeName: 'ClinicShiftsList',
        icon: ClockIcon,
        permission: 'clinic.shifts.view',
      },
      {
        name: 'الاستقبال والطابور الحي',
        routeName: 'ClinicReceptionQueue',
        icon: QueueListIcon,
        permission: 'clinic.visits.view',
      },
      {
        name: 'عيادة الطبيب والكشف',
        routeName: 'ClinicDoctorConsultation',
        icon: ClipboardDocumentCheckIcon,
        permission: 'clinic.visits.view',
      },
    ],
  },

  // ==========================================
  // 2. المرضى والأرشيف الطبي
  // ==========================================
  {
    name: 'المرضى والأرشيف الطبي',
    icon: UsersIcon,
    children: [
      {
        name: 'دليل ملفات المرضى',
        routeName: 'ClinicPatientsList',
        icon: UsersIcon,
        permission: 'clinic.patients.view',
      },
      {
        name: 'الأرشيف الطبي والمرفقات',
        routeName: 'ClinicMedicalRecordsList',
        icon: FolderOpenIcon,
        permission: 'clinic.medical_records.view',
      },
    ],
  },

  // ==========================================
  // 3. التهيئة والبيانات الأساسية للعيادات
  // ==========================================
  {
    name: 'التهيئة والبيانات الأساسية',
    icon: Cog6ToothIcon,
    children: [
      {
        name: 'المراكز الصحية والطاقم',
        routeName: 'ClinicCentersList',
        icon: BuildingOfficeIcon,
        permission: 'clinic.centers.view',
      },
      {
        name: 'التخصصات الطبية',
        routeName: 'ClinicSpecialtiesList',
        icon: TagIcon,
        permission: 'clinic.specialties.view',
      },
      {
        name: 'إدارة الأطباء',
        routeName: 'ClinicDoctorsList',
        icon: UserGroupIcon,
        permission: 'clinic.doctors.view',
      },
      {
        name: 'جداول دوام الأطباء',
        routeName: 'ClinicSchedulesList',
        icon: CalendarDaysIcon,
        permission: 'clinic.schedules.view',
      },
    ],
  },
]

export default clinicMenu
