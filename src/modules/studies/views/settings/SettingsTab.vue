<!-- src/modules/studies/views/settings/SettingsTab.vue -->
<template>
  <AppCard>
    <p v-if="loading" class="py-10 text-center text-sm text-text-muted">جارٍ التحميل...</p>
    <form v-else-if="form" class="space-y-5" @submit.prevent="save">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <AppInput
            id="settings-whatsapp"
            v-model="form.whatsapp_phone"
            label="واتساب استقبال الطلبات"
            placeholder="0912345678"
            dir="ltr"
          />
          <p class="mt-1 text-xs text-text-muted">يفتح للعميل بعد «عايز أبدأ» ومعه رقم طلبه.</p>
          <AppFieldError :message="errors.whatsapp_phone" />
        </div>
        <div>
          <AppInput
            id="settings-url"
            v-model="form.app_url"
            label="رابط التطبيق في المتجر"
            placeholder="https://play.google.com/..."
            dir="ltr"
          />
          <p class="mt-1 text-xs text-text-muted">يُكتب تحت كل دراسة تنشرها في القروبات.</p>
          <AppFieldError :message="errors.app_url" />
        </div>
      </div>
      <div class="md:w-1/2 md:pl-2">
        <AppInput
          id="settings-threshold"
          v-model="form.estimate_threshold_percent"
          type="number"
          label="متى يصير السعر تقديرياً؟ (تحرك الدولار %)"
        />
        <p class="mt-1 text-xs text-text-muted">
          إذا تحرك الدولار بهذه النسبة أو أكثر، تُقدَّر أسعار البنود التي تتبعه حتى تؤكدها.
        </p>
        <AppFieldError :message="errors.estimate_threshold_percent" />
      </div>
      <div>
        <AppTextarea
          id="settings-disclaimer"
          v-model="form.disclaimer"
          label="التنبيه الذي يظهر مع كل دراسة"
          rows="3"
        />
        <AppFieldError :message="errors.disclaimer" />
      </div>
      <div>
        <AppTextarea
          id="settings-commission"
          v-model="form.commission_notice"
          label="نص العمولة، حتى يعرف المستخدم من أين دخلك"
          rows="3"
        />
        <AppFieldError :message="errors.commission_notice" />
      </div>
      <AppFieldError :message="generalError" />
      <div class="flex justify-end border-t border-surface-border pt-4">
        <AppButton type="submit" :disabled="saving">
          {{ saving ? 'جارٍ الحفظ...' : 'حفظ الإعدادات' }}
        </AppButton>
      </div>
    </form>
    <p v-else class="py-10 text-center text-sm font-bold text-danger">{{ loadProblem }}</p>
  </AppCard>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import service from '@/modules/studies/services/studiesApp.service'

const toast = useToast()
const form = ref(null)
const loading = ref(true)
const loadProblem = ref('')
const saving = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'whatsapp_phone',
  'app_url',
  'estimate_threshold_percent',
  'disclaimer',
  'commission_notice',
])

// الهاتف يعود بمفتاح الدولة، ويُعرض كذلك حتى يتأكد صاحبه أنه صحيح
const show = (data) => {
  form.value = { ...data, whatsapp_phone: data.whatsapp_phone || '', app_url: data.app_url || '' }
}

onMounted(async () => {
  try {
    show((await service.settings()).data.data)
  } catch (error) {
    loadProblem.value = errorMessage(error, 'تعذر تحميل الإعدادات.')
  } finally {
    loading.value = false
  }
})

const save = async () => {
  if (saving.value) return
  clearErrors()
  saving.value = true
  try {
    const { data } = await service.saveSettings({
      ...form.value,
      whatsapp_phone: form.value.whatsapp_phone.trim() || null,
      app_url: form.value.app_url.trim() || null,
    })
    toast.success(data.message)
    show(data.data)
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
