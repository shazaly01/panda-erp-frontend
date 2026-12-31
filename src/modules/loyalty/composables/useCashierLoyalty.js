import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useNow } from '@vueuse/core'
import { useToast } from 'vue-toastification'
import { useBrandingStore } from '@/stores/brandingStore'
import { errorMessage } from '@/composables/useFormErrors'
import { formatCurrency } from '@/utils/formatters'
import { pointsText } from '@/modules/loyalty/format'
import service from '@/modules/loyalty/services/loyalty.service'
import posTerminalService from '@/modules/sales/services/posTerminal.service'

const QUOTE_DELAY = 300
// الموافقة 5 دقائق عند الخادم، ونتركها قبل نهايتها حتى لا تنتهي أثناء الحفظ
const APPROVAL_SECONDS = 5 * 60 - 10

const round = (value) => Math.round((Number(value) || 0) * 100) / 100

/**
 * ولاء العميل أثناء البيع: عضويته، وعروض السلة، ودفعه بالنقاط.
 * الحساب كله عند الخادم، وهنا نرسل السلة ونعرض ما قاله. إذا كان الموديول مقفلاً لا يفعل شيئاً.
 *
 * @param {object} cart مراجع سلة الكاشير ودوالها
 */
export function useCashierLoyalty(cart) {
  const toast = useToast()
  const branding = useBrandingStore()

  const isTurnedOff = ref(false) // أُقفل الموديول والشاشة مفتوحة
  const isEnabled = computed(() => !isTurnedOff.value && !branding.isModuleHidden('loyalty'))

  const card = ref(null)
  const quote = ref(null)
  const quotedInputs = ref(null) // السلة التي حُسب لها quote
  const quoteError = ref('')
  const offerCode = ref('')
  const pointsAmount = ref(0)
  const approval = ref(null)
  const addingGift = ref(false)

  // البطاقة لعميل الفاتورة الحالي فقط، مهما تأخر رد سابق
  const member = computed(() =>
    card.value && card.value.partner_id === Number(cart.salePartnerId.value) ? card.value : null,
  )

  // =========================================================
  // حساب السلة
  // =========================================================
  // خصم العرض لا يدخل في المرسل، فلا يعيد تطبيق النتيجة طلب الحساب
  const inputs = computed(() => {
    if (!isEnabled.value || cart.lines.value.length === 0) return null
    return JSON.stringify({
      partner_id: cart.salePartnerId.value ? Number(cart.salePartnerId.value) : null,
      invoice_id: cart.invoiceId.value || null,
      offer_code: offerCode.value || null,
      points_amount: pointsAmount.value,
      discount_type: cart.discountType.value || 'fixed',
      discount_value: Math.max(0, round(cart.discountValue.value)),
      service_charge: cart.serviceCharge.value,
      delivery_fee: cart.deliveryFee.value,
      items: cart.lines.value.map((line) => {
        const discount = line.loyalty_offer_id ? 0 : Math.max(0, round(line.discount_value))
        return {
          id: line.id || null,
          product_id: Number(line.product_id),
          unit_id: line.unit_id ? Number(line.unit_id) : null,
          quantity: Number(line.quantity),
          unit_price: Number(line.unit_price),
          discount_type: discount > 0 ? line.discount_type || 'fixed' : 'fixed',
          discount_value: discount,
          tax_rate: Math.max(0, Number(line.tax_rate) || 0),
        }
      }),
    })
  })

  const isUpdating = computed(() => inputs.value !== null && inputs.value !== quotedInputs.value)

  const setLineOffer = (line, item) => {
    line.discount_type = item?.discount_type || 'fixed'
    line.discount_value = item?.discount_value || 0
    line.loyalty_offer_id = item?.loyalty_offer_id || null
    line.loyalty_offer_name = item?.loyalty_offer_name || ''
    cart.recalculateLine(line)
  }

  const applyQuote = (result, lines) => {
    lines.forEach((line, index) => {
      const item = result.items[index]
      // الخصم الذي كتبه الكاشير بيده يبقى كما هو
      if (item.loyalty_offer_id || line.loyalty_offer_id) setLineOffer(line, item)
    })
    quote.value = result
    // العضوية الموقوفة لا تأتي مع الحساب، ونبقي بطاقتها ليعرف الكاشير السبب
    if (result.member || member.value?.is_active) card.value = result.member
    if (!result.points) pointsAmount.value = 0
    else if (pointsAmount.value > result.points.max_amount) {
      pointsAmount.value = result.points.can_redeem ? result.points.max_amount : 0
    }
  }

  const turnOff = () => {
    cart.lines.value.filter((line) => line.loyalty_offer_id).forEach((line) => setLineOffer(line))
    isTurnedOff.value = true
    reset()
  }

  let timer = null
  let pending = null
  let sequence = 0 // آخر طلب وحده يُعتمد رده

  // true إذا صار الحساب مطابقاً لما أُرسل
  const requestQuote = () => {
    clearTimeout(timer)
    const sent = inputs.value
    if (pending?.sent === sent) return pending.promise
    const id = ++sequence
    const isLatest = () => id === sequence && sent === inputs.value

    const lines = [...cart.lines.value]
    const promise = service
      .quote(JSON.parse(sent))
      .then(({ data }) => {
        if (!isLatest()) return false
        quoteError.value = ''
        quotedInputs.value = sent
        applyQuote(data.data, lines)
        return true
      })
      .catch((error) => {
        if (error.response?.data?.code === 'loyalty_disabled') turnOff()
        else if (isLatest()) {
          quoteError.value = errorMessage(error, 'تعذر حساب العروض والنقاط.')
        }
        return false
      })
      .finally(() => {
        if (pending?.promise === promise) pending = null
      })
    pending = { sent, promise }
    return promise
  }

  watch(inputs, (value) => {
    clearTimeout(timer)
    quoteError.value = ''
    if (value === null) {
      quote.value = null
      quotedInputs.value = null
      return
    }
    timer = setTimeout(() => {
      if (isUpdating.value) requestQuote()
    }, QUOTE_DELAY)
  })

  /** الإجمالي المعروض محسوب بآخر تغيير في السلة. يُستدعى قبل كل ما يعتمد عليه */
  const ensureFresh = async () => {
    while (isUpdating.value) {
      quoteError.value = ''
      await requestQuote()
      if (quoteError.value) {
        toast.error(quoteError.value)
        return false
      }
    }
    return true
  }

  const requote = () => {
    quotedInputs.value = null
    return ensureFresh()
  }

  // =========================================================
  // العضو
  // =========================================================
  // قبل أول صنف لا يوجد حساب، فنجلب البطاقة وحدها
  const loadCard = async (partnerId) => {
    try {
      const { data } = await service.lookup({ partner_id: partnerId })
      if (partnerId === cart.salePartnerId.value) card.value = data.data.member
    } catch (error) {
      if (error.response?.data?.code === 'loyalty_disabled') turnOff()
      else console.error('تعذر جلب بطاقة العضو:', error)
    }
  }

  watch(
    [isEnabled, cart.salePartnerId],
    ([enabled, partnerId]) => {
      pointsAmount.value = 0
      approval.value = null
      if (enabled && partnerId && !member.value) loadCard(partnerId)
    },
    { immediate: true },
  )

  /** عضو اختاره الكاشير أو سجّله الآن. العميل نفسه قد يكون في الفاتورة قبل ضمه */
  const setMember = (found) => {
    card.value = found
    quotedInputs.value = null
    pending = null
    if (inputs.value !== null) requestQuote()
  }

  // =========================================================
  // العروض
  // =========================================================
  const savings = computed(() =>
    round((quote.value?.offers || []).reduce((sum, offer) => sum + offer.saving, 0)),
  )

  const addGift = async (suggestion) => {
    if (addingGift.value) return
    addingGift.value = true
    try {
      const { data } = await posTerminalService.searchProducts(cart.terminalId.value, {
        product_id: suggestion.product_id,
      })
      const product = data.data?.[0]
      const unit = product?.units?.find((row) =>
        suggestion.product_unit_id ? row.id === suggestion.product_unit_id : row.is_base_unit,
      )
      if (!unit) {
        toast.warning('الهدية غير متاحة في نقطة البيع هذه.')
        return
      }
      cart.addProduct(product, suggestion.missing, unit)
    } catch (error) {
      toast.error(errorMessage(error, 'تعذر إضافة الهدية.'))
    } finally {
      addingGift.value = false
    }
  }

  const setCode = (code) => {
    offerCode.value = String(code || '').trim()
  }

  // =========================================================
  // الدفع بالنقاط وموافقة المشرف
  // =========================================================
  const points = computed(() => (member.value ? quote.value?.points || null : null))

  const setPointsAmount = (amount) => {
    const max = points.value?.can_redeem ? points.value.max_amount : 0
    pointsAmount.value = Math.min(Math.max(0, round(amount)), max)
  }

  const now = useNow({ interval: 1000 })
  const approvalSeconds = computed(() =>
    approval.value ? Math.max(0, Math.ceil((approval.value.endsAt - now.value) / 1000)) : 0,
  )
  const isApproved = computed(
    () =>
      approvalSeconds.value > 0 &&
      approval.value.memberId === member.value?.id &&
      approval.value.amount >= pointsAmount.value,
  )

  const needsApproval = computed(
    () => pointsAmount.value > 0 && Boolean(points.value?.approval_required) && !isApproved.value,
  )

  const approve = async (supervisor, pin) => {
    const amount = pointsAmount.value
    const memberId = member.value.id
    const { data } = await service.approveRedemption({
      supervisor_id: supervisor.id,
      pin,
      member_id: memberId,
      amount,
    })
    approval.value = {
      token: data.data.approval_token,
      amount: data.data.amount,
      memberId,
      supervisorName: supervisor.name,
      endsAt: Date.now() + APPROVAL_SECONDS * 1000,
    }
  }

  // ما يمنع إتمام الدفع بالنقاط الآن
  const pointsProblem = computed(() => {
    if (pointsAmount.value <= 0) return ''
    if (points.value && pointsAmount.value < points.value.min_amount) {
      return `أقل ما يُدفع بالنقاط ${formatCurrency(points.value.min_amount)}.`
    }
    return needsApproval.value ? 'الدفع بالنقاط ينتظر موافقة المشرف.' : ''
  })

  const pointsPayment = () => {
    if (pointsAmount.value <= 0) return []
    const payment = { payment_method: 'points', amount: pointsAmount.value }
    return [isApproved.value ? { ...payment, approval_token: approval.value.token } : payment]
  }

  // =========================================================
  // الحفظ
  // =========================================================
  /** رفض يعالجه الكاشير من الشاشة نفسها دون أن يفقد ما كتبه. true إذا عولج */
  const recoverFrom = async (error) => {
    const errors = error.response?.data?.errors
    if (!isEnabled.value || !errors) return false

    if (errors.loyalty_quote) {
      const before = cart.grandTotal.value
      if (await requote()) {
        toast.warning(
          before === cart.grandTotal.value
            ? 'تغيّرت العروض. راجع الفاتورة ثم أكّد مرة أخرى.'
            : `تغيّر الإجمالي من ${formatCurrency(before)} إلى ${formatCurrency(cart.grandTotal.value)}. أخبر العميل ثم أكّد مرة أخرى.`,
        )
      }
      return true
    }
    if (errors.approval_token) {
      approval.value = null
      await requote()
      toast.warning([].concat(errors.approval_token)[0])
      return true
    }
    // الرصيد أو حد الدفع تغيّر من جهاز آخر
    if (pointsAmount.value > 0) requote()
    return false
  }

  const savedMessage = (sale) => {
    const loyalty = isEnabled.value ? sale?.loyalty : null
    if (!loyalty) return ''
    const balance = `رصيده الآن ${pointsText(loyalty.points_balance)}.`
    return loyalty.points_earned > 0
      ? ` كسب العميل ${pointsText(loyalty.points_earned)}، و${balance}`
      : ` ${balance}`
  }

  /** السلة المعلّقة تُحفظ بسعرها الأصلي دون الكود */
  const remindCode = () => {
    if (isEnabled.value && offerCode.value) {
      toast.info(`الكود ${offerCode.value} لا يُحفظ مع الطلب المعلّق. اكتبه مرة أخرى عند التحصيل.`)
    }
  }

  function reset() {
    clearTimeout(timer)
    card.value = null
    quote.value = null
    quotedInputs.value = null
    quoteError.value = ''
    offerCode.value = ''
    pointsAmount.value = 0
    approval.value = null
  }

  onBeforeUnmount(() => clearTimeout(timer))

  return reactive({
    isEnabled,
    member,
    quote,
    quoteError,
    isUpdating,
    savings,
    offerCode,
    setCode,
    addGift,
    addingGift,
    setMember,
    requote,
    ensureFresh,
    points,
    pointsAmount,
    setPointsAmount,
    approval,
    approvalSeconds,
    isApproved,
    needsApproval,
    approve,
    pointsProblem,
    pointsPayment,
    recoverFrom,
    savedMessage,
    remindCode,
    reset,
  })
}
