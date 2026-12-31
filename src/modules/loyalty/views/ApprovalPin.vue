<!-- src/modules/loyalty/views/ApprovalPin.vue -->
<template>
  <div dir="rtl">
    <div class="mx-auto max-w-md space-y-6 pb-12">
      <h1 class="text-2xl font-bold text-text-primary">رمز الموافقة</h1>
      <AppCard>
        <p class="mb-5 text-sm leading-6 text-text-secondary">
          عندما يدفع عميل بنقاطه تختار اسمك على شاشة الكاشير وتكتب هذا الرمز. لا تعطه لأحد: كل
          موافقة تُسجَّل باسمك.
        </p>
        <form class="space-y-4" autocomplete="off" novalidate @submit.prevent="save">
          <div>
            <AppInput
              id="pin-new"
              v-model="form.pin"
              type="password"
              dir="ltr"
              label="الرمز الجديد (من 4 إلى 8 أرقام)"
            />
            <AppFieldError :message="errors.pin" />
          </div>
          <AppInput
            id="pin-again"
            v-model="form.pin_confirmation"
            type="password"
            dir="ltr"
            label="اكتب الرمز مرة أخرى"
          />
          <div>
            <AppInput
              id="pin-password"
              v-model="form.password"
              type="password"
              dir="ltr"
              label="كلمة مرورك في النظام"
            />
            <AppFieldError :message="errors.password" />
          </div>
          <AppFieldError :message="generalError" />
          <AppButton type="submit" class="w-full" :disabled="saving || !isReady">
            {{ saving ? 'جارٍ الحفظ...' : 'حفظ الرمز' }}
          </AppButton>
        </form>
        <p
          v-if="isSaved"
          class="animate-loyalty-enter mt-4 text-sm font-bold"
          :class="TONES.saving"
        >
          رمزك جاهز، ويظهر اسمك الآن للكاشير.
        </p>
      </AppCard>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { TONES } from '@/modules/loyalty/format'
import service from '@/modules/loyalty/services/loyalty.service'

const emptyForm = () => ({ pin: '', pin_confirmation: '', password: '' })

const form = ref(emptyForm())
const saving = ref(false)
const isSaved = ref(false)
const { errors, generalError, clearErrors, showErrors } = useFormErrors(['pin', 'password'])

const isReady = computed(() => form.value.pin && form.value.pin_confirmation && form.value.password)

const save = async () => {
  if (saving.value) return
  clearErrors()
  isSaved.value = false
  saving.value = true
  try {
    await service.setMyPin(form.value)
    form.value = emptyForm()
    isSaved.value = true
  } catch (error) {
    showErrors(error)
  } finally {
    saving.value = false
  }
}
</script>
