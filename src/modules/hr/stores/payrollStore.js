import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import payrollService from '../services/payroll.service'

const roundMoney = (val) => Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100

const emptySummary = () => ({
  total_basic: 0,
  total_allowances: 0,
  total_pre_net_deductions: 0,
  total_post_net_deductions: 0,
  total_deductions: 0,
  total_net_before_post_deductions: 0,
  total_net: 0,
  total_previous_unpaid: 0,
  total_due_with_arrears: 0,
  total_company_contributions: 0,
  employee_count: 0,
  rule_columns: [],
  column_totals: {},
  items: {},
})

export const usePayrollStore = defineStore('hrPayroll', () => {
  const payslipPreview = ref(null)
  const isInitializing = ref(false)
  const isPosting = ref(false)
  const isDisbursing = ref(false)
  const isRollingBack = ref(false)
  const loading = ref(false)
  const error = ref(null)

  // المسير القائم للشهر الحالي أو المسير الجاري تعديله (إن وجد)
  const activeBatch = ref(null)

  // المبلغ المستلم للصرف وسياسة التوزيع عند العجز (current_first | cumulative_proportional)
  const disbursedAmount = ref(0)
  const hasCustomDisbursedAmount = ref(false)
  const disbursementMode = ref('current_first')

  // قائمة الموظفين المؤهلين للفترة المحددة مع حالة is_processed
  const eligibleEmployees = ref([])
  const isEligibleLoading = ref(false)

  // معرفات الموظفين المرحلين في مسيرات أخرى
  const processedEmployeeIds = ref([])

  const batchesHistory = ref([])
  const batchesPagination = ref(null)

  const batchSummary = ref(emptySummary())
  const isSummaryLoading = ref(false)

  // معرف المسير القابل للتعديل حالياً (null في حالة إعداد مسير جديد)
  const editingBatchId = computed(() => {
    return activeBatch.value && activeBatch.value.can_edit ? activeBatch.value.id : null
  })

  // هل المسير المعروض حالياً مقفل زمنياً لوجود شهر أحدث معتمد؟
  const isCurrentBatchLocked = computed(() => {
    return Boolean(activeBatch.value && !activeBatch.value.can_edit)
  })

  // إجمالي المستحق الشامل (صافي الشهر الحالي + التراكمي السابق)
  const totalDueWithArrears = computed(() => {
    const summary = batchSummary.value
    if (summary.total_due_with_arrears !== undefined && summary.total_due_with_arrears !== null) {
      return roundMoney(summary.total_due_with_arrears)
    }
    return roundMoney(Number(summary.total_net || 0) + Number(summary.total_previous_unpaid || 0))
  })

  // هل يوجد تراكمي سابق لدى أي موظف في المسير الحالي؟
  const hasPreviousArrears = computed(() => {
    return roundMoney(batchSummary.value.total_previous_unpaid) > 0
  })

  // نسبة الصرف المحسوبة تلقائياً (تطابق تماماً PayrollPostingService::resolveDisbursementTotals)
  const disbursementPercentage = computed(() => {
    const net = roundMoney(batchSummary.value.total_net)
    const totalDue = totalDueWithArrears.value
    const disbursed = roundMoney(disbursedAmount.value)
    if (totalDue <= 0) return 100
    const denominator =
      disbursementMode.value === 'cumulative_proportional' && totalDue > 0
        ? totalDue
        : net > 0
          ? net
          : totalDue
    return roundMoney(Math.max(0, (disbursed / denominator) * 100))
  })

  // مزامنة المبلغ المصروف مع إجمالي المستحق للموظفين المحددين
  function syncDisbursementWithTotal(totalNet, totalDue = null) {
    const net = roundMoney(totalNet)
    const maxAllowed = roundMoney(totalDue !== null ? totalDue : net)
    if (maxAllowed <= 0) {
      disbursedAmount.value = 0
      return
    }

    if (hasCustomDisbursedAmount.value) {
      disbursedAmount.value = roundMoney(Math.max(0, Math.min(maxAllowed, disbursedAmount.value)))
    } else {
      disbursedAmount.value = net
    }
  }

  // إدخال المبلغ المستلم للصرف (يقبل حتى إجمالي الحالي + التراكمي لسداد المتأخرات)
  function setDisbursedAmount(amount) {
    const parsed = Number(amount)
    const net = roundMoney(batchSummary.value.total_net)
    const maxAllowed = totalDueWithArrears.value
    const safeAmount = Number.isFinite(parsed) ? Math.max(0, parsed) : 0
    const clampedAmount =
      maxAllowed > 0 ? roundMoney(Math.min(maxAllowed, safeAmount)) : roundMoney(safeAmount)

    hasCustomDisbursedAmount.value = net > 0 ? clampedAmount !== net : true
    disbursedAmount.value = clampedAmount
  }

  // تغيير سياسة التوزيع عند العجز (current_first | cumulative_proportional)
  function setDisbursementMode(mode) {
    if (mode === 'current_first' || mode === 'cumulative_proportional') {
      disbursementMode.value = mode
    }
  }

  // إعادة ضبط المبلغ ليغطي كامل صافي الشهر الحالي (100%)
  function resetDisbursedToFull() {
    hasCustomDisbursedAmount.value = false
    disbursedAmount.value = roundMoney(batchSummary.value.total_net)
  }

  // ضبط المبلغ ليغطي الشهر الحالي + كامل التراكمي السابق
  function setDisbursedToTotalWithArrears() {
    const totalDue = totalDueWithArrears.value
    const net = roundMoney(batchSummary.value.total_net)
    hasCustomDisbursedAmount.value = totalDue !== net
    disbursedAmount.value = totalDue
  }

  // تقسيم المبلغ المستلم على الموظفين المحددين مطابقةً تماماً لمنطق PayrollPostingService في الباك-إند
  function computeEmployeesDisbursement(selectedIds) {
    const map = {}
    const items = batchSummary.value.items || {}
    const totalNet = roundMoney(batchSummary.value.total_net)
    const totalArrears = roundMoney(batchSummary.value.total_previous_unpaid)
    const totalDue = roundMoney(totalNet + totalArrears)
    const effectiveDisbursed = roundMoney(disbursedAmount.value)
    const mode = disbursementMode.value

    if (!Array.isArray(selectedIds) || selectedIds.length === 0) {
      return map
    }

    const activeIds = selectedIds.filter((empId) => Boolean(items[empId]))
    const allocations = {}

    if (effectiveDisbursed <= 0 || totalDue <= 0) {
      for (const empId of activeIds) {
        allocations[empId] = { current: 0, arrears: 0 }
      }
    } else if (effectiveDisbursed >= totalDue) {
      for (const empId of activeIds) {
        const item = items[empId]
        allocations[empId] = {
          current: roundMoney(item.net_salary),
          arrears: roundMoney(item.previous_unpaid_balance ?? 0),
        }
      }
    } else if (effectiveDisbursed >= totalNet) {
      // مرحلتان: تغطية الشهر الحالي 100% + توزيع الفائض نسبياً على أصحاب التراكمي فقط
      const surplus = roundMoney(effectiveDisbursed - totalNet)
      let lastArrearsId = null
      for (const empId of activeIds) {
        if (roundMoney(items[empId]?.previous_unpaid_balance ?? 0) > 0) {
          lastArrearsId = empId
        }
      }

      let distributedSurplus = 0
      const arrearsRatio = totalArrears > 0 ? surplus / totalArrears : 0

      for (const empId of activeIds) {
        const item = items[empId]
        const prevArrears = roundMoney(item.previous_unpaid_balance ?? 0)
        let paidArrears = 0

        if (prevArrears > 0 && surplus > 0) {
          if (empId === lastArrearsId) {
            paidArrears = roundMoney(
              Math.max(0, Math.min(prevArrears, surplus - distributedSurplus)),
            )
          } else {
            paidArrears = roundMoney(minAmount(prevArrears, prevArrears * arrearsRatio))
            distributedSurplus = roundMoney(distributedSurplus + paidArrears)
          }
        }

        allocations[empId] = {
          current: roundMoney(item.net_salary),
          arrears: paidArrears,
        }
      }
    } else if (mode === 'cumulative_proportional') {
      // أسلوب 2 عند العجز: توزيع نسبي على إجمالي المستحق التراكمي
      let lastPositiveId = null
      for (const empId of activeIds) {
        const due = roundMoney(
          Number(items[empId]?.net_salary ?? 0) +
            Number(items[empId]?.previous_unpaid_balance ?? 0),
        )
        if (due > 0) lastPositiveId = empId
      }

      let distributedSum = 0
      const ratio = totalDue > 0 ? effectiveDisbursed / totalDue : 0

      for (const empId of activeIds) {
        const item = items[empId]
        const currentNet = roundMoney(item.net_salary)
        const prevArrears = roundMoney(item.previous_unpaid_balance ?? 0)
        const empDue = roundMoney(currentNet + prevArrears)
        let share = 0

        if (empDue <= 0) {
          share = 0
        } else if (empId === lastPositiveId) {
          share = roundMoney(Math.max(0, Math.min(empDue, effectiveDisbursed - distributedSum)))
        } else {
          share = roundMoney(minAmount(empDue, empDue * ratio))
          distributedSum = roundMoney(distributedSum + share)
        }

        const paidCurrent = roundMoney(minAmount(currentNet, share))
        const paidArrears = roundMoney(Math.max(0, share - paidCurrent))
        allocations[empId] = { current: paidCurrent, arrears: paidArrears }
      }
    } else {
      // أسلوب 1 الافتراضي عند العجز: نسبة متساوية من صافي الشهر الحالي
      let lastPositiveId = null
      for (const empId of activeIds) {
        if (roundMoney(items[empId]?.net_salary ?? 0) > 0) {
          lastPositiveId = empId
        }
      }

      let distributedSum = 0
      const ratio = totalNet > 0 ? effectiveDisbursed / totalNet : 0

      for (const empId of activeIds) {
        const item = items[empId]
        const currentNet = roundMoney(item.net_salary)
        let paidCurrent = 0

        if (currentNet <= 0) {
          paidCurrent = 0
        } else if (empId === lastPositiveId) {
          paidCurrent = roundMoney(
            Math.max(0, Math.min(currentNet, effectiveDisbursed - distributedSum)),
          )
        } else {
          paidCurrent = roundMoney(minAmount(currentNet, currentNet * ratio))
          distributedSum = roundMoney(distributedSum + paidCurrent)
        }

        allocations[empId] = { current: paidCurrent, arrears: 0 }
      }
    }

    for (const empId of activeIds) {
      const item = items[empId]
      const currentNet = roundMoney(item.net_salary)
      const prevArrears = roundMoney(item.previous_unpaid_balance ?? 0)
      const paidCurrent = roundMoney(allocations[empId]?.current ?? 0)
      const paidArrears = roundMoney(allocations[empId]?.arrears ?? 0)
      const paidAmount = roundMoney(paidCurrent + paidArrears)
      const remainingCurrent = roundMoney(Math.max(0, currentNet - paidCurrent))
      const closingUnpaid = roundMoney(Math.max(0, prevArrears - paidArrears) + remainingCurrent)

      map[empId] = {
        basic_salary: roundMoney(item.basic_salary),
        total_allowances: roundMoney(item.total_allowances),
        total_pre_net_deductions: roundMoney(item.total_pre_net_deductions ?? 0),
        total_post_net_deductions: roundMoney(item.total_post_net_deductions ?? 0),
        total_deductions: roundMoney(item.total_deductions),
        total_company_contributions: roundMoney(item.total_company_contributions ?? 0),
        net_before_post_deductions: roundMoney(item.net_before_post_deductions ?? currentNet),
        net_salary: currentNet,
        previous_unpaid_balance: prevArrears,
        total_due_with_arrears: roundMoney(currentNet + prevArrears),
        paid_for_current: paidCurrent,
        paid_for_arrears: paidArrears,
        paid_amount: paidAmount,
        remaining_amount: remainingCurrent,
        closing_unpaid_balance: closingUnpaid,
        payment_method: item.payment_method || 'bank',
        lines: item.lines || {},
      }
    }

    return map
  }

  function minAmount(a, b) {
    return a < b ? a : b
  }

  /**
   * التهيئة التلقائية الذكية للشهر الحالي أو تحميل مسير محدد للتعديل
   */
  async function initializePayroll(params = {}) {
    isInitializing.value = true
    error.value = null
    try {
      const response = await payrollService.initialize(params)
      const data = response.data?.data || {}

      activeBatch.value = data.active_batch || null
      eligibleEmployees.value = data.employees || []
      processedEmployeeIds.value = (data.employees || [])
        .filter((emp) => emp.is_processed)
        .map((emp) => emp.id)

      if (activeBatch.value) {
        const savedAmount = roundMoney(activeBatch.value.disbursed_amount ?? 0)
        const savedPct = roundMoney(activeBatch.value.disbursement_percentage ?? 100)
        disbursedAmount.value = savedAmount
        disbursementMode.value = activeBatch.value.disbursement_mode || 'current_first'
        hasCustomDisbursedAmount.value = savedPct !== 100
      } else {
        hasCustomDisbursedAmount.value = false
        disbursementMode.value = 'current_first'
        disbursedAmount.value = 0
      }

      return data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل تحميل بيانات مسير الرواتب'
      throw err
    } finally {
      isInitializing.value = false
    }
  }

  /**
   * جلب الموظفين المؤهلين لمسير الرواتب لفترة مالية محددة ونوع مسير
   */
  async function fetchEligibleEmployees(payPeriodId, runType, batchId = null) {
    if (!payPeriodId || !runType) {
      eligibleEmployees.value = []
      processedEmployeeIds.value = []
      return []
    }

    isEligibleLoading.value = true
    error.value = null
    try {
      const params = {
        pay_period_id: payPeriodId,
        run_type: runType,
      }
      if (batchId) {
        params.batch_id = batchId
      }

      const response = await payrollService.getEligibleEmployees(params)
      const employees = response.data.data || []
      eligibleEmployees.value = employees

      processedEmployeeIds.value = employees.filter((emp) => emp.is_processed).map((emp) => emp.id)

      return employees
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل جلب قائمة الموظفين المؤهلين'
      eligibleEmployees.value = []
      processedEmployeeIds.value = []
      throw err
    } finally {
      isEligibleLoading.value = false
    }
  }

  async function previewPayroll(employeeId, payPeriodId, runType, batchId = null) {
    loading.value = true
    error.value = null
    payslipPreview.value = null
    try {
      const payload = {
        employee_id: employeeId,
        pay_period_id: payPeriodId,
        run_type: runType,
      }
      if (batchId) {
        payload.batch_id = batchId
      }

      const response = await payrollService.preview(payload)
      payslipPreview.value = response.data.data
      return payslipPreview.value
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل حساب ومعاينة الراتب'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function postPayrollBatch(payload) {
    isPosting.value = true
    error.value = null
    try {
      const response = await payrollService.postBatch(payload)
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || err.response?.data?.message || 'فشلت عملية اعتماد وترحيل الرواتب'
      throw err
    } finally {
      isPosting.value = false
    }
  }

  async function disbursePayrollBatch(batchId, payload) {
    isDisbursing.value = true
    error.value = null
    try {
      const response = await payrollService.disburseBatch(batchId, payload)
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || err.response?.data?.message || 'فشلت عملية تسجيل صرف الرواتب'
      throw err
    } finally {
      isDisbursing.value = false
    }
  }

  async function rollbackPayrollBatch(batchId, reason) {
    isRollingBack.value = true
    error.value = null
    try {
      const response = await payrollService.rollbackBatch(batchId, { reason })
      batchesHistory.value = batchesHistory.value.filter((b) => b.id !== batchId)
      return response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشلت عملية التراجع عن المسير'
      throw err
    } finally {
      isRollingBack.value = false
    }
  }

  function clearPreview() {
    payslipPreview.value = null
    error.value = null
  }

  async function fetchBatchesHistory(page = 1) {
    loading.value = true
    error.value = null
    try {
      const response = await payrollService.getBatches({ page })
      batchesHistory.value = response.data.data
      batchesPagination.value = response.data
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل جلب سجل المسيرات'
    } finally {
      loading.value = false
    }
  }

  async function fetchBatchSummary(employeeIds, payPeriodId, runType, batchId = null) {
    if (!employeeIds || employeeIds.length === 0 || !payPeriodId || !runType) {
      batchSummary.value = emptySummary()
      syncDisbursementWithTotal(0, 0)
      return
    }

    isSummaryLoading.value = true
    error.value = null
    try {
      const payload = {
        employee_ids: employeeIds,
        pay_period_id: payPeriodId,
        run_type: runType,
      }
      if (batchId) {
        payload.batch_id = batchId
      }

      const response = await payrollService.getSummary(payload)
      batchSummary.value = {
        ...emptySummary(),
        ...(response.data.data || {}),
      }

      syncDisbursementWithTotal(batchSummary.value.total_net, totalDueWithArrears.value)
    } catch (err) {
      error.value = err.response?.data?.message || 'فشل حساب الملخص'
    } finally {
      isSummaryLoading.value = false
    }
  }

  async function fetchProcessedEmployees(payPeriodId, runType) {
    if (!payPeriodId || !runType) return

    try {
      const response = await payrollService.getProcessedEmployees({
        pay_period_id: payPeriodId,
        run_type: runType,
      })
      processedEmployeeIds.value = response.data.data
    } catch (err) {
      console.error('فشل جلب قائمة الموظفين المرحلين', err)
      processedEmployeeIds.value = []
    }
  }

  return {
    payslipPreview,
    isInitializing,
    isPosting,
    isDisbursing,
    isRollingBack,
    loading,
    error,
    activeBatch,
    editingBatchId,
    isCurrentBatchLocked,
    totalDueWithArrears,
    hasPreviousArrears,
    disbursementPercentage,
    disbursedAmount,
    disbursementMode,
    hasCustomDisbursedAmount,
    eligibleEmployees,
    isEligibleLoading,
    processedEmployeeIds,
    batchesHistory,
    batchesPagination,
    batchSummary,
    isSummaryLoading,
    setDisbursedAmount,
    setDisbursementMode,
    resetDisbursedToFull,
    setDisbursedToTotalWithArrears,
    computeEmployeesDisbursement,
    initializePayroll,
    fetchEligibleEmployees,
    fetchProcessedEmployees,
    previewPayroll,
    postPayrollBatch,
    disbursePayrollBatch,
    rollbackPayrollBatch,
    clearPreview,
    fetchBatchesHistory,
    fetchBatchSummary,
  }
})
