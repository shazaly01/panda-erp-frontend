import { ref } from 'vue'

/**
 * أخطاء الخادم: ما يخص حقلاً ظاهراً يُعرض تحته، والباقي رسالة عامة واحدة فوق الأزرار
 *
 * @param {string[]} fields أسماء الحقول الظاهرة في النموذج
 */
export function useFormErrors(fields = []) {
  const errors = ref({})
  const generalError = ref('')

  const clearErrors = () => {
    errors.value = {}
    generalError.value = ''
  }

  const showErrors = (error, fallback = 'تعذر الحفظ. حاول مرة أخرى.') => {
    clearErrors()

    if (!error.response) {
      generalError.value = 'تعذر الاتصال بالخادم. تأكد من الاتصال ثم حاول مرة أخرى.'
      return
    }

    const others = []
    Object.entries(error.response.data?.errors || {}).forEach(([key, messages]) => {
      const field = key.replace(/^payment\./, '')
      const text = [].concat(messages)
      if (fields.includes(field)) errors.value[field] = text[0]
      else others.push(...text)
    })

    if (others.length > 0) {
      generalError.value = [...new Set(others)].join(' ')
    } else if (Object.keys(errors.value).length === 0) {
      generalError.value =
        error.response.status === 403
          ? 'ليست لديك صلاحية لهذا الإجراء.'
          : error.response.data?.message || fallback
    }
  }

  return { errors, generalError, clearErrors, showErrors }
}

/**
 * أول رسالة خطأ من الخادم، للأزرار التي لا نموذج لها
 */
export function errorMessage(error, fallback = 'تعذر تنفيذ الإجراء. حاول مرة أخرى.') {
  const messages = Object.values(error.response?.data?.errors || {}).flat()
  return messages[0] || error.response?.data?.message || fallback
}
