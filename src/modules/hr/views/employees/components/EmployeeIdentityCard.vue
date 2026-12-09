<!-- src/modules/hr/views/employees/components/EmployeeIdentityCard.vue -->
<template>
  <div
    class="p-4 sm:p-6 bg-surface-header/70 rounded-2xl border border-surface-border border-t-4 border-t-primary shadow-sm text-right font-sans transition-colors duration-200"
    dir="rtl"
  >
    <!-- ترويسة المعاينة (تختفي عند الطباعة) -->
    <div
      class="flex flex-wrap justify-between items-center gap-2 pb-3 mb-6 border-b border-primary/15 hide-on-print"
    >
      <div>
        <h3 class="text-sm sm:text-base font-black text-text-primary flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-primary inline-block"></span>
          <span>معاينة بطاقة الهوية</span>
        </h3>
        <p class="text-xs text-text-secondary mt-0.5 pr-4">
          {{
            isPublic
              ? 'تصميم رقمي موحد ومحسن للعرض والمشاركة عبر الهواتف الذكية'
              : 'تصميم ديناميكي مخصص للطباعة على بطاقات PVC حسب رتبة الحساب'
          }}
        </p>
      </div>

      <span
        class="px-2.5 py-1 rounded-lg text-[11px] font-bold border"
        :class="
          isIntern
            ? 'bg-warning/10 text-warning border-warning/30'
            : 'bg-primary/10 text-primary border-primary/25'
        "
      >
        {{ isIntern ? 'بطاقة متدرب' : 'بطاقة موظف رسمي' }}
      </span>
    </div>

    <!-- محتوى بطاقتي الهوية (الأمامية والخلفية) -->
    <div id="id-card-content" class="flex flex-col md:flex-row gap-8 items-center justify-center">
      <!-- 1. الوجه الأمامي للبطاقة (Front Side) -->
      <div
        class="w-[340px] h-[540px] bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(15,23,42,0.18)] overflow-hidden border border-slate-200 relative flex flex-col items-center text-center group"
      >
        <!-- خلفية نقطية خفيفة -->
        <div
          class="absolute inset-0 opacity-[0.03] pointer-events-none"
          style="
            background-image: radial-gradient(#1e293b 2px, transparent 2px);
            background-size: 20px 20px;
          "
        ></div>

        <!-- الترويسة العلوية الزرقاء للبطاقة -->
        <div
          class="absolute top-0 left-0 w-full h-[154px] bg-gradient-to-br transition-all duration-500"
          :class="
            isIntern
              ? 'from-amber-500 via-orange-600 to-amber-700'
              : 'from-sky-500 via-blue-600 to-blue-700'
          "
        >
          <!-- شريط الهوية العلوي -->
          <div
            class="absolute top-0 inset-x-0 h-1.5"
            :class="isIntern ? 'bg-amber-300' : 'bg-sky-300'"
          ></div>
          <div
            class="absolute inset-0 bg-white/10"
            style="clip-path: polygon(0 0, 100% 0, 100% 35%, 0 95%)"
          ></div>
          <svg
            class="absolute bottom-0 w-full h-10 text-white"
            preserveAspectRatio="none"
            viewBox="0 0 1440 74"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M0,32L60,37.3C120,43,240,53,360,58.7C480,64,600,64,720,53.3C840,43,960,21,1080,16C1200,11,1320,21,1380,26.7L1440,32L1440,74L1380,74C1320,74,1200,74,1080,74C960,74,840,74,720,74C600,74,480,74,360,74C240,74,120,74,60,74L0,74Z"
            ></path>
          </svg>
        </div>

        <!-- شعار واسم المنشأة (الشعار مكبّر ومحاذي للحافة اليمنى) -->
        <div class="z-10 mt-3.5 w-full px-4 flex items-center justify-start gap-3">
          <div
            class="w-16 h-16 bg-white rounded-2xl flex items-center justify-center p-0.5 shadow-md border-2 flex-shrink-0 overflow-hidden logo-holder"
            :class="isIntern ? 'border-amber-300/70' : 'border-sky-300/70'"
          >
            <img
              :src="brandingStore.logoMiniUrl || '/MainLogo2.png'"
              :alt="brandingStore.appName"
              class="w-full h-full object-contain"
            />
          </div>

          <div class="flex flex-col items-start text-right flex-1 min-w-0">
            <h4
              class="text-white font-black text-[15px] leading-snug tracking-tight drop-shadow-sm line-clamp-2"
            >
              {{ brandingStore.appName || 'محطة مياه المنارة' }}
            </h4>
            <p
              class="text-[8.5px] font-black uppercase tracking-wider mt-0.5"
              :class="isIntern ? 'text-amber-100' : 'text-sky-100'"
            >
              {{ isIntern ? 'Official Intern Identity' : 'Official Employee Identity' }}
            </p>
          </div>
        </div>

        <!-- الصورة الشخصية -->
        <div class="z-10 mt-2.5 relative">
          <div
            class="absolute inset-0 blur-2xl opacity-25 rounded-full transition-all duration-500"
            :class="isIntern ? 'bg-amber-400' : 'bg-sky-400'"
          ></div>
          <div
            class="w-[126px] h-[126px] rounded-full border-[5px] border-white ring-2 shadow-[0_10px_30px_rgba(0,0,0,0.14)] bg-slate-50 overflow-hidden relative z-10"
            :class="isIntern ? 'ring-amber-500/40' : 'ring-sky-500/40'"
          >
            <img
              v-if="employee.profile_photo?.url || employee.photo_url || employee.avatar"
              :src="employee.profile_photo?.url || employee.photo_url || employee.avatar"
              class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              alt="صورة الهوية الرسمية"
            />
            <div
              v-else
              class="w-full h-full flex items-center justify-center text-slate-300 bg-gradient-to-br from-slate-100 to-slate-200"
            >
              <svg class="w-18 h-18" fill="currentColor" viewBox="0 0 24 24">
                <path
                  d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
                />
              </svg>
            </div>
          </div>
        </div>

        <!-- الاسم، المسمى الوظيفي، والرقم الوظيفي -->
        <div class="mt-3 w-full px-6 flex flex-col items-center z-10">
          <h2 class="text-lg font-black text-slate-800 tracking-tight leading-snug line-clamp-2">
            {{ employee.full_name }}
          </h2>

          <!-- شارة المسمى الوظيفي أو التخصص الأكاديمي للمتدرب -->
          <div
            v-if="jobTitle"
            class="mt-1.5 inline-flex items-center justify-center px-3.5 py-0.5 rounded-full border max-w-full"
            :class="
              isIntern
                ? 'bg-amber-50 text-amber-900 border-amber-200/90'
                : 'bg-blue-50/80 text-blue-900 border-blue-200/90'
            "
          >
            <span class="text-xs font-extrabold tracking-tight truncate">
              {{ jobTitle }}
            </span>
          </div>

          <div class="mt-2 flex gap-2 justify-center w-full">
            <div
              class="px-3.5 py-0.5 rounded-xl border shadow-2xs flex items-center gap-2"
              :class="
                isIntern ? 'bg-amber-50/80 border-amber-200/80' : 'bg-sky-50/80 border-sky-200/80'
              "
            >
              <span
                class="text-[8px] font-black uppercase tracking-wider"
                :class="isIntern ? 'text-amber-700' : 'text-sky-700'"
              >
                System ID
              </span>
              <span class="text-xs font-mono font-black text-slate-800">
                {{ employee.employee_number }}
              </span>
            </div>
          </div>
        </div>

        <!-- منطقة المسح الضوئي الموحدة (رمز QR + الباركود الخطي) -->
        <div class="mt-auto mb-3.5 z-10 w-full px-6 flex justify-center">
          <div
            class="w-full bg-white rounded-2xl border border-slate-200/90 shadow-xs px-3.5 py-2 flex flex-col items-center transition-transform duration-300 group-hover:scale-[1.01]"
          >
            <!-- رمز QR ثنائي الأبعاد -->
            <qrcode-vue
              :value="String(scanValue)"
              :size="70"
              level="M"
              render-as="svg"
              class="rounded-md"
            />

            <!-- فاصل بصري دقيق -->
            <div class="w-full border-t border-slate-100 my-1.5"></div>

            <!-- الباركود الخطي CODE128 -->
            <div class="w-full flex justify-center px-1">
              <svg ref="barcodeElementFront" class="w-full h-auto max-h-[28px]"></svg>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. الوجه الخلفي للبطاقة (Back Side - خلفية بيضاء ونصوص داكنة) -->
      <div
        v-if="!isPublic"
        class="w-[340px] h-[540px] bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(15,23,42,0.18)] overflow-hidden relative flex flex-col items-center text-center text-slate-800 border border-slate-200 transition-all duration-500"
      >
        <!-- خلفية نقطية خفيفة متطابقة مع الوجه الأمامي -->
        <div
          class="absolute inset-0 opacity-[0.03] pointer-events-none"
          style="
            background-image: radial-gradient(#1e293b 2px, transparent 2px);
            background-size: 20px 20px;
          "
        ></div>

        <!-- شريط الهوية العلوي -->
        <div
          class="absolute top-0 inset-x-0 h-1.5"
          :class="isIntern ? 'bg-amber-500' : 'bg-sky-500'"
        ></div>

        <!-- لمسات لونية هادئة في الخلفية -->
        <div
          class="absolute top-[-10%] right-[-10%] w-60 h-60 rounded-full blur-[70px] pointer-events-none"
          :class="isIntern ? 'bg-amber-400/10' : 'bg-sky-400/10'"
        ></div>
        <div
          class="absolute bottom-[18%] left-[-15%] w-52 h-52 rounded-full blur-[60px] pointer-events-none"
          :class="isIntern ? 'bg-orange-400/10' : 'bg-blue-400/10'"
        ></div>

        <!-- تعليمات الاستخدام متوسطة عمودياً -->
        <div class="px-7 z-10 relative flex-1 flex flex-col justify-center">
          <div
            class="w-12 h-1 mx-auto mb-4 rounded-full bg-gradient-to-r"
            :class="isIntern ? 'from-amber-500 to-orange-400' : 'from-sky-500 to-blue-600'"
          ></div>
          <h4 class="font-black text-lg text-slate-900 tracking-wide">تعليمات الاستخدام</h4>

          <div
            class="text-[11.5px] text-slate-700 mt-5 leading-relaxed font-semibold text-justify bg-slate-50/90 p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2.5"
          >
            <p>
              هذه البطاقة تعتبر مستنداً رسمياً يثبت هوية حاملها وتبقى ملكاً لشركة
              <strong class="font-black" :class="isIntern ? 'text-amber-700' : 'text-blue-700'">
                {{ brandingStore.appName || 'محطة مياه المنارة' }} </strong
              >. يلتزم حاملها بإبرازها وحملها بشكل دائم طوال فترة تواجده داخل مرافق وفروع المنشأة.
              تُستخدم في عمليات التحقق وضبط الأمن والسلامة المهنية.
            </p>

            <p class="pt-2 border-t border-slate-200/80 font-bold text-slate-800">
              في حالة فقدانها، يرجى إخطار إدارة الموارد البشرية فوراً.
            </p>
          </div>
        </div>

        <!-- تذييل الوجه الخلفي -->
        <div
          class="w-full flex justify-between items-center px-7 py-4 border-t border-slate-200/80 bg-slate-50/80 z-10"
        >
          <p class="text-[9px] text-slate-600 font-mono tracking-widest uppercase font-bold">
            {{ brandingStore.appName ? 'SYSTEM-IDENTITY' : 'PANDA-ERP-SYS' }}
          </p>
          <p class="text-[9px] text-slate-600 font-mono tracking-widest font-black">
            {{ new Date().getFullYear() }} ©
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed, nextTick } from 'vue'
import JsBarcode from 'jsbarcode'
import QrcodeVue from 'qrcode.vue'
import { useBrandingStore } from '@/stores/brandingStore'

const props = defineProps({
  employee: { type: Object, required: true },
  isPublic: { type: Boolean, default: false },
})

const brandingStore = useBrandingStore()
const barcodeElementFront = ref(null)

const isIntern = computed(() => {
  const type = props.employee.employment_type?.value || props.employee.employment_type
  return type === 'intern' || props.employee.employee_number?.toUpperCase().startsWith('INT-')
})

const jobTitle = computed(() => {
  if (props.employee.position?.name) {
    return props.employee.position.name
  }
  if (isIntern.value && props.employee.academic_major) {
    return props.employee.academic_major
  }
  return ''
})

const scanValue = computed(() => {
  return props.employee.barcode || props.employee.employee_number || ''
})

const generateBarcode = () => {
  nextTick(() => {
    if (barcodeElementFront.value && scanValue.value) {
      JsBarcode(barcodeElementFront.value, String(scanValue.value), {
        format: 'CODE128',
        width: 1.8,
        height: 28,
        displayValue: false,
        margin: 0,
        background: 'transparent',
        lineColor: '#0f172a',
      })
    }
  })
}

onMounted(() => {
  generateBarcode()
})

watch([scanValue, () => props.isPublic], () => {
  generateBarcode()
})
</script>

<style scoped>
.logo-holder img {
  image-rendering: -webkit-optimize-contrast;
}

@media print {
  body * {
    visibility: hidden;
  }
  .hide-on-print {
    display: none !important;
  }
  #id-card-content,
  #id-card-content * {
    visibility: visible;
  }
  #id-card-content {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    display: flex !important;
    flex-direction: row !important;
    justify-content: center !important;
    align-items: flex-start !important;
    gap: 15px !important;
  }
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
}
</style>
