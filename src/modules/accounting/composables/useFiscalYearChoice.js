import { computed, ref } from 'vue'
import { useFiscalYearStore } from '@/modules/accounting/stores/fiscalYearStore'
import { todayString } from '@/utils/dates'

/**
 * اختيار السنة المالية مع سنة مناسبة جاهزة
 *
 * @param {'current'|'ended'} prefer السنة الجارية، أو آخر سنة انتهت (للتوزيع والتسويات)
 */
export function useFiscalYearChoice(prefer = 'current') {
  const store = useFiscalYearStore()
  const yearId = ref(null)

  const years = computed(() => store.fiscalYears) // من الأحدث إلى الأقدم
  const year = computed(() => years.value.find((item) => item.id === yearId.value) || null)

  const loadYears = async (preselectedId = null) => {
    await store.fetchFiscalYears()
    const today = todayString()
    const preferred = years.value.find((item) =>
      prefer === 'ended'
        ? item.end_date < today
        : item.start_date <= today && item.end_date >= today,
    )
    const preselected = years.value.find((item) => item.id === preselectedId)
    yearId.value = (preselected || preferred || years.value[0])?.id || null
  }

  return { years, year, yearId, loadYears }
}
