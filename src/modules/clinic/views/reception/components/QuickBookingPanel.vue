<!-- src/modules/clinic/views/reception/components/QuickBookingPanel.vue -->
<template>
  <div
    class="rounded-2xl bg-surface-section border border-surface-border shadow-sm overflow-clip flex flex-col"
    dir="rtl"
  >
    <!-- ترويسة صندوق الحجز السريع -->
    <div
      class="px-4 py-3.5 bg-surface-header/70 border-b border-surface-border flex items-center justify-between gap-2"
    >
      <div class="flex items-center gap-2 min-w-0">
        <div
          class="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shrink-0 shadow-xs"
        >
          <UserPlusIcon class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <h2 class="text-sm font-extrabold text-text-primary truncate">
            الحجز السريع وإصدار الدور
          </h2>
          <p class="text-[11px] text-text-muted truncate">
            ابحث بالهاتف أو الاسم أو افتح ملفاً جديداً في ثوانٍ
          </p>
        </div>
      </div>

      <span
        v-if="selectedShift"
        class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-section border border-surface-border text-[11px] font-bold text-primary shrink-0"
      >
        <DoctorAvatar :doctor="selectedShift.doctor" class="w-7 h-7" />
        {{ selectedShift.doctor?.full_name || `طبيب #${selectedShift.doctor_id}` }}
      </span>
    </div>

    <!-- محتوى الصندوق -->
    <div class="p-4 space-y-4">
      <!-- شريط التذكرة الصادرة للتو (يختفي تلقائياً عند بدء بحث أو اختيار جديد) -->
      <div
        v-if="lastBookedVisit && !selectedPatient && mode === 'search' && !searchQuery.trim()"
        class="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex items-center justify-between gap-3"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="px-3 py-1.5 rounded-xl font-mono text-lg font-black tracking-wider shrink-0 shadow-xs"
            :class="
              lastBookedVisit.booking_source === 'emergency'
                ? 'bg-danger text-white'
                : 'bg-emerald-600 text-white'
            "
            dir="ltr"
          >
            {{ lastBookedVisit.queue_number }}
          </div>
          <div class="min-w-0">
            <p class="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 truncate">
              تم إصدار الدور: {{ lastBookedVisit.patient?.full_name }}
            </p>
            <p class="text-[11px] text-text-muted truncate">
              {{ lastBookedVisit.booking_source_label }} • {{ lastBookedVisit.status_label }}
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="lastBookedVisit = null"
          class="p-1 text-text-muted hover:text-text-primary rounded-lg cursor-pointer shrink-0"
          title="إخفاء"
        >
          <XMarkIcon class="w-4 h-4" />
        </button>
      </div>

      <!-- تنبيه في حال عدم اختيار وردية أو عدم امتلاك صلاحية الحجز -->
      <div
        v-if="!canBookVisits"
        class="p-4 rounded-xl bg-surface-ground border border-surface-border text-center space-y-1"
      >
        <p class="text-xs font-bold text-text-secondary">حسابك لا يملك صلاحية تسجيل حجوزات جديدة</p>
        <p class="text-[11px] text-text-muted">يمكنك متابعة الطابور الحي من الجهة المقابلة فقط.</p>
      </div>

      <!-- تدفق الحجز السريع النشط -->
      <template v-else>
        <p
          v-if="!isShiftAcceptingQueue"
          class="p-3 rounded-xl bg-surface-ground border border-surface-border text-xs font-bold text-text-secondary"
        >
          لا توجد وردية مفتوحة مختارة، فالمتاح الآن حجز موعد ليوم آخر.
        </p>

        <!-- =======================================================
               الوضع أ: البحث الفوري عن مريض (الافتراضي)
               ======================================================= -->
        <div v-if="mode === 'search' && !selectedPatient" class="space-y-3">
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label
                for="quick-patient-search"
                class="text-xs font-bold text-text-secondary select-none"
              >
                ابحث عن المريض (الهاتف، الاسم، أو رقم الملف)
              </label>
              <span class="text-[10px] font-mono text-text-muted">Enter للاختيار السريع</span>
            </div>

            <div class="relative flex items-center">
              <MagnifyingGlassIcon
                class="w-4 h-4 text-text-muted absolute right-3 pointer-events-none"
              />
              <input
                id="quick-patient-search"
                ref="searchInputRef"
                v-model="searchQuery"
                type="text"
                autocomplete="off"
                placeholder="اكتب 09... أو اسم المريض..."
                @keydown.enter.prevent="handleSearchEnter"
                @keydown.esc.prevent="resetSearch"
                class="block w-full h-[44px] rounded-xl pr-9 pl-9 bg-surface-card dark:bg-surface-ground/85 border border-surface-border text-sm font-bold text-text-primary placeholder:text-text-muted/65 placeholder:font-normal focus:bg-surface-section focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
              <button
                v-if="searchQuery"
                type="button"
                @click="resetSearch"
                class="absolute left-2.5 p-1 text-text-muted hover:text-danger rounded-md cursor-pointer"
                title="مسح البحث"
              >
                <XMarkIcon class="w-4 h-4" />
              </button>
            </div>
          </div>

          <!-- حالة جاري البحث -->
          <div
            v-if="searchLoading"
            class="py-6 text-center text-xs font-bold text-text-muted flex items-center justify-center gap-2"
          >
            <span
              class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"
            ></span>
            <span>جاري البحث في ملفات المرضى...</span>
          </div>

          <!-- نتائج البحث -->
          <div v-else-if="hasSearched && searchResults.length > 0" class="space-y-2">
            <div class="flex items-center justify-between text-[11px] text-text-muted px-1">
              <span>نتائج البحث ({{ searchResults.length }}) — انقر لاختيار المريض</span>
              <span v-if="searchResults.length > 1">يدعم أفراد الأسرة بنفس الرقم</span>
            </div>

            <div class="max-h-[300px] overflow-y-auto space-y-2 pl-0.5">
              <button
                v-for="patient in searchResults"
                :key="patient.id"
                type="button"
                @click="selectPatient(patient)"
                class="w-full text-right p-3 rounded-xl bg-surface-card border border-surface-border hover:border-primary hover:bg-primary/5 transition-all cursor-pointer space-y-1.5"
              >
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="text-sm font-extrabold text-text-primary truncate">
                        {{ patient.full_name }}
                      </span>
                      <AppBadge v-if="patient.relation_label" variant="info" size="xs" pill>
                        {{ patient.relation_label }}
                      </AppBadge>
                      <AppBadge v-if="patient.has_medical_alerts" variant="danger" size="xs" pill>
                        تنبيه طبي
                      </AppBadge>
                    </div>

                    <div
                      class="flex flex-wrap items-center gap-2 text-[11px] text-text-muted mt-0.5"
                    >
                      <span v-if="patient.phone" class="font-mono font-bold" dir="ltr">
                        {{ patient.phone }}
                      </span>
                      <span v-if="patient.gender_label">• {{ patient.gender_label }}</span>
                      <span v-if="patient.age !== null && patient.age !== undefined">
                        • {{ patient.age }} سنة
                      </span>
                    </div>
                  </div>

                  <span
                    class="px-2 py-0.5 rounded bg-surface-ground border border-surface-border font-mono text-[10px] font-bold text-text-secondary shrink-0"
                    dir="ltr"
                  >
                    {{ patient.file_number }}
                  </span>
                </div>

                <!-- إشارة فورية لو المريض محجوز بالفعل في الوردية -->
                <div
                  v-if="findActiveVisitForPatient(patient.id)"
                  class="px-2 py-1 rounded-lg bg-amber-500/12 border border-amber-500/30 text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between"
                >
                  <span>
                    مدرج حالياً ({{ findActiveVisitForPatient(patient.id).status_label }})
                  </span>
                  <span class="font-mono" dir="ltr">
                    {{ findActiveVisitForPatient(patient.id).queue_number }}
                  </span>
                </div>
              </button>
            </div>
          </div>

          <!-- حالة عدم العثور على نتائج -->
          <div
            v-else-if="hasSearched && searchResults.length === 0"
            class="p-4 rounded-xl bg-surface-ground/80 border border-dashed border-surface-border text-center space-y-2.5"
          >
            <p class="text-xs font-bold text-text-secondary">
              لم يتم العثور على مريض مطابق لـ "{{ searchQuery.trim() }}"
            </p>
            <AppButton
              v-if="canCreatePatients"
              size="sm"
              class="w-full"
              @click="openQuickCreateFromSearch"
            >
              + فتح ملف جديد لـ "{{ searchQuery.trim() }}" وحجزه فوراً
            </AppButton>
          </div>

          <!-- زر دائم للانتقال المباشر لفتح ملف مريض جديد -->
          <div v-if="canCreatePatients" class="pt-1 border-t border-surface-border/70">
            <button
              type="button"
              @click="openQuickCreateFromSearch"
              class="w-full py-2.5 px-3 rounded-xl border border-dashed border-primary/50 text-primary hover:bg-primary/5 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <UserPlusIcon class="w-4 h-4" />
              <span>مريض جديد؟ افتح ملفاً سريعاً (3 حقول فقط)</span>
            </button>
          </div>
        </div>

        <!-- =======================================================
               الوضع ب: مريض مختار + تأكيد نوع الحجز وإصدار رقم الدور
               ======================================================= -->
        <div
          v-else-if="selectedPatient"
          class="space-y-3.5"
          @keydown.esc.prevent="clearSelectedPatient"
        >
          <!-- بطاقة هوية المريض المختار -->
          <div class="p-3.5 rounded-xl bg-surface-card border border-primary/40 space-y-2.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-1.5">
                  <h3 class="text-sm sm:text-base font-extrabold text-text-primary truncate">
                    {{ selectedPatient.full_name }}
                  </h3>
                  <AppBadge v-if="selectedPatient.blood_type" variant="danger" size="xs" pill>
                    {{ selectedPatient.blood_type }}
                  </AppBadge>
                </div>

                <div class="flex flex-wrap items-center gap-2 text-xs text-text-muted mt-1">
                  <span
                    class="font-mono font-bold text-text-secondary bg-surface-ground px-1.5 py-0.5 rounded"
                    dir="ltr"
                  >
                    {{ selectedPatient.file_number }}
                  </span>
                  <span v-if="selectedPatient.phone" class="font-mono font-bold" dir="ltr">
                    {{ selectedPatient.phone }}
                  </span>
                  <span v-if="selectedPatient.gender_label">
                    • {{ selectedPatient.gender_label }}
                  </span>
                  <span v-if="ageLabel(selectedPatient)">• {{ ageLabel(selectedPatient) }}</span>
                </div>
              </div>

              <button
                type="button"
                @click="clearSelectedPatient"
                class="px-2 py-1 rounded-lg text-[11px] font-bold text-text-muted hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer shrink-0"
              >
                تغيير
              </button>
            </div>

            <!-- تنبيهات طبية خطرة -->
            <div
              v-if="selectedPatient.medical_alerts"
              class="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/35 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
            >
              <ExclamationTriangleIcon class="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span class="font-extrabold">تنبيه طبي / حساسية: </span>
                <span class="font-semibold">{{ selectedPatient.medical_alerts }}</span>
              </div>
            </div>

            <div
              v-if="selectedPatient.chronic_diseases"
              class="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-800 dark:text-amber-300"
            >
              <span class="font-extrabold">أمراض مزمنة: </span>
              <span>{{ selectedPatient.chronic_diseases }}</span>
            </div>

            <!-- العمر ناقص: يُسأل عنه الآن، وغيره يُعدّل عند الحاجة -->
            <template v-if="canUpdatePatients">
              <button
                type="button"
                :aria-expanded="isHealthOpen"
                class="w-full h-10 rounded-lg text-xs font-bold text-primary border border-surface-border cursor-pointer"
                @click="isHealthOpen = !isHealthOpen"
              >
                {{ isHealthOpen ? 'إخفاء' : 'تعديل العمر والأمراض والحساسية' }}
              </button>
              <PatientHealthFields
                v-if="isHealthOpen"
                scope="booking-patient"
                :patient="selectedPatient"
                :specialty-id="specialtyId"
                @change="changeSelectedPatient"
              />
            </template>
          </div>

          <UpcomingAppointments
            ref="upcomingRef"
            :patient-id="selectedPatient.id"
            @change="$emit('change-appointment', $event)"
            @cancel="$emit('cancel-appointment', $event)"
          />

          <!-- منع الحجز المكرر في نفس الوردية مع رسالة دقيقة حسب الحالة -->
          <div
            v-if="selectedPatientActiveVisit && duplicateVisitGuidance"
            class="p-3.5 rounded-xl bg-amber-500/12 border border-amber-500/40 space-y-2.5"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-extrabold text-amber-800 dark:text-amber-300">
                {{ duplicateVisitGuidance.title }}
              </span>
              <span
                class="px-2.5 py-0.5 rounded-md bg-amber-500 text-white font-mono text-xs font-black shrink-0"
                dir="ltr"
              >
                {{ selectedPatientActiveVisit.queue_number }}
              </span>
            </div>

            <p class="text-[11px] text-text-secondary leading-relaxed">
              {{ duplicateVisitGuidance.description }}
            </p>

            <button
              type="button"
              @click="clearSelectedPatient"
              class="w-full py-2 px-3 rounded-lg bg-surface-section border border-surface-border text-xs font-extrabold text-text-primary hover:border-primary hover:text-primary transition-all cursor-pointer"
            >
              بحث عن مريض آخر
            </button>
          </div>

          <AppButton
            v-else-if="!isShiftAcceptingQueue"
            class="w-full py-3 text-base"
            @click="requestAppointment(selectedPatient)"
          >
            حجز موعد
          </AppButton>

          <!-- خيارات الحجز عند عدم وجود تكرار -->
          <template v-else>
            <!-- نوع الحجز بأزرار صريحة -->
            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-text-secondary">نوع الحجز</label>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="src in bookingSourceOptions"
                  :key="src.value"
                  type="button"
                  @click="chooseSourceForPatient(src.value)"
                  class="py-2.5 px-2 rounded-xl border text-center transition-all cursor-pointer select-none flex flex-col items-center gap-0.5"
                  :class="getBookingSourceButtonClass(src.value)"
                >
                  <span class="text-xs font-extrabold">{{ src.label }}</span>
                  <span class="text-[10px] opacity-80">{{ src.hint }}</span>
                </button>
              </div>
            </div>

            <button
              v-if="previousAnswers"
              type="button"
              class="w-full min-h-11 px-3 py-2 rounded-xl text-sm font-bold bg-primary/10 text-primary border border-primary/40 cursor-pointer"
              @click="usePreviousAnswers"
            >
              نفس بيانات زيارة {{ formatPartialDate(previousAnswers.visitDate) }}
            </button>

            <CardFields
              scope="booking"
              :fields="receptionFields"
              :answers="answers"
              @change="setAnswer"
            />

            <TermPicker
              id="quick-booking-complaint"
              ref="complaintInputRef"
              label="الشكوى (اختياري)"
              :model-value="chiefComplaint"
              :terms="card.complaint"
              :list="{ category: 'complaint' }"
              :specialty-id="specialtyId"
              :quick-count="6"
              @update:model-value="chiefComplaint = $event"
              @submit="submitExistingPatientBooking"
            />

            <!-- زر الإصدار النهائي -->
            <AppButton
              :variant="bookingSource === 'emergency' ? 'danger' : 'primary'"
              class="sticky -bottom-4 z-10 w-full py-2.5 text-sm"
              :disabled="isSubmitting"
              @click="submitExistingPatientBooking"
            >
              <span v-if="isSubmitting">جاري إصدار رقم الدور...</span>
              <span v-else-if="bookingSource === 'emergency'">
                حجز طارئ وإدراج في مقدمة الطابور
              </span>
              <span v-else>حجز وإصدار رقم الدور فوراً</span>
            </AppButton>
          </template>
        </div>

        <!-- =======================================================
               الوضع ج: إنشاء ملف مريض جديد سريعاً (3 حقول + حجز مباشر)
               ======================================================= -->
        <form
          v-else-if="mode === 'create'"
          ref="createFormRef"
          @submit.prevent="submitCreateAndBook"
          @keydown.esc.prevent="backToSearch"
          class="space-y-3.5"
        >
          <div class="flex items-center justify-between gap-2 pb-2 border-b border-surface-border">
            <span class="text-xs font-extrabold text-primary"> فتح ملف مريض جديد + حجز </span>
            <button
              type="button"
              @click="backToSearch"
              class="text-xs font-bold text-text-muted hover:text-primary cursor-pointer"
            >
              ← رجوع للبحث
            </button>
          </div>

          <!-- الحقل 1: الاسم الكامل -->
          <AppInput
            id="quick-new-patient-name"
            v-model="newPatientForm.full_name"
            label="اسم المريض الكامل *"
            placeholder="الاسم الثلاثي..."
            required
          />

          <!-- الحقل 2: رقم الهاتف -->
          <AppInput
            id="quick-new-patient-phone"
            v-model="newPatientForm.phone"
            label="رقم الهاتف (يفضّل إدخاله للبحث السريع)"
            placeholder="0912345678"
            dir="ltr"
          />

          <!-- الحقل 3: الجنس -->
          <div class="space-y-1.5">
            <label class="block text-xs font-semibold text-text-muted">الجنس *</label>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="item in genderOptions"
                :key="item.value"
                type="button"
                @click="newPatientForm.gender = item.value"
                class="h-[40px] rounded-lg border text-xs font-extrabold transition-all cursor-pointer select-none"
                :class="
                  newPatientForm.gender === item.value
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/60'
                "
              >
                {{ item.label }}
              </button>
            </div>
          </div>

          <PatientHealthFields
            scope="booking-new-patient"
            :patient="newPatientForm"
            :specialty-id="specialtyId"
            @change="Object.assign(newPatientForm, $event)"
          />

          <!-- قسم مطوي افتراضياً للحقول الثانوية (قاعدة الـ 10 ثوانٍ) -->
          <div class="rounded-xl bg-surface-card/70 border border-surface-border overflow-hidden">
            <button
              type="button"
              @click="showExtraPatientFields = !showExtraPatientFields"
              class="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-text-secondary hover:text-primary transition-colors cursor-pointer"
            >
              <span>فصيلة الدم (اختياري)</span>
              <span class="text-[11px] font-mono">
                {{ showExtraPatientFields ? '▲ إخفاء' : '▼ عرض' }}
              </span>
            </button>

            <div
              v-show="showExtraPatientFields"
              class="p-3 pt-2 border-t border-surface-border/70 space-y-2.5"
            >
              <div class="space-y-1">
                <label class="block text-[11px] font-semibold text-text-muted">فصيلة الدم</label>
                <div class="grid grid-cols-4 gap-1.5">
                  <button
                    v-for="bt in bloodTypeOptions"
                    :key="bt"
                    type="button"
                    @click="newPatientForm.blood_type = newPatientForm.blood_type === bt ? '' : bt"
                    dir="ltr"
                    class="py-1.5 rounded-lg border text-[11px] font-mono font-extrabold transition-all cursor-pointer"
                    :class="
                      newPatientForm.blood_type === bt
                        ? 'bg-danger text-white border-danger'
                        : 'bg-surface-section text-text-secondary border-surface-border hover:border-danger/50'
                    "
                  >
                    {{ bt }}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- نوع الحجز -->
          <div v-if="isShiftAcceptingQueue" class="space-y-1.5">
            <label class="block text-xs font-bold text-text-secondary">نوع الحجز</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="src in bookingSourceOptions"
                :key="src.value"
                type="button"
                @click="bookingSource = src.value"
                class="py-2 px-2 rounded-xl border text-center transition-all cursor-pointer select-none flex flex-col items-center gap-0.5"
                :class="getBookingSourceButtonClass(src.value)"
              >
                <span class="text-xs font-extrabold">{{ src.label }}</span>
                <span class="text-[10px] opacity-80">{{ src.hint }}</span>
              </button>
            </div>
          </div>

          <CardFields
            scope="booking-new"
            :fields="receptionFields"
            :answers="answers"
            @change="setAnswer"
          />

          <TermPicker
            id="quick-new-patient-complaint"
            label="الشكوى (اختياري)"
            :model-value="chiefComplaint"
            :terms="card.complaint"
            :list="{ category: 'complaint' }"
            :specialty-id="specialtyId"
            :quick-count="6"
            @update:model-value="chiefComplaint = $event"
            @submit="submitCreateAndBook"
          />

          <!-- زر الحفظ والإصدار الموحد -->
          <AppButton
            type="submit"
            :variant="bookingSource === 'emergency' ? 'danger' : 'primary'"
            class="sticky -bottom-4 z-10 w-full py-2.5 text-sm"
            :disabled="isSubmitting"
          >
            <span v-if="isSubmitting">جاري فتح الملف وإصدار الدور...</span>
            <span v-else-if="bookingSource === 'emergency'">فتح الملف وحجز طارئ فوراً</span>
            <span v-else-if="bookingSource === 'later'">فتح الملف ثم اختيار الموعد</span>
            <span v-else>فتح الملف وإصدار رقم الدور</span>
          </AppButton>
        </form>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import {
  MagnifyingGlassIcon,
  UserPlusIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
} from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import DoctorAvatar from '@/modules/clinic/components/DoctorAvatar.vue'
import { usePatientStore } from '@/modules/clinic/stores/patientStore'
import { useVisitStore } from '@/modules/clinic/stores/visitStore'
import { useSpecialtyCardStore } from '@/modules/clinic/stores/specialtyCardStore'
import visitService from '@/modules/clinic/services/visit.service'
import {
  ageLabel,
  answersToMap,
  answersToPayload,
  formatPartialDate,
  isEmptyAnswer,
} from '@/modules/clinic/card'
import CardFields from '@/modules/clinic/components/CardFields.vue'
import PatientHealthFields from '@/modules/clinic/components/PatientHealthFields.vue'
import TermPicker from '@/modules/clinic/components/TermPicker.vue'
import UpcomingAppointments from './UpcomingAppointments.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'

const props = defineProps({
  selectedShift: { type: Object, default: null },
  queueVisits: { type: Array, default: () => [] },
})

const emit = defineEmits(['booked', 'book-appointment', 'change-appointment', 'cancel-appointment'])

const toast = useToast()
const clinicAuthStore = useClinicAuthStore()
const patientStore = usePatientStore()
const visitStore = useVisitStore()
const cardStore = useSpecialtyCardStore()

const { searchResults, searchLoading, saving: patientSaving } = storeToRefs(patientStore)
const { saving: visitSaving } = storeToRefs(visitStore)

// ==========================
// الصلاحيات وحالة الوردية
// ==========================
const canBookVisits = computed(() => clinicAuthStore.can('clinic.visits.create'))
const canCreatePatients = computed(() => clinicAuthStore.can('clinic.patients.create'))
const canUpdatePatients = computed(() => clinicAuthStore.can('clinic.patients.update'))

const isShiftAcceptingQueue = computed(() => {
  if (!props.selectedShift) return false
  if (typeof props.selectedShift.is_accepting_queue === 'boolean') {
    return props.selectedShift.is_accepting_queue
  }
  return props.selectedShift.status !== 'closed'
})

const isSubmitting = computed(() => Boolean(patientSaving.value || visitSaving.value))

// ==========================
// حالة النموذج والبحث
// ==========================
const mode = ref('search') // 'search' | 'create'
const searchQuery = ref('')
const hasSearched = ref(false)
const selectedPatient = ref(null)
// 'later' ليس مصدراً في الخادم: يفتح نافذة الموعد بدل إصدار دور الآن
const bookingSource = ref('walk_in')
const chiefComplaint = ref('')
const lastBookedVisit = ref(null)
const showExtraPatientFields = ref(false)

const searchInputRef = ref(null)
const upcomingRef = ref(null)
const complaintInputRef = ref(null)
const createFormRef = ref(null)

const createDefaultPatientForm = () => ({
  full_name: '',
  phone: '',
  gender: 'male',
  birth_date: '',
  birth_date_is_approximate: false,
  blood_type: '',
  medical_alerts: '',
  chronic_diseases: '',
})

const newPatientForm = ref(createDefaultPatientForm())

const genderOptions = [
  { value: 'male', label: 'ذكر' },
  { value: 'female', label: 'أنثى' },
]

const bloodTypeOptions = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const bookingSourceOptions = [
  { value: 'walk_in', label: 'حضور مباشر', hint: 'دخول للطابور (W)' },
  { value: 'emergency', label: 'حالة طارئة', hint: 'مقدمة الطابور (E)' },
  { value: 'later', label: 'موعد مسبق', hint: 'اختيار اليوم' },
]

const getBookingSourceButtonClass = (value) => {
  const isActive = bookingSource.value === value
  if (!isActive) {
    return 'bg-surface-card text-text-secondary border-surface-border hover:border-primary/50 hover:text-text-primary'
  }
  if (value === 'emergency') {
    return 'bg-danger text-white border-danger ring-2 ring-danger/25 shadow-sm'
  }
  if (value === 'later') {
    return 'bg-sky-600 text-white border-sky-600 ring-2 ring-sky-500/25 shadow-sm'
  }
  return 'bg-primary text-white border-primary ring-2 ring-primary/25 shadow-sm'
}

// ==========================
// كرت التخصص حسب طبيب الوردية
// ==========================
const specialtyId = computed(() => props.selectedShift?.doctor?.specialty_id ?? null)
const card = computed(() => cardStore.cardOf(specialtyId.value))
const receptionFields = computed(() => card.value.fields.filter((f) => f.filled_by === 'reception'))

const answers = ref({})
const previousAnswers = ref(null) // { visitDate, answers } من آخر زيارة في التخصص نفسه

const setAnswer = (fieldId, value) => {
  answers.value = { ...answers.value, [fieldId]: value }
}

const usePreviousAnswers = () => {
  answers.value = { ...previousAnswers.value.answers, ...answers.value }
  previousAnswers.value = null
}

const filledAnswers = () =>
  answersToPayload(answers.value).filter((answer) => !isEmptyAnswer(answer.value))

watch(
  specialtyId,
  (id) => {
    answers.value = {}
    cardStore.ensureCard(id)
  },
  { immediate: true },
)

const loadPreviousAnswers = async () => {
  const patientId = selectedPatient.value?.id
  const specialty = specialtyId.value
  previousAnswers.value = null
  if (!patientId || !specialty) return

  try {
    await cardStore.ensureCard(specialty)
    const fieldIds = new Set(receptionFields.value.map((field) => field.id))
    if (fieldIds.size === 0) return

    const response = await visitService.get({ patient_id: patientId, per_page: 10 })
    if (patientId !== selectedPatient.value?.id || specialty !== specialtyId.value) return

    for (const visit of response.data?.data ?? []) {
      const known = (visit.answers || []).filter((answer) => fieldIds.has(answer.field_id))
      if (known.length > 0) {
        previousAnswers.value = { visitDate: visit.visit_date, answers: answersToMap(known) }
        return
      }
    }
  } catch {
    // اختصار مساعد فقط: الأسئلة تُملأ يدوياً
  }
}

watch([() => selectedPatient.value?.id, specialtyId], loadPreviousAnswers)

// ==========================
// العمر والأمراض لمريض مسجل: تُحفظ في ملفه فوراً
// ==========================
const isHealthOpen = ref(false)
let patientSaveQueue = Promise.resolve()

const changeSelectedPatient = (changes) => {
  const patientId = selectedPatient.value.id
  selectedPatient.value = { ...selectedPatient.value, ...changes }
  const payload = Object.fromEntries(
    Object.entries(changes).map(([key, value]) => [key, value === '' ? null : value]),
  )

  patientSaveQueue = patientSaveQueue.then(async () => {
    try {
      const response = await patientStore.updatePatient(patientId, payload)
      const { age, age_in_months } = response?.data ?? response
      if (selectedPatient.value?.id === patientId) {
        selectedPatient.value = { ...selectedPatient.value, age, age_in_months }
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'لم تُحفظ بيانات المريض، أعد المحاولة.'))
    }
  })
}

// ==========================
// كشف الحجز المكرر والتوجيه السياقي الدقيق
// ==========================
const TERMINAL_STATUSES = new Set(['completed', 'cancelled', 'no_show'])

const findActiveVisitForPatient = (patientId) => {
  if (!patientId) return null
  return (
    props.queueVisits.find(
      (v) => Number(v.patient_id) === Number(patientId) && !TERMINAL_STATUSES.has(v.status),
    ) || null
  )
}

const selectedPatientActiveVisit = computed(() =>
  selectedPatient.value ? findActiveVisitForPatient(selectedPatient.value.id) : null,
)

const duplicateVisitGuidance = computed(() => {
  const visit = selectedPatientActiveVisit.value
  if (!visit) return null

  switch (visit.status) {
    case 'booked':
    case 'confirmed':
      return {
        title: 'المريض لديه حجز مسبق في هذه الوردية',
        description: `الحالة الحالية: (${visit.status_label}) — افتح تبويب (حجوزات مسبقة) في الطابور واضغط (حضر) عند وصوله.`,
      }
    case 'waiting':
    case 'ready_for_review':
      return {
        title: 'المريض موجود بالفعل في طابور الانتظار',
        description: `الحالة الحالية: (${visit.status_label}) — دور المريض مدرج حالياً في (الطابور النشط) وجاهز للدخول إلى الطبيب.`,
      }
    case 'in_consultation':
      return {
        title: 'المريض داخل غرفة الطبيب حالياً',
        description: 'المريض يتلقى الكشف الطبي الآن داخل الغرفة ولا يمكن إصدار دور إضافي له.',
      }
    case 'pending_lab':
      return {
        title: 'المريض محوّل للمعمل / الأشعة حالياً',
        description:
          'يمكنك رفع نتيجة الفحص وإرجاعه بأولوية للطبيب من تبويب (في المعمل) دون حجز جديد.',
      }
    case 'skipped_late':
      return {
        title: 'المريض مسجل في قائمة المتأخرين',
        description: 'افتح تبويب (متأخرون ومكتملون) واضغط (عاد المريض) لإعادته للدور.',
      }
    default:
      return {
        title: 'المريض مسجل بالفعل في هذه الوردية',
        description: `الحالة الحالية: (${visit.status_label}) — يمكنك متابعة زيارته من لوحة الطابور الحي.`,
      }
  }
})

// ==========================
// البحث الفوري مع Debounce ودعم Enter
// ==========================
let searchTimer = null

const executeSearch = async (rawTerm) => {
  const term = String(rawTerm ?? '').trim()
  if (!term) {
    hasSearched.value = false
    patientStore.clearSearchResults()
    return []
  }

  try {
    const results = await patientStore.searchPatients(term)
    hasSearched.value = true
    return results
  } catch {
    toast.error(patientStore.error || 'تعذر البحث في ملفات المرضى.')
    return []
  }
}

watch(searchQuery, (val) => {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }

  const trimmed = String(val ?? '').trim()
  if (!trimmed) {
    hasSearched.value = false
    patientStore.clearSearchResults()
    return
  }

  // إخفاء تذكرة الحجز السابق بمجرد بدء بحث جديد لمنع أي تشتيت بصري
  lastBookedVisit.value = null

  searchTimer = setTimeout(() => {
    executeSearch(trimmed)
  }, 300)
})

watch(
  () => props.selectedShift?.id,
  () => {
    lastBookedVisit.value = null
  },
)

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})

const handleSearchEnter = async () => {
  const term = searchQuery.value.trim()
  if (!term) return

  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }

  const results = await executeSearch(term)
  if (results.length === 1) {
    selectPatient(results[0])
  } else if (results.length === 0 && canCreatePatients.value) {
    openQuickCreateFromSearch()
  }
}

// على شاشات اللمس يفتح التركيز لوحة المفاتيح فوق الدور، فنتركه لضغطة الموظف
const isTouchScreen = window.matchMedia('(pointer: coarse)').matches

const focusSearchInput = async () => {
  if (isTouchScreen) return
  await nextTick()
  searchInputRef.value?.focus()
}

const resetSearch = () => {
  searchQuery.value = ''
  hasSearched.value = false
  patientStore.clearSearchResults()
  focusSearchInput()
}

const selectPatient = async (patient) => {
  lastBookedVisit.value = null
  selectedPatient.value = patient
  mode.value = 'search'
  bookingSource.value = 'walk_in'
  chiefComplaint.value = ''
  answers.value = {}
  isHealthOpen.value = !ageLabel(patient)
  if (isTouchScreen) return
  await nextTick()
  complaintInputRef.value?.focus()
}

const clearSelectedPatient = () => {
  selectedPatient.value = null
  chiefComplaint.value = ''
  answers.value = {}
  focusSearchInput()
}

const isMostlyPhoneNumber = (text) => {
  const cleaned = text.replace(/[\s\-+()]/g, '')
  return cleaned.length >= 4 && /^\d+$/.test(cleaned)
}

const openQuickCreateFromSearch = async () => {
  const term = searchQuery.value.trim()
  lastBookedVisit.value = null
  newPatientForm.value = createDefaultPatientForm()
  showExtraPatientFields.value = false
  bookingSource.value = isShiftAcceptingQueue.value ? 'walk_in' : 'later'
  chiefComplaint.value = ''
  answers.value = {}

  const prefilledPhone = Boolean(term && isMostlyPhoneNumber(term))
  if (term) {
    if (prefilledPhone) {
      newPatientForm.value.phone = term
    } else {
      newPatientForm.value.full_name = term
    }
  }

  selectedPatient.value = null
  mode.value = 'create'

  await nextTick()
  const targetInputId =
    term && !prefilledPhone ? 'quick-new-patient-phone' : 'quick-new-patient-name'
  const inputEl = createFormRef.value?.querySelector(`#${targetInputId}`)
  inputEl?.focus()
}

const backToSearch = () => {
  mode.value = 'search'
  focusSearchInput()
}

// ==========================
// معالجة الأخطاء وتنفيذ الحجز
// ==========================
const extractErrorMessage = (err, fallback) => {
  const validationErrors = err?.response?.data?.errors
  if (validationErrors && typeof validationErrors === 'object') {
    const firstFieldErrors = Object.values(validationErrors)[0]
    if (Array.isArray(firstFieldErrors) && firstFieldErrors[0]) {
      return firstFieldErrors[0]
    }
  }
  return err?.response?.data?.message || fallback
}

const bookForPatient = async (patient) => {
  if (!props.selectedShift || !patient?.id) return null

  const payload = {
    medical_center_id: Number(props.selectedShift.medical_center_id),
    doctor_id: Number(props.selectedShift.doctor_id),
    clinic_shift_id: Number(props.selectedShift.id),
    patient_id: Number(patient.id),
    visit_date: props.selectedShift.shift_date,
    booking_source: bookingSource.value,
    chief_complaint: chiefComplaint.value.trim() || null,
    answers: filledAnswers(),
  }

  const res = await visitStore.createVisit(payload)
  const createdVisit = res?.data ?? res

  lastBookedVisit.value = createdVisit
  toast.success(
    `تم الحجز بنجاح — رقم الدور (${createdVisit?.queue_number || ''}) للمريض ${patient.full_name}`,
  )

  resetPanel()
  emit('booked', createdVisit)

  return createdVisit
}

const resetPanel = () => {
  selectedPatient.value = null
  mode.value = 'search'
  searchQuery.value = ''
  hasSearched.value = false
  chiefComplaint.value = ''
  answers.value = {}
  bookingSource.value = 'walk_in'
  newPatientForm.value = createDefaultPatientForm()
  showExtraPatientFields.value = false
  patientStore.clearSearchResults()
  focusSearchInput()
}

const requestAppointment = (patient) =>
  emit('book-appointment', {
    patient,
    chiefComplaint: chiefComplaint.value.trim() || null,
    answers: filledAnswers(),
    specialtyId: specialtyId.value,
  })

const chooseSourceForPatient = (value) => {
  if (value === 'later') {
    requestAppointment(selectedPatient.value)
    return
  }
  bookingSource.value = value
}

const submitExistingPatientBooking = async () => {
  if (!selectedPatient.value || isSubmitting.value || selectedPatientActiveVisit.value) return

  try {
    await bookForPatient(selectedPatient.value)
  } catch (err) {
    toast.error(extractErrorMessage(err, visitStore.error || 'فشل تسجيل الحجز وإصدار رقم الدور.'))
  }
}

const submitCreateAndBook = async () => {
  if (isSubmitting.value) return

  const fullName = newPatientForm.value.full_name.trim()
  if (!fullName) {
    return toast.error('يرجى إدخال اسم المريض الكامل.')
  }
  if (!newPatientForm.value.gender) {
    return toast.error('يرجى تحديد جنس المريض.')
  }

  let createdPatient = null
  try {
    const patientPayload = {
      full_name: fullName,
      phone: newPatientForm.value.phone.trim() || null,
      gender: newPatientForm.value.gender,
      birth_date: newPatientForm.value.birth_date || null,
      birth_date_is_approximate: newPatientForm.value.birth_date_is_approximate,
      blood_type: newPatientForm.value.blood_type || null,
      medical_alerts: newPatientForm.value.medical_alerts.trim() || null,
      chronic_diseases: newPatientForm.value.chronic_diseases.trim() || null,
    }

    const patientRes = await patientStore.createPatient(patientPayload)
    createdPatient = patientRes?.data ?? patientRes
  } catch (err) {
    toast.error(extractErrorMessage(err, patientStore.error || 'فشل فتح ملف المريض الجديد.'))
    return
  }

  if (!createdPatient?.id) {
    toast.error('تم إنشاء الملف ولكن تعذر قراءة بياناته لإكمال الحجز.')
    return
  }

  if (bookingSource.value === 'later') {
    selectedPatient.value = createdPatient
    mode.value = 'search'
    requestAppointment(createdPatient)
    return
  }

  try {
    await bookForPatient(createdPatient)
  } catch (err) {
    selectedPatient.value = createdPatient
    mode.value = 'search'
    toast.error(
      extractErrorMessage(
        err,
        visitStore.error || 'تم فتح ملف المريض بنجاح، لكن تعذر إصدار الحجز لهذه الوردية.',
      ),
    )
  }
}

defineExpose({
  focusSearch: focusSearchInput,
  reset: resetPanel,
  reloadAppointments: () => upcomingRef.value?.reload(),
})
</script>
