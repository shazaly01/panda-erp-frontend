<!-- src/modules/studies/views/requests/SupplierTerms.vue -->
<!-- كم يعطيك كل مورد عن الزبون الذي توصله به -->
<template>
  <AppCard>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-text-secondary">
        سجّل الاتفاق مرة واحدة، وعمولة كل طلب بعده تُحسب وحدها.
      </p>
      <AppButton v-if="canManage" @click="editing = {}">+ اتفاق جديد</AppButton>
    </div>

    <AppTable
      :headers="HEADERS"
      :items="items"
      :is-loading="loading"
      :row-clickable="canManage"
      @row-click="editing = $event"
    >
      <template #cell-supplier="{ item }">
        <span class="block font-bold text-text-primary">{{ item.supplier_name }}</span>
        <span v-if="item.supplier_phone" class="text-xs text-text-muted" dir="ltr">
          {{ item.supplier_phone }}
        </span>
      </template>
      <template #cell-commission="{ item }">
        <span class="font-bold text-text-primary">{{ termsLabel(item) }}</span>
      </template>
      <template #cell-repeat="{ item }">
        <span class="text-text-secondary">
          {{ item.covers_repeat_orders ? 'نعم' : 'أول شراء فقط' }}
        </span>
      </template>
      <template #cell-actions="{ item }">
        <button
          v-if="canManage"
          type="button"
          class="text-xs font-bold text-danger hover:underline"
          @click.stop="deleting = item"
        >
          حذف
        </button>
      </template>
    </AppTable>

    <SupplierTermsDialog
      v-if="editing"
      :terms="editing.id ? editing : null"
      :taken-ids="items.map((item) => item.supplier_id)"
      @close="editing = null"
      @saved="finish"
    />
    <ConfirmDialog
      v-if="deleting"
      title="حذف الاتفاق"
      :message="`حذف اتفاق «${deleting.supplier_name}»؟ عمولات الطلبات السابقة تبقى كما هي.`"
      :action="() => service.removeTerms(deleting.id)"
      @close="deleting = null"
      @done="finish"
    />
  </AppCard>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTable from '@/components/ui/AppTable.vue'
import ConfirmDialog from '@/modules/studies/components/ConfirmDialog.vue'
import SupplierTermsDialog from './SupplierTermsDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { termsLabel } from '@/modules/studies/format'
import service from '@/modules/studies/services/requests.service'

const HEADERS = [
  { key: 'supplier', label: 'المورد' },
  { key: 'commission', label: 'العمولة' },
  { key: 'repeat', label: 'تشمل الشراء المتكرر؟' },
  { key: 'notes', label: 'ملاحظات' },
  { key: 'actions', label: '' },
]

const toast = useToast()
const authStore = useAuthStore()
const canManage = computed(
  () => authStore.can('studies.requests.manage') && authStore.can('core.partners.view'),
)
const items = ref([])
const loading = ref(true)
const editing = ref(null)
const deleting = ref(null)

const load = async () => {
  try {
    items.value = (await service.terms()).data.data
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل الاتفاقات.'))
  } finally {
    loading.value = false
  }
}
onMounted(load)

const finish = () => {
  editing.value = null
  deleting.value = null
  load()
}
</script>
