// src/modules/accounting/views/reports/composables/useReportLinks.js
// روابط التنقل بين التقارير المالية: لا يظهر الرابط إلا إذا كان المسار موجوداً ويملك المستخدم صلاحيته.
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'

export function useReportLinks() {
  const router = useRouter()
  const authStore = useAuthStore()

  // يعيد الوجهة نفسها إن كانت متاحة للمستخدم، وإلا null
  const guard = (to) => {
    if (!router.hasRoute(to.name)) return null
    const permission = router.resolve(to).meta?.permission
    return !permission || authStore.can(permission) ? to : null
  }

  /**
   * كشف حساب لحساب واحد خلال فترة
   * @param {number|string} accountId
   * @param {{ from: string, to: string, includeDrafts: boolean }} period
   */
  const statementRoute = (accountId, { from, to, includeDrafts }) =>
    guard({
      name: 'account-statement.index',
      query: {
        target_type: 'account',
        target_id: accountId,
        from_date: from,
        to_date: to,
        include_drafts: String(Boolean(includeDrafts)),
      },
    })

  /**
   * قائمة الدخل لفترة
   * @param {{ from: string, to: string, includeDrafts: boolean }} period
   */
  const incomeStatementRoute = ({ from, to, includeDrafts }) =>
    guard({
      name: 'income-statement.index',
      query: { from_date: from, to_date: to, include_drafts: String(Boolean(includeDrafts)) },
    })

  return { guard, statementRoute, incomeStatementRoute }
}
