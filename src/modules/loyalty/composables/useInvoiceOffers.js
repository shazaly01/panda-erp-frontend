import { computed } from 'vue'
import { useBrandingStore } from '@/stores/brandingStore'
import service from '@/modules/loyalty/services/loyalty.service'

/**
 * تعديل فاتورة كاشير مرحّلة: عروضها تُحسب بوقت بيعها، ويحسبها الخادم قبل الحفظ
 */
export function useInvoiceOffers() {
  const branding = useBrandingStore()
  const isEnabled = computed(() => !branding.isModuleHidden('loyalty'))

  // ما بيع بالولاء يبقى حسابه بعروض وقته ولو أُغلق الولاء بعد بيعه
  const needsQuote = (invoice) =>
    (isEnabled.value || invoice.has_loyalty) &&
    invoice.channel === 'pos' &&
    invoice.posting_status === 'posted'

  /**
   * @param {object} payload الفاتورة كما ستُحفظ، ومعها invoice_id
   * @param {object[]} rows سطور الشاشة بترتيب payload.items
   * @returns {Promise<{changed: boolean, maxPoints: number|null}>} changed: تغيّر خصم سطر عما يراه المستخدم
   */
  const quoteEdit = async (payload, rows) => {
    const { data } = await service.quote(payload)
    let changed = false

    data.data.items.forEach((item, index) => {
      const row = rows[index]
      if (!item.loyalty_offer_id && !row.loyalty_offer_id) return
      if (
        Math.abs(item.discount_value - (Number(row.discount_value) || 0)) >= 0.005 ||
        item.discount_type !== row.discount_type
      ) {
        changed = true
      }
      row.loyalty_offer_id = item.loyalty_offer_id
      row.loyalty_offer_name = item.loyalty_offer_name || ''
      row.discount_type = item.discount_type
      row.discount_value = item.discount_value
    })

    return { changed, maxPoints: data.data.points?.max_amount ?? null }
  }

  return { needsQuote, quoteEdit }
}
