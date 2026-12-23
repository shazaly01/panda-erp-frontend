<!-- src/modules/accounting/views/reports/components/StatementDocumentPreview.vue -->
<!-- معاينة المستند المصدري لسطر كشف الحساب عبر نوافذ العرض المعتمدة في النظام -->
<template>
  <!-- النوافذ تبقى مركّبة: كل نافذة تجلب بياناتها عند تحوّل modelValue إلى true -->
  <JournalEntryViewModal v-model="openState.journal" :entry-id="previewIds.journal" />
  <VoucherViewModal v-model="openState.voucher" :voucher-id="previewIds.voucher" />
  <SalesInvoicePreviewModal v-model="openState.sales_invoice" :sale="salesInvoice" />
</template>

<script setup>
import { reactive, ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useToast } from 'vue-toastification'
import { useSalesInvoiceStore } from '@/modules/sales/stores/salesInvoiceStore'
import JournalEntryViewModal from '@/modules/accounting/views/journal-entries/components/JournalEntryViewModal.vue'
import VoucherViewModal from '@/modules/accounting/views/vouchers/components/VoucherViewModal.vue'
import SalesInvoicePreviewModal from '@/modules/sales/views/invoices/components/SalesInvoicePreviewModal.vue'

const toast = useToast()
const salesInvoiceStore = useSalesInvoiceStore()

const openState = reactive({ journal: false, voucher: false, sales_invoice: false })
const previewIds = reactive({ journal: 0, voucher: 0 })
const salesInvoice = ref(null)

const isOpen = computed(() => Object.values(openState).some(Boolean))

const closeAll = () => {
  Object.keys(openState).forEach((key) => {
    openState[key] = false
  })
}

/**
 * فتح معاينة مستند ناتج عن resolveStatementDocument
 */
const open = async (document) => {
  closeAll()
  await nextTick()

  if (document.preview === 'sales_invoice') {
    try {
      salesInvoice.value = await salesInvoiceStore.fetchInvoice(document.previewId)
      openState.sales_invoice = true
    } catch (err) {
      toast.error(err.response?.data?.message || 'تعذر جلب بيانات الفاتورة.')
    }
    return
  }

  // ضبط المعرّف أولاً ثم الفتح حتى تجلب النافذة المستند الصحيح
  previewIds[document.preview] = document.previewId
  await nextTick()
  openState[document.preview] = true
}

// إغلاق أي معاينة مفتوحة بمفتاح Esc لتسريع المراجعة من لوحة المفاتيح
const handleKeydown = (event) => {
  if (event.key === 'Escape' && isOpen.value) {
    closeAll()
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))

defineExpose({ open, isOpen })
</script>
