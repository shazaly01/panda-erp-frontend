<!-- src/modules/clinic/views/consultation/components/ConsultationWorkspace.vue -->
<template>
  <div class="space-y-4" dir="rtl">
    <!-- =======================================================
           الحالة 1: لا توجد وردية محددة
           ======================================================= -->
    <div
      v-if="!selectedShift"
      class="rounded-2xl bg-surface-section border border-surface-border p-10 text-center space-y-2.5 shadow-sm"
    >
      <div
        class="w-12 h-12 rounded-2xl bg-surface-ground border border-surface-border text-text-muted flex items-center justify-center mx-auto"
      >
        <ClipboardDocumentCheckIcon class="w-6 h-6" />
      </div>
      <h2 class="text-base font-extrabold text-text-primary">لا توجد وردية نشطة محددة حالياً</h2>
      <p class="text-xs text-text-muted max-w-md mx-auto leading-relaxed">
        بمجرد فتح ورديتك اليومية من الاستقبال أو الإدارة ستظهر قائمة المرضى المنتظرين هنا تلقائياً
        لبدء الكشف.
      </p>
    </div>

    <!-- =======================================================
           الحالة 2: غرفة الكشف خالية (بطاقة الاستدعاء الهادئة بضغطة واحدة)
           ======================================================= -->
    <div
      v-else-if="!visit"
      class="rounded-2xl bg-surface-section border border-surface-border p-8 sm:p-10 text-center shadow-sm space-y-5"
    >
      <div
        class="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center border"
        :class="
          selectedShift.status === 'paused'
            ? 'bg-amber-500/12 border-amber-500/35 text-amber-600 dark:text-amber-300'
            : 'bg-emerald-500/12 border-emerald-500/35 text-emerald-600 dark:text-emerald-300'
        "
      >
        <PauseIcon v-if="selectedShift.status === 'paused'" class="w-8 h-8" />
        <CheckCircleIcon v-else class="w-8 h-8" />
      </div>

      <div class="space-y-1.5 max-w-lg mx-auto">
        <h2 class="text-lg sm:text-xl font-extrabold text-text-primary">
          <template v-if="selectedShift.status === 'paused'">
            الوردية متوقفة مؤقتاً للاستراحة
          </template>
          <template v-else-if="selectedShift.status === 'closed'">
            تم إغلاق هذه الوردية نهائياً
          </template>
          <template v-else> غرفة الكشف جاهزة لاستقبال المريض التالي </template>
        </h2>

        <p class="text-xs sm:text-sm text-text-muted leading-relaxed">
          <template v-if="selectedShift.status === 'paused'">
            استأنف الوردية عندما تكون جاهزاً لمواصلة استقبال المرضى من طابور الانتظار.
          </template>
          <template v-else-if="nextWaitingVisit">
            المريض التالي في الدور جاهز للدخول إلى الغرفة بضغطة واحدة.
          </template>
          <template v-else>
            لا يوجد مرضى في طابور الانتظار حالياً — ستظهر الأسماء تلقائياً فور تسجيل حضورهم في
            الاستقبال.
          </template>
        </p>
      </div>

      <!-- بطاقة معاينة المريض التالي في الدور -->
      <div
        v-if="nextWaitingVisit && selectedShift.status !== 'closed'"
        class="max-w-md mx-auto p-4 rounded-2xl bg-surface-card border border-surface-border text-right space-y-2.5 shadow-2xs"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-bold text-text-muted">المريض القادم في الدور:</span>
          <div class="flex items-center gap-1.5">
            <span
              v-if="nextWaitingVisit.status === 'ready_for_review'"
              class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/35"
            >
              أولوية مراجعة
            </span>
            <AppBadge
              v-if="nextWaitingVisit.booking_source === 'emergency'"
              variant="danger"
              size="xs"
              pill
            >
              طوارئ
            </AppBadge>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <div
            class="px-3 py-2 rounded-xl font-mono text-base font-black border shrink-0"
            :class="
              nextWaitingVisit.booking_source === 'emergency'
                ? 'bg-rose-500/12 border-rose-500/40 text-rose-700 dark:text-rose-300'
                : nextWaitingVisit.status === 'ready_for_review'
                  ? 'bg-purple-500/15 border-purple-500/40 text-purple-700 dark:text-purple-300'
                  : 'bg-amber-500/12 border-amber-500/35 text-amber-800 dark:text-amber-300'
            "
            dir="ltr"
          >
            {{ nextWaitingVisit.queue_number }}
          </div>

          <div class="min-w-0 flex-1">
            <p class="text-sm sm:text-base font-extrabold text-text-primary truncate">
              {{ nextWaitingVisit.patient?.full_name }}
            </p>
            <p class="text-xs text-text-muted truncate">
              <template v-if="nextWaitingVisit.patient?.gender_label">
                {{ nextWaitingVisit.patient.gender_label }}
              </template>
              <template
                v-if="
                  nextWaitingVisit.patient?.age !== null &&
                  nextWaitingVisit.patient?.age !== undefined
                "
              >
                • {{ nextWaitingVisit.patient.age }} سنة
              </template>
              <template v-if="nextWaitingVisit.chief_complaint">
                • {{ nextWaitingVisit.chief_complaint }}
              </template>
            </p>
          </div>
        </div>

        <div
          v-if="nextWaitingVisit.patient?.medical_alerts"
          class="px-2.5 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-700 dark:text-rose-300 font-bold flex items-center gap-1.5"
        >
          <ExclamationTriangleIcon class="w-3.5 h-3.5 shrink-0" />
          <span class="truncate">تنبيه: {{ nextWaitingVisit.patient.medical_alerts }}</span>
        </div>
      </div>

      <!-- زر الاستدعاء أو الاستئناف الكبير -->
      <div class="pt-1 flex items-center justify-center gap-3">
        <AppButton
          v-if="selectedShift.status === 'paused' && canResumeShift"
          variant="success"
          size="lg"
          :disabled="busyShift"
          @click="$emit('open-shift', selectedShift)"
        >
          <PlayIcon class="w-5 h-5 ml-2" />
          <span>استئناف الوردية الآن</span>
        </AppButton>

        <AppButton
          v-else-if="nextWaitingVisit && selectedShift.status !== 'closed' && canCallNext"
          variant="success"
          size="lg"
          :disabled="callingNext"
          @click="$emit('call-next', nextWaitingVisit)"
        >
          <ArrowRightOnRectangleIcon class="w-5 h-5 ml-2" />
          <span v-if="callingNext">جاري استدعاء المريض...</span>
          <span v-else>استدعاء المريض التالي ({{ nextWaitingVisit.queue_number }})</span>
        </AppButton>
      </div>
    </div>

    <!-- =======================================================
           الحالة 3: مريض داخل غرفة الكشف (ورقة الكشف الرقمية الهادئة)
           ======================================================= -->
    <template v-else>
      <!-- أ. شريط هوية المريض والتنبيهات الطبية الحمراء -->
      <div
        class="rounded-2xl bg-surface-section border border-surface-border border-t-4 border-t-emerald-500 shadow-sm overflow-hidden"
      >
        <div class="p-4 sm:p-5 space-y-3.5">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <!-- بيانات المريض الأساسية -->
            <div class="flex items-start sm:items-center gap-3 min-w-0">
              <div
                class="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-mono text-lg sm:text-xl font-black tracking-wider shadow-xs shrink-0"
                dir="ltr"
              >
                {{ visit.queue_number }}
              </div>

              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="text-base sm:text-lg font-extrabold text-text-primary truncate">
                    {{ patientInfo?.full_name || `مريض #${visit.patient_id}` }}
                  </h2>

                  <AppBadge
                    v-if="patientInfo?.blood_type"
                    variant="danger"
                    size="sm"
                    pill
                    class="font-mono"
                    dir="ltr"
                  >
                    فصيلة {{ patientInfo.blood_type }}
                  </AppBadge>

                  <AppBadge
                    v-if="visit.booking_source === 'emergency'"
                    variant="danger"
                    size="xs"
                    pill
                  >
                    حالة طارئة
                  </AppBadge>
                </div>

                <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-text-muted">
                  <span
                    v-if="patientInfo?.file_number"
                    class="font-mono font-bold text-text-secondary bg-surface-ground px-2 py-0.5 rounded border border-surface-border"
                    dir="ltr"
                  >
                    {{ patientInfo.file_number }}
                  </span>

                  <span v-if="patientInfo?.gender_label" class="font-semibold">
                    {{ patientInfo.gender_label }}
                  </span>

                  <span
                    v-if="patientInfo?.age !== null && patientInfo?.age !== undefined"
                    class="font-bold text-text-secondary"
                  >
                    • {{ patientInfo.age }} سنة
                  </span>

                  <span v-if="visit.entered_at" class="font-mono text-[11px]" dir="ltr">
                    • دخل الغرفة {{ extractClock(visit.entered_at) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- أزرار السجل المرضي وتحديث التنبيهات -->
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <button
                v-if="canUpdatePatient"
                type="button"
                @click="toggleAlertsEditor"
                class="h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer"
                :class="
                  showAlertsEditor
                    ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/40'
                    : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/60 hover:text-text-primary'
                "
              >
                <PencilSquareIcon class="w-4 h-4" />
                <span>تحديث الحساسية / الفصيلة</span>
              </button>

              <button
                type="button"
                @click="$emit('open-history')"
                class="h-[38px] px-3.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 text-xs font-extrabold inline-flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <FolderOpenIcon class="w-4 h-4 shrink-0" />
                <span>السجل المرضي والمرفقات</span>
                <span
                  v-if="historySummaryCount > 0"
                  class="px-1.5 py-0.2 rounded-full bg-white/25 text-white font-mono text-[11px]"
                >
                  {{ historySummaryCount }}
                </span>
                <span
                  v-if="pendingPatientRecordsCount > 0"
                  class="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-900 font-mono text-[10px] font-black"
                  title="مرفقات رفعها المريض بانتظار المراجعة"
                >
                  +{{ pendingPatientRecordsCount }} جديد
                </span>
              </button>
            </div>
          </div>

          <!-- شريط التنبيهات الطبية الخطرة (أحمر صريح لا يمكن تجاهله) -->
          <div
            v-if="patientInfo?.medical_alerts"
            class="p-3 rounded-xl bg-rose-500/12 border-2 border-rose-500/45 text-xs sm:text-sm text-rose-800 dark:text-rose-200 flex items-start gap-2.5"
          >
            <ExclamationTriangleIcon
              class="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
            />
            <div>
              <span class="font-black">تنبيه طبي / حساسية دوائية: </span>
              <span class="font-bold">{{ patientInfo.medical_alerts }}</span>
            </div>
          </div>

          <!-- شريط الأمراض المزمنة -->
          <div
            v-if="patientInfo?.chronic_diseases"
            class="px-3 py-2 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
          >
            <HeartIcon class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span class="font-extrabold">أمراض مزمنة: </span>
              <span class="font-semibold">{{ patientInfo.chronic_diseases }}</span>
            </div>
          </div>

          <!-- محرر سريع مدمج لتحديث التنبيهات الطبية والأمراض المزمنة وفصيلة الدم -->
          <div
            v-if="showAlertsEditor"
            class="p-3.5 rounded-xl bg-surface-card border border-rose-500/35 space-y-3"
          >
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold text-text-primary">
                تحديث الملف الطبي الدائم للمريض (يُحفظ في جميع زياراته القادمة)
              </span>
              <button
                type="button"
                @click="showAlertsEditor = false"
                class="p-1 text-text-muted hover:text-text-primary cursor-pointer"
              >
                <XMarkIcon class="w-4 h-4" />
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div class="md:col-span-6 space-y-1">
                <label class="block text-[11px] font-bold text-danger">
                  التنبيهات الطبية والحساسية
                </label>
                <textarea
                  v-model="patientMedicalForm.medical_alerts"
                  rows="2"
                  placeholder="مثال: حساسية من البنسلين، حساسية من السلفا..."
                  class="w-full px-3 py-2 bg-surface-section border border-surface-border rounded-lg text-xs font-semibold text-text-primary focus:border-danger focus:outline-none resize-none"
                ></textarea>
              </div>

              <div class="md:col-span-6 space-y-1">
                <label class="block text-[11px] font-bold text-text-secondary">
                  الأمراض المزمنة
                </label>
                <textarea
                  v-model="patientMedicalForm.chronic_diseases"
                  rows="2"
                  placeholder="مثال: ارتفاع ضغط الدم، السكري..."
                  class="w-full px-3 py-2 bg-surface-section border border-surface-border rounded-lg text-xs font-semibold text-text-primary focus:border-primary focus:outline-none resize-none"
                ></textarea>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[11px] font-bold text-text-muted pl-1">فصيلة الدم:</span>
                <button
                  v-for="bt in bloodTypeOptions"
                  :key="bt"
                  type="button"
                  @click="
                    patientMedicalForm.blood_type = patientMedicalForm.blood_type === bt ? '' : bt
                  "
                  dir="ltr"
                  class="px-2 py-1 rounded-md border text-[11px] font-mono font-extrabold cursor-pointer transition-all"
                  :class="
                    patientMedicalForm.blood_type === bt
                      ? 'bg-danger text-white border-danger'
                      : 'bg-surface-section text-text-secondary border-surface-border hover:border-danger/50'
                  "
                >
                  {{ bt }}
                </button>
              </div>

              <div class="flex items-center justify-end gap-2">
                <AppButton
                  variant="secondary"
                  size="sm"
                  :disabled="patientSaving"
                  @click="showAlertsEditor = false"
                >
                  إلغاء
                </AppButton>
                <AppButton
                  variant="primary"
                  size="sm"
                  :disabled="patientSaving"
                  @click="savePatientMedicalInfo"
                >
                  {{ patientSaving ? 'جاري الحفظ...' : 'حفظ في ملف المريض' }}
                </AppButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ب. شريط نتائج المعمل ومرفقات الزيارة الحالية (للمعاينة الفورية بنقرة واحدة) -->
      <div
        v-if="visitRecords.length > 0"
        class="rounded-2xl p-3.5 bg-purple-500/10 border border-purple-500/35 space-y-2.5"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <BeakerIcon class="w-4 h-4 text-purple-600 dark:text-purple-300 shrink-0" />
            <span class="text-xs font-extrabold text-purple-800 dark:text-purple-200">
              مرفقات ونتائج فحوصات هذه الزيارة ({{ visitRecords.length }}) — انقر للمعاينة الفورية
            </span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="rec in visitRecords"
            :key="rec.id"
            type="button"
            @click="$emit('preview-record', rec)"
            class="px-3 py-2 rounded-xl bg-surface-section border border-purple-500/35 hover:border-purple-500 text-right inline-flex items-center gap-2.5 transition-all cursor-pointer shadow-2xs"
          >
            <EyeIcon class="w-4 h-4 text-purple-600 dark:text-purple-300 shrink-0" />
            <div class="min-w-0">
              <span class="block text-xs font-extrabold text-text-primary truncate max-w-[220px]">
                {{ rec.title }}
              </span>
              <span class="block text-[10px] text-text-muted">
                {{ rec.category_label || rec.category }}
              </span>
            </div>
          </button>
        </div>
      </div>

      <!-- ج. ورقة الكشف الرقمية (4 حقول اختيارية مرنة + أزرار الختام الصريحة) -->
      <div
        class="rounded-2xl bg-surface-section border border-surface-border shadow-sm overflow-hidden"
      >
        <!-- ترويسة الورقة ومؤشر الحفظ المحلي التلقائي -->
        <div
          class="px-4 sm:px-5 py-3 bg-surface-header/50 border-b border-surface-border flex flex-wrap items-center justify-between gap-2"
        >
          <div class="flex items-center gap-2">
            <DocumentTextIcon class="w-4 h-4 text-primary" />
            <h3 class="text-sm font-extrabold text-text-primary">ورقة الكشف والتشخيص</h3>
            <span class="text-[11px] text-text-muted hidden sm:inline">
              (جميع الحقول اختيارية — يمكنك الإنهاء مباشرة في أي وقت)
            </span>
          </div>

          <div class="flex items-center gap-2">
            <span
              v-if="hasLocalDraft"
              class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>محفوظ تلقائياً {{ autoSavedClock }}</span>
            </span>

            <button
              v-if="canUploadRecord"
              type="button"
              @click="$emit('open-upload-prescription')"
              class="px-2.5 py-1 rounded-lg text-xs font-bold bg-surface-section text-text-secondary border border-surface-border hover:border-primary/60 hover:text-primary inline-flex items-center gap-1.5 transition-all cursor-pointer"
              title="تصوير أو إرفاق روشتة أو تقرير طبي لهذه الزيارة"
            >
              <PaperClipIcon class="w-3.5 h-3.5" />
              <span>إرفاق روشتة / تقرير</span>
            </button>
          </div>
        </div>

        <!-- حقول الكشف الأربعة -->
        <div class="p-4 sm:p-5 space-y-4">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <!-- 1. الشكوى الرئيسية -->
            <div class="space-y-1.5">
              <label
                for="consult-chief-complaint"
                class="block text-xs font-extrabold text-text-secondary"
              >
                الشكوى الرئيسية (Chief Complaint)
              </label>
              <textarea
                id="consult-chief-complaint"
                v-model="form.chief_complaint"
                rows="3"
                placeholder="الأعراض التي يشتكي منها المريض..."
                class="w-full px-3.5 py-2.5 bg-surface-card dark:bg-surface-ground/85 border border-surface-border rounded-xl text-sm font-semibold text-text-primary placeholder:text-text-muted/60 placeholder:font-normal focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all resize-y"
              ></textarea>
            </div>

            <!-- 2. التشخيص -->
            <div class="space-y-1.5">
              <label
                for="consult-diagnosis"
                class="block text-xs font-extrabold text-text-secondary"
              >
                التشخيص الطبي (Diagnosis)
              </label>
              <textarea
                id="consult-diagnosis"
                v-model="form.diagnosis"
                rows="3"
                placeholder="التشخيص النهائي أو المبدئي (يظهر في ملف المريض)..."
                class="w-full px-3.5 py-2.5 bg-surface-card dark:bg-surface-ground/85 border border-surface-border rounded-xl text-sm font-semibold text-text-primary placeholder:text-text-muted/60 placeholder:font-normal focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all resize-y"
              ></textarea>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <!-- 3. ملاحظات الطبيب الداخلية (سرية ولا تظهر للمريض) -->
            <div class="lg:col-span-7 space-y-1.5">
              <div class="flex items-center justify-between">
                <label
                  for="consult-doctor-notes"
                  class="text-xs font-extrabold text-text-secondary"
                >
                  ملاحظات الطبيب الداخلية / خطة العلاج
                </label>
                <span
                  class="inline-flex items-center gap-1 text-[10px] font-bold text-text-muted bg-surface-ground px-2 py-0.5 rounded-full border border-surface-border"
                >
                  <LockClosedIcon class="w-3 h-3" />
                  <span>خاصة بالطاقم الطبي ولا تظهر للمريض</span>
                </span>
              </div>
              <textarea
                id="consult-doctor-notes"
                v-model="form.doctor_notes"
                rows="3"
                placeholder="ملاحظات المتابعة، الجرعات، أو تعليمات المعمل..."
                class="w-full px-3.5 py-2.5 bg-surface-card dark:bg-surface-ground/85 border border-surface-border rounded-xl text-sm font-semibold text-text-primary placeholder:text-text-muted/60 placeholder:font-normal focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all resize-y"
              ></textarea>
            </div>

            <!-- 4. تاريخ المراجعة المقترح مع أزرار اختصار سريعة -->
            <div class="lg:col-span-5 space-y-2">
              <div class="flex items-center justify-between">
                <label for="consult-follow-up" class="text-xs font-extrabold text-text-secondary">
                  تاريخ المراجعة المقترح (اختياري)
                </label>
                <button
                  v-if="form.follow_up_date"
                  type="button"
                  @click="form.follow_up_date = ''"
                  class="text-[11px] font-bold text-danger hover:underline cursor-pointer"
                >
                  مسح التاريخ
                </button>
              </div>

              <!-- شرائح اختصار سريع تغني الطبيب عن تصفح التقويم -->
              <div class="grid grid-cols-4 gap-1.5">
                <button
                  v-for="preset in followUpPresets"
                  :key="preset.days"
                  type="button"
                  @click="applyFollowUpDays(preset.days)"
                  class="py-1.5 px-1 rounded-lg border text-[11px] font-bold text-center transition-all cursor-pointer select-none"
                  :class="
                    isPresetSelected(preset.days)
                      ? 'bg-primary text-white border-primary shadow-2xs'
                      : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/60 hover:text-text-primary'
                  "
                >
                  {{ preset.label }}
                </button>
              </div>

              <input
                id="consult-follow-up"
                v-model="form.follow_up_date"
                type="date"
                :min="todayDateStr"
                dir="ltr"
                class="block w-full h-[42px] rounded-xl px-3 bg-surface-card dark:bg-surface-ground/85 border border-surface-border text-sm font-mono font-bold text-text-primary text-center focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <!-- شريط الإجراءات الختامية الصريحة -->
        <div
          class="px-4 sm:px-5 py-3.5 bg-surface-header/45 border-t border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <!-- زر ثانوي: حفظ المسودة على الخادم -->
          <div class="flex items-center gap-2">
            <AppButton
              v-if="canUpdateVisit"
              variant="secondary"
              size="sm"
              :disabled="saving || actionLoading"
              @click="handleSaveDraft"
            >
              <span v-if="saving">جاري الحفظ...</span>
              <span v-else>حفظ المسودة</span>
            </AppButton>
          </div>

          <!-- الزران الختاميان الرئيسيان -->
          <div class="flex flex-wrap items-center justify-end gap-2.5">
            <button
              v-if="canSendToLab"
              type="button"
              :disabled="saving || actionLoading"
              @click="handleSendToLabClick"
              class="h-[42px] px-4 rounded-xl text-xs sm:text-sm font-extrabold bg-sky-600 text-white hover:bg-sky-700 shadow-xs inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <BeakerIcon class="w-4 h-4 shrink-0" />
              <span>تحويل للمعمل / الأشعة</span>
            </button>

            <button
              v-if="canCompleteVisit"
              type="button"
              :disabled="saving || actionLoading"
              @click="handleCompleteClick"
              class="h-[42px] px-5 rounded-xl text-xs sm:text-sm font-extrabold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-600/25 inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <CheckCircleIcon class="w-5 h-5 shrink-0" />
              <span v-if="actionLoading">جاري إنهاء الكشف...</span>
              <span v-else>إنهاء الكشف واعتماد الزيارة</span>
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import {
  ClipboardDocumentCheckIcon,
  CheckCircleIcon,
  PauseIcon,
  PlayIcon,
  ArrowRightOnRectangleIcon,
  ExclamationTriangleIcon,
  HeartIcon,
  FolderOpenIcon,
  PencilSquareIcon,
  XMarkIcon,
  BeakerIcon,
  EyeIcon,
  DocumentTextIcon,
  PaperClipIcon,
  LockClosedIcon,
} from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { usePatientStore } from '@/modules/clinic/stores/patientStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps({
  selectedShift: { type: Object, default: null },
  visit: { type: Object, default: null },
  nextWaitingVisit: { type: Object, default: null },
  visitRecords: { type: Array, default: () => [] },
  historySummaryCount: { type: Number, default: 0 },
  pendingPatientRecordsCount: { type: Number, default: 0 },
  saving: { type: Boolean, default: false },
  actionLoading: { type: Boolean, default: false },
  callingNext: { type: Boolean, default: false },
  busyShift: { type: Boolean, default: false },
})

const emit = defineEmits([
  'call-next',
  'open-shift',
  'save-draft',
  'open-send-to-lab',
  'complete-visit',
  'open-history',
  'open-upload-prescription',
  'preview-record',
  'patient-updated',
])

const toast = useToast()
const clinicAuthStore = useClinicAuthStore()
const patientStore = usePatientStore()
const { saving: patientSaving } = storeToRefs(patientStore)

// ==========================
// الصلاحيات
// ==========================
const canCallNext = computed(() => clinicAuthStore.can('clinic.visits.call_next'))
const canResumeShift = computed(() => clinicAuthStore.can('clinic.shifts.open'))
const canUpdateVisit = computed(() => clinicAuthStore.can('clinic.visits.update'))
const canSendToLab = computed(() => clinicAuthStore.can('clinic.visits.send_to_lab'))
const canCompleteVisit = computed(() => clinicAuthStore.can('clinic.visits.complete'))
const canUpdatePatient = computed(() => clinicAuthStore.can('clinic.patients.update'))
const canUploadRecord = computed(() => clinicAuthStore.can('clinic.medical_records.create'))

// ==========================
// بيانات المريض ومحرر التنبيهات المدمج
// ==========================
const patientInfo = computed(() => props.visit?.patient || null)
const showAlertsEditor = ref(false)
const bloodTypeOptions = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const patientMedicalForm = ref({
  medical_alerts: '',
  chronic_diseases: '',
  blood_type: '',
})

const toggleAlertsEditor = () => {
  showAlertsEditor.value = !showAlertsEditor.value
  if (showAlertsEditor.value && patientInfo.value) {
    patientMedicalForm.value = {
      medical_alerts: patientInfo.value.medical_alerts || '',
      chronic_diseases: patientInfo.value.chronic_diseases || '',
      blood_type: patientInfo.value.blood_type || '',
    }
  }
}

const savePatientMedicalInfo = async () => {
  if (!patientInfo.value?.id || patientSaving.value) return

  const payload = {
    medical_alerts: patientMedicalForm.value.medical_alerts.trim() || null,
    chronic_diseases: patientMedicalForm.value.chronic_diseases.trim() || null,
    blood_type: patientMedicalForm.value.blood_type || null,
  }

  try {
    const res = await patientStore.updatePatient(patientInfo.value.id, payload)
    const updatedPatient = res?.data ?? res
    toast.success('تم تحديث التنبيهات الطبية في ملف المريض.')
    showAlertsEditor.value = false
    emit('patient-updated', updatedPatient)
  } catch (err) {
    toast.error(err?.response?.data?.message || patientStore.error || 'تعذر تحديث ملف المريض.')
  }
}

// ==========================
// نموذج الكشف والحفظ المحلي التلقائي (Auto-Draft)
// ==========================
const form = ref({
  chief_complaint: '',
  diagnosis: '',
  doctor_notes: '',
  follow_up_date: '',
})

const hasLocalDraft = ref(false)
const autoSavedClock = ref('')
let isHydratingForm = false
let draftSaveTimer = null

const getDraftStorageKey = (visitId) => `clinic_visit_draft_${visitId}`

const formatNowShortClock = () => {
  const now = new Date()
  const h = String(now.getHours()).padStart(2, '0')
  const m = String(now.getMinutes()).padStart(2, '0')
  return `${h}:${m}`
}

const readLocalDraft = (visitId) => {
  if (!visitId) return null
  try {
    const raw = localStorage.getItem(getDraftStorageKey(visitId))
    return raw ? JSON.parse(raw) : null
  } catch {
    localStorage.removeItem(getDraftStorageKey(visitId))
    return null
  }
}

const writeLocalDraft = (visitId, data) => {
  if (!visitId) return
  try {
    localStorage.setItem(
      getDraftStorageKey(visitId),
      JSON.stringify({
        chief_complaint: data.chief_complaint || '',
        diagnosis: data.diagnosis || '',
        doctor_notes: data.doctor_notes || '',
        follow_up_date: data.follow_up_date || '',
        saved_at: formatNowShortClock(),
      }),
    )
    hasLocalDraft.value = true
    autoSavedClock.value = formatNowShortClock()
  } catch {
    // تجاهل امتلاء التخزين المحلي بهدوء
  }
}

const clearLocalDraft = (visitId = props.visit?.id) => {
  if (!visitId) return
  try {
    localStorage.removeItem(getDraftStorageKey(visitId))
  } catch {
    // تجاهل
  }
  hasLocalDraft.value = false
  autoSavedClock.value = ''
}

const hydrateFormFromVisit = (visitObj) => {
  isHydratingForm = true
  showAlertsEditor.value = false

  if (!visitObj) {
    form.value = {
      chief_complaint: '',
      diagnosis: '',
      doctor_notes: '',
      follow_up_date: '',
    }
    hasLocalDraft.value = false
    autoSavedClock.value = ''
    isHydratingForm = false
    return
  }

  const baseData = {
    chief_complaint: visitObj.chief_complaint || '',
    diagnosis: visitObj.diagnosis || '',
    doctor_notes: visitObj.doctor_notes || '',
    follow_up_date: visitObj.follow_up_date || '',
  }

  const savedDraft = readLocalDraft(visitObj.id)
  if (savedDraft) {
    form.value = {
      chief_complaint: savedDraft.chief_complaint ?? baseData.chief_complaint,
      diagnosis: savedDraft.diagnosis ?? baseData.diagnosis,
      doctor_notes: savedDraft.doctor_notes ?? baseData.doctor_notes,
      follow_up_date: savedDraft.follow_up_date ?? baseData.follow_up_date,
    }
    hasLocalDraft.value = true
    autoSavedClock.value = savedDraft.saved_at || ''
  } else {
    form.value = baseData
    hasLocalDraft.value = false
    autoSavedClock.value = ''
  }

  // تأخير تحرير القفل لدورة التحديث القادمة حتى لا يُشغّل watch عند التهيئة
  Promise.resolve().then(() => {
    isHydratingForm = false
  })
}

watch(
  () => props.visit?.id,
  () => {
    if (draftSaveTimer) {
      clearTimeout(draftSaveTimer)
      draftSaveTimer = null
    }
    hydrateFormFromVisit(props.visit)
  },
  { immediate: true },
)

watch(
  form,
  (val) => {
    if (isHydratingForm || !props.visit?.id) return
    if (draftSaveTimer) clearTimeout(draftSaveTimer)
    draftSaveTimer = setTimeout(() => {
      writeLocalDraft(props.visit.id, val)
    }, 350)
  },
  { deep: true },
)

onBeforeUnmount(() => {
  if (draftSaveTimer) clearTimeout(draftSaveTimer)
})

// ==========================
// اختصارات تاريخ المراجعة
// ==========================
const followUpPresets = [
  { label: 'بعد 3 أيام', days: 3 },
  { label: 'أسبوع', days: 7 },
  { label: 'أسبوعان', days: 14 },
  { label: 'شهر', days: 30 },
]

const formatDateOffset = (daysToAdd) => {
  const date = new Date()
  date.setDate(date.getDate() + daysToAdd)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const todayDateStr = computed(() => formatDateOffset(0))

const applyFollowUpDays = (days) => {
  const targetDate = formatDateOffset(days)
  form.value.follow_up_date = form.value.follow_up_date === targetDate ? '' : targetDate
}

const isPresetSelected = (days) => form.value.follow_up_date === formatDateOffset(days)

// ==========================
// بناء الحمولة وإطلاق الإجراءات
// ==========================
const buildClinicalPayload = () => ({
  chief_complaint: form.value.chief_complaint.trim() || null,
  diagnosis: form.value.diagnosis.trim() || null,
  doctor_notes: form.value.doctor_notes.trim() || null,
  follow_up_date: form.value.follow_up_date || null,
})

const handleSaveDraft = () => {
  if (!props.visit?.id) return
  emit('save-draft', {
    visit: props.visit,
    payload: buildClinicalPayload(),
  })
}

const handleSendToLabClick = () => {
  if (!props.visit?.id) return
  emit('open-send-to-lab', {
    visit: props.visit,
    currentDoctorNotes: form.value.doctor_notes.trim() || '',
    clinicalPayload: buildClinicalPayload(),
  })
}

const handleCompleteClick = () => {
  if (!props.visit?.id) return
  emit('complete-visit', {
    visit: props.visit,
    payload: buildClinicalPayload(),
  })
}

const extractClock = (dateTimeStr) => {
  if (!dateTimeStr) return ''
  const parts = String(dateTimeStr).split(' ')
  if (parts[1]) return parts[1].slice(0, 5)
  return String(dateTimeStr).slice(11, 16)
}

defineExpose({
  clearLocalDraft,
})
</script>
