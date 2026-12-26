<!-- src/modules/shareholding/views/members/ShareCertificatePrint.vue -->
<!-- شهادة الأسهم على ورقة بيضاء باسم المنشأة وشعارها -->
<template>
  <div class="min-h-screen bg-gray-100 p-4 text-black print:min-h-0 print:bg-white print:p-0">
    <div class="mx-auto mb-4 flex max-w-4xl justify-end gap-3 print:hidden" dir="rtl">
      <AppButton :disabled="!certificate" @click="print">طباعة</AppButton>
    </div>

    <p v-if="!certificate" class="py-16 text-center">{{ loadError || 'جارٍ التحميل...' }}</p>

    <article
      v-else
      class="mx-auto max-w-4xl border-4 border-double border-black bg-white p-10 text-center"
      dir="rtl"
    >
      <img
        v-if="branding.logoFullUrl || branding.logoMiniUrl"
        :src="branding.logoFullUrl || branding.logoMiniUrl"
        :alt="branding.appName"
        class="mx-auto h-20 object-contain"
      />
      <h1 class="mt-3 text-2xl font-bold">{{ branding.appName }}</h1>
      <h2 class="mt-6 text-3xl font-bold">شهادة أسهم</h2>
      <p class="mt-1 text-sm">رقم {{ certificate.number }}</p>

      <p class="mt-10 text-lg leading-loose">
        تشهد {{ branding.appName }} بأن
        <strong class="text-xl">{{ certificate.member_name }}</strong>
        <br />
        رقم العضوية <strong>{{ certificate.member_number }}</strong
        ><template v-if="certificate.national_id"
          >، الرقم الوطني <strong dir="ltr">{{ certificate.national_id }}</strong>
        </template>
        <br />
        يملك <strong>{{ sharesText(certificate.shares_count) }}</strong> بقيمة
        <strong>{{ formatCurrency(certificate.unit_value) }}</strong> للسهم، وجملتها
        <strong>{{ formatCurrency(certificate.total_value) }}</strong>
      </p>

      <p class="mt-4">
        أرقام الأسهم من <strong>{{ certificate.serial_from }}</strong> إلى
        <strong>{{ certificate.serial_to }}</strong>
      </p>
      <p class="mt-2">صدرت بتاريخ {{ formatDate(certificate.issued_at) }}</p>
      <p v-if="certificate.status !== 'active'" class="mt-4 text-xl font-bold">هذه الشهادة ملغاة</p>

      <div class="mt-20 grid grid-cols-2 gap-16 text-sm font-bold">
        <p class="border-t border-black pt-2">التوقيع</p>
        <p class="border-t border-black pt-2">الختم</p>
      </div>
    </article>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useBrandingStore } from '@/stores/brandingStore'
import AppButton from '@/components/ui/AppButton.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { sharesText } from '@/modules/shareholding/shares'
import { formatCurrency, formatDate } from '@/utils/formatters'
import service from '@/modules/shareholding/services/shareholding.service'

const route = useRoute()
const branding = useBrandingStore()
const certificate = ref(null)
const loadError = ref('')

const print = () => window.print()

onMounted(async () => {
  try {
    const { data } = await service.certificate(route.params.id)
    certificate.value = data.data
    await nextTick()
    // ننتظر الشعار حتى لا تُطبع الشهادة بدونه
    await Promise.all([...document.images].map((image) => image.decode().catch(() => {})))
    print()
  } catch (error) {
    loadError.value = errorMessage(error, 'تعذر تحميل الشهادة.')
  }
})
</script>
