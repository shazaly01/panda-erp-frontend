export default {
  module: 'clinic',
  title: 'دورة العيادة من أول يوم',
  keywords: ['عيادة', 'عيادات', 'مركز', 'استقبال', 'طبيب', 'دكتور', 'مريض', 'حجز', 'كرت', 'بداية'],
  when: 'كل ما تحتاجه لتشغّل العيادة، من إضافة أول طبيب حتى إغلاق الوردية. إذا كان التجهيز معمولاً من قبل فابدأ من «أول اليوم». والطبيب الذي يستخدم الجهاز يكفيه «إذا كان الطبيب يعمل على الجهاز».',
  phases: [
    {
      name: 'تجهيز مرة واحدة',
      note: 'يعمله المدير عند بداية استخدام النظام.',
      steps: [
        'clinic/center-create',
        'clinic/specialty-create',
        'clinic/specialty-card-set',
        'system/clinic-permissions',
        'system/user-approve',
        'clinic/doctor-create',
        'clinic/center-staff-set',
        'clinic/doctor-schedule-create',
      ],
    },
    {
      name: 'أول اليوم',
      note: 'يعمله موظف الاستقبال.',
      steps: ['clinic/shift-open'],
    },
    {
      name: 'كل مريض',
      note: 'يعمله موظف الاستقبال، ويكفي وحده حتى إن كان الطبيب يكتب على الورق.',
      steps: [
        'clinic/visit-book',
        'clinic/patient-new-book',
        'clinic/visit-card-complete',
        'clinic/queue-next',
        'clinic/visit-card-photo',
      ],
    },
    {
      name: 'إذا كان الطبيب يعمل على الجهاز',
      note: 'يعمله الطبيب بدل إدخال المريض وتصوير الكرت.',
      steps: ['clinic/doctor-visit', 'clinic/doctor-visit-edit'],
    },
    {
      name: 'المواعيد المسبقة',
      steps: [
        'clinic/appointment-book',
        'clinic/appointment-check-in',
        'clinic/appointment-change',
      ],
    },
    {
      name: 'عند الحاجة',
      steps: [
        'clinic/visit-lab',
        'clinic/patient-history',
        'clinic/patient-edit',
        'clinic/record-upload',
        'clinic/patient-link',
      ],
    },
    {
      name: 'آخر اليوم',
      steps: ['clinic/shift-close'],
    },
  ],
}
