<!-- src/modules/sales/views/pos/components/PosCashierTopBar.vue -->
<template>
  <header
    class="bg-surface-header/90 border-b border-surface-border px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 shrink-0 z-30"
    dir="rtl"
  >
    <!-- اليمين: هوية نقطة البيع والوردية النشطة -->
    <div class="flex items-center gap-2.5 flex-wrap min-w-0">
      <div class="flex items-center gap-2 min-w-0">
        <div
          class="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-sm"
        >
          <Squares2X2Icon v-if="isTouchMenu" class="w-5 h-5" />
          <QrCodeIcon v-else class="w-5 h-5" />
        </div>

        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <h1
              class="text-sm font-black text-text-primary truncate max-w-[180px] sm:max-w-[240px]"
            >
              {{ terminal?.name || 'نقطة البيع' }}
            </h1>
            <AppBadge :variant="isTouchMenu ? 'primary' : 'info'" size="xs" pill>
              {{ isTouchMenu ? 'مطعم / لمس' : 'سوبرماركت / باركود' }}
            </AppBadge>
          </div>

          <div class="flex items-center gap-2 text-[11px] text-text-muted font-medium">
            <span class="font-mono font-bold text-text-secondary">
              {{ shift?.shift_number || `وردية #${shift?.id || ''}` }}
            </span>
            <span>•</span>
            <span class="truncate max-w-[140px]">{{ cashierName }}</span>
          </div>
        </div>
      </div>

      <!-- شارة المسودة / الطاولة النشطة قيد التعديل -->
      <div
        v-if="activeDraftId"
        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 text-xs font-bold"
      >
        <span>
          تعديل: {{ tableLabel ? `طاولة ${tableLabel}` : activeDraftNumber || `#${activeDraftId}` }}
        </span>
        <button
          type="button"
          class="text-amber-700 dark:text-amber-200 hover:text-danger transition-colors cursor-pointer mr-1"
          title="إلغاء تعديل المسودة والبدء بسلة جديدة"
          @click="$emit('clear-draft')"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- اليسار: أدوات الكاشير السريعة -->
    <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
      <!-- زر العميل (يعرض العميل المختار ويفتح نافذة التغيير/الفحص بالهاتف عند الحاجة فقط) -->
      <button
        type="button"
        class="px-2.5 py-1.5 rounded-lg text-xs font-bold border bg-surface-card hover:border-primary/60 text-text-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        :class="
          partnerId || customerNameText ? 'border-primary/50 text-primary' : 'border-surface-border'
        "
        title="تغيير العميل أو البحث برقم الهاتف"
        @click="openCustomerModal"
      >
        <UserIcon class="w-4 h-4 text-primary shrink-0" />
        <span class="max-w-[120px] truncate">{{ displayCustomerName }}</span>
      </button>

      <!-- زر السلال المعلّقة والطاولات المفتوحة -->
      <button
        type="button"
        class="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-surface-border bg-surface-card hover:border-primary/60 text-text-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer relative"
        @click="$emit('open-suspended')"
      >
        <InboxStackIcon class="w-4 h-4 text-primary shrink-0" />
        <span class="hidden sm:inline">
          {{ isTouchMenu ? 'الطاولات والمعلّق' : 'السلال المعلّقة' }}
        </span>
        <span
          v-if="suspendedCount > 0"
          class="px-1.5 py-0.2 min-w-[18px] text-center rounded-full bg-primary text-white text-[10px] font-mono font-black"
        >
          {{ suspendedCount }}
        </span>
      </button>

      <!-- زر معاينة آخر فاتورة -->
      <button
        v-if="lastSavedSale"
        type="button"
        class="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        title="معاينة آخر فاتورة تم ترحيلها"
        @click="$emit('open-last-preview')"
      >
        <ReceiptPercentIcon class="w-4 h-4 shrink-0" />
        <span class="hidden md:inline font-mono text-[11px]">
          {{ lastSavedSale.invoice_number || `#${lastSavedSale.id}` }}
        </span>
      </button>

      <!-- مفتاح المعاينة التلقائية المحفوظ في المتصفح -->
      <label
        class="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-surface-border bg-surface-card text-text-secondary hover:text-text-primary cursor-pointer select-none"
        title="فتح نافذة معاينة الفاتورة تلقائياً بعد كل عملية تحصيل"
      >
        <input
          type="checkbox"
          :checked="autoPreviewAfterSave"
          class="w-3.5 h-3.5 rounded border-surface-border text-primary focus:ring-primary/20 accent-primary cursor-pointer"
          @change="$emit('update:autoPreviewAfterSave', $event.target.checked)"
        />
        <span>معاينة تلقائية</span>
      </label>

      <!-- زر ملء الشاشة -->
      <button
        type="button"
        class="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-bold border border-surface-border bg-surface-card hover:bg-surface-section text-text-primary inline-flex items-center gap-1 transition-colors cursor-pointer"
        :title="isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'"
        @click="$emit('toggle-fullscreen')"
      >
        <ArrowsPointingInIcon v-if="isFullscreen" class="w-4 h-4 text-warning" />
        <ArrowsPointingOutIcon v-else class="w-4 h-4 text-primary" />
      </button>

      <!-- زر إقفال الوردية -->
      <button
        type="button"
        class="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        title="مطابقة وإقفال الوردية الحالية"
        @click="$emit('open-close-shift')"
      >
        <LockClosedIcon class="w-4 h-4 shrink-0" />
        <span class="hidden sm:inline">إقفال الوردية</span>
      </button>

      <!-- زر الخروج -->
      <button
        type="button"
        class="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-bold border border-danger/35 bg-danger/10 text-danger hover:bg-danger hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
        title="الخروج من شاشة الكاشير"
        @click="$emit('exit')"
      >
        <ArrowRightOnRectangleIcon class="w-4 h-4 shrink-0" />
        <span class="hidden xl:inline">خروج</span>
      </button>
    </div>

    <!-- نافذة اختيار العميل / البحث بالهاتف -->
    <AppDialog
      v-model="isCustomerModalOpen"
      title="تحديد عميل الفاتورة"
      size="md"
      border-color="border-primary"
    >
      <MemberFinder
        v-if="loyaltyEnabled"
        class="mb-4"
        allow-guest
        @selected="chooseMember"
        @enrolled="chooseMember"
        @guest="chooseGuest"
      />

      <component
        :is="loyaltyEnabled ? DetailsFold : 'div'"
        class="space-y-4"
        v-bind="loyaltyEnabled ? NO_PHONE_FOLD : {}"
      >
        <!-- البحث السريع برقم الهاتف -->
        <div v-if="!loyaltyEnabled" class="space-y-1.5">
          <label class="block text-xs font-bold text-text-secondary">
            البحث السريع برقم هاتف العميل
          </label>
          <div class="flex items-center gap-2">
            <input
              v-model="phoneQuery"
              type="text"
              dir="ltr"
              placeholder="09xxxxxxxx"
              class="flex-1 h-10 px-3 rounded-lg bg-surface-card border border-surface-border text-text-primary text-sm font-mono focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              @keydown.enter.prevent="searchByPhone"
            />
            <AppButton :disabled="searchingPhone || !phoneQuery.trim()" @click="searchByPhone">
              {{ searchingPhone ? 'بحث...' : 'فحص' }}
            </AppButton>
          </div>
        </div>

        <!-- اختيار من قائمة العملاء -->
        <CustomerDropdown
          id="pos-modal-customer-select"
          label="أو اختر عميلاً مسجلاً"
          :model-value="tempPartnerId"
          placeholder="العميل الافتراضي لنقطة البيع"
          :show-clear="true"
          @update:model-value="tempPartnerId = $event || null"
        />

        <!-- اسم نصي اختياري (مثلاً لطلبات التوصيل أو الزبون النقدي) -->
        <div class="space-y-1">
          <label class="block text-xs font-bold text-text-secondary">
            اسم الزبون النصي (اختياري)
          </label>
          <input
            v-model="tempCustomerNameText"
            type="text"
            placeholder="مثال: أحمد - توصيل شارع النيل..."
            class="w-full h-10 px-3 rounded-lg bg-surface-card border border-surface-border text-text-primary text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <AppButton v-if="loyaltyEnabled" class="w-full" @click="applyCustomerSelection">
          اعتماد العميل
        </AppButton>
      </component>

      <template #footer>
        <AppButton variant="secondary" @click="resetCustomerSelection">
          استعادة الافتراضي
        </AppButton>
        <AppButton v-if="!loyaltyEnabled" @click="applyCustomerSelection"> اعتماد العميل </AppButton>
      </template>
    </AppDialog>
  </header>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import {
  ArrowRightOnRectangleIcon,
  ArrowsPointingInIcon,
  ArrowsPointingOutIcon,
  InboxStackIcon,
  LockClosedIcon,
  QrCodeIcon,
  ReceiptPercentIcon,
  Squares2X2Icon,
  UserIcon,
} from '@heroicons/vue/24/outline'

import { useAuthStore } from '@/stores/authStore'
import { useCustomerStore } from '@/modules/sales/stores/customerStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import CustomerDropdown from '@/modules/sales/forms/CustomerDropdown.vue'
import DetailsFold from '@/modules/loyalty/components/DetailsFold.vue'
import MemberFinder from '@/modules/loyalty/components/MemberFinder.vue'

const props = defineProps({
  shift: { type: Object, default: null },
  terminal: { type: Object, default: null },
  activeDraftId: { type: [Number, String], default: null },
  activeDraftNumber: { type: String, default: '' },
  tableLabel: { type: String, default: '' },
  selectedPartner: { type: Object, default: null },
  partnerId: { type: [Number, String], default: null },
  customerNameText: { type: String, default: '' },
  suspendedCount: { type: Number, default: 0 },
  lastSavedSale: { type: Object, default: null },
  autoPreviewAfterSave: { type: Boolean, default: true },
  isFullscreen: { type: Boolean, default: false },
  loyaltyEnabled: { type: Boolean, default: false },
})

const emit = defineEmits([
  'open-suspended',
  'open-last-preview',
  'toggle-fullscreen',
  'open-close-shift',
  'exit',
  'clear-draft',
  'update:autoPreviewAfterSave',
  'update:partnerId',
  'update:customerNameText',
  'choose-member',
  'customer-dialog-closed',
])

const toast = useToast()
const authStore = useAuthStore()
const customerStore = useCustomerStore()

const isTouchMenu = computed(() => props.terminal?.ui_mode === 'touch_menu')

const cashierName = computed(
  () =>
    props.shift?.user?.name || authStore.user?.full_name || authStore.user?.username || 'الكاشير',
)

const displayCustomerName = computed(() => {
  if (props.customerNameText?.trim()) return props.customerNameText.trim()
  if (props.selectedPartner?.name) return props.selectedPartner.name
  return 'عميل نقدي'
})

// -- نافذة تحديد العميل --
const NO_PHONE_FOLD = {
  title: 'عميل بلا رقم هاتف',
  hint: 'من قائمة العملاء، أو اسم يُكتب على الفاتورة',
}
const isCustomerModalOpen = ref(false)
const phoneQuery = ref('')
const searchingPhone = ref(false)
const tempPartnerId = ref(null)
const tempCustomerNameText = ref('')

const openCustomerModal = () => {
  phoneQuery.value = props.selectedPartner?.phone || ''
  tempPartnerId.value = props.partnerId || null
  tempCustomerNameText.value = props.customerNameText || ''
  isCustomerModalOpen.value = true
}

defineExpose({ openCustomerModal })

watch(isCustomerModalOpen, (isOpen) => {
  if (!isOpen && props.loyaltyEnabled) emit('customer-dialog-closed')
})

// -- العضو الذي وُجد برقم هاتفه أو سُجّل الآن --
const useCustomer = (customer) => {
  if (!customerStore.getCustomerById(customer.id)) {
    customerStore.selectorCustomers.unshift(customer)
  }
  emit('update:partnerId', customer.id)
  emit('update:customerNameText', '')
  isCustomerModalOpen.value = false
}

const chooseMember = (member) => {
  useCustomer({ id: member.partner_id, name: member.name, phone: member.phone })
  emit('choose-member', member)
}

const chooseGuest = (partner) => useCustomer(partner)

const searchByPhone = async () => {
  const phone = phoneQuery.value.trim()
  if (!phone) return
  searchingPhone.value = true
  try {
    const res = await customerStore.findCustomerByPhone(phone)
    if (res?.found && res?.data) {
      tempPartnerId.value = res.data.id
      toast.success(`تم العثور على العميل: ${res.data.name}`)
    } else {
      toast.info('لم يتم العثور على عميل مسجل بهذا الرقم.')
    }
  } catch {
    toast.error('تعذر البحث برقم الهاتف.')
  } finally {
    searchingPhone.value = false
  }
}

const resetCustomerSelection = () => {
  tempPartnerId.value = null
  tempCustomerNameText.value = ''
  emit('update:partnerId', null)
  emit('update:customerNameText', '')
  isCustomerModalOpen.value = false
}

const applyCustomerSelection = () => {
  emit('update:partnerId', tempPartnerId.value || null)
  emit('update:customerNameText', tempCustomerNameText.value.trim())
  isCustomerModalOpen.value = false
}
</script>
