<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold text-text-primary">الربط المحاسبي للإعدادات</h1>
        <p class="text-sm text-text-muted mt-1">
          توجيه مفاتيح النظام (ERP Modules) إلى شجرة الحسابات الخاصة بالشركة أو إضافة مفاتيح مخصصة
        </p>
      </div>
      <AppButton v-if="canManageMappings" @click="openCreateModal" icon="plus">
        إضافة مفتاح ربط مخصص
      </AppButton>
    </div>

    <AccountMappingsFilter v-model:searchQuery="searchQuery" @update:searchQuery="onSearch" />

    <div
      v-if="Object.keys(groupedMappings).length > 0"
      class="flex gap-2 overflow-x-auto border-b border-surface-border pb-px scrollbar-hide"
    >
      <button
        v-for="(groupData, groupKey) in groupedMappings"
        :key="groupKey"
        @click="activeTab = groupKey"
        class="px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors flex items-center gap-2"
        :class="
          activeTab === groupKey
            ? 'border-primary text-primary'
            : 'border-transparent text-text-muted hover:text-text-primary hover:border-surface-border'
        "
      >
        <span>{{ getTabName(groupKey) }}</span>
        <span
          class="px-2 py-0.5 text-[10px] rounded-full font-bold"
          :class="
            activeTab === groupKey
              ? 'bg-primary/10 text-primary'
              : 'bg-surface-section border border-surface-border text-text-muted'
          "
        >
          {{ groupData.length }}
        </span>
      </button>
    </div>

    <AccountMappingsTable
      :mappings="filteredMappings"
      :loading="loading"
      @edit="openEditModal"
      @delete="openDeleteDialog"
      @row-clicked="openEditModal"
    />

    <AccountMappingModal
      v-if="isModalOpen"
      v-model="isModalOpen"
      :mapping="selectedMapping"
      :default-prefix="activeTab || 'hr'"
      :is-saving="isSaving"
      @save="handleSave"
    />

    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف مفتاح الربط المخصص"
      :message="`هل أنت متأكد من حذف مفتاح الربط (${mappingToDelete?.name}) [${mappingToDelete?.key}]؟ لن يتمكن النظام من استخدامه في قواعد جديدة.`"
      confirm-text="حذف نهائي"
      confirm-variant="danger"
      @confirmed="confirmDelete"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import { useAccountMappingStore } from '@/modules/accounting/stores/accountMappingStore'

import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AccountMappingsFilter from './AccountMappingsFilter.vue'
import AccountMappingsTable from './AccountMappingsTable.vue'
import AccountMappingModal from './AccountMappingModal.vue'

// -- إدارة الحالة --
const authStore = useAuthStore()
const mappingStore = useAccountMappingStore()
const toast = useToast()

const { mappings, loading, groupedMappings } = storeToRefs(mappingStore)

const canManageMappings = computed(
  () => authStore.can('account_mapping.manage') || authStore.can('account_mapping.update'),
)

// -- إدارة التبويبات (Tabs) --
const activeTab = ref('')

// قاموس المعيار الموحد لترجمة التبويبات (متوافق مع الـ Seeder الشامل والمفاتيح المخصصة)
const getTabName = (prefix) => {
  const dictionary = {
    treasury: 'الخزينة والبنوك',
    sales: 'المبيعات والعملاء',
    purchases: 'المشتريات والموردين',
    inventory: 'المخزون والمستودعات',
    tax: 'الضرائب',
    hr: 'الموارد البشرية والرواتب',
    assets: 'الأصول الثابتة',
    deferred: 'المقدمات والمستحقات',
    equity: 'حقوق الملكية',
    pos: 'نقاط البيع',
    projects: 'المشاريع والمقاولات',
    mfg: 'التصنيع والإنتاج',
    fleet: 'حركة السيارات',
    company: 'حسابات مشتركة',
    custom: 'مفاتيح مخصصة',
  }
  return dictionary[prefix] || prefix.toUpperCase()
}

// تحديد التبويب الأول كنشط افتراضياً عند تحميل البيانات
watch(
  groupedMappings,
  (newGroups) => {
    const keys = Object.keys(newGroups)
    if (keys.length > 0 && (!activeTab.value || !keys.includes(activeTab.value))) {
      activeTab.value = keys[0]
    }
  },
  { immediate: true },
)

// -- حالة الفلاتر والبحث محلياً --
const searchQuery = ref('')
let searchTimeout = null

const onSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {}, 300)
}

// التصفية تطبق فقط على المجموعات الموجودة في التبويب النشط
const filteredMappings = computed(() => {
  const currentTabData = groupedMappings.value[activeTab.value] || []

  if (!searchQuery.value) return currentTabData

  const query = searchQuery.value.toLowerCase()
  return currentTabData.filter(
    (m) =>
      m.name?.toLowerCase().includes(query) ||
      m.key?.toLowerCase().includes(query) ||
      m.account_name?.toLowerCase().includes(query) ||
      m.account_code?.toLowerCase().includes(query),
  )
})

// -- جلب البيانات --
onMounted(async () => {
  if (mappings.value.length === 0) {
    await mappingStore.fetchMappings()
  }
})

// -- إدارة المودال (إضافة وتعديل) --
const isModalOpen = ref(false)
const isSaving = ref(false)
const selectedMapping = ref(null)

const openCreateModal = () => {
  if (!canManageMappings.value) {
    toast.error('ليس لديك الصلاحية لإضافة مفاتيح الربط المحاسبي.')
    return
  }
  selectedMapping.value = null
  isModalOpen.value = true
}

const openEditModal = (mapping) => {
  if (!canManageMappings.value) {
    toast.error('ليس لديك الصلاحية لتعديل الربط المحاسبي.')
    return
  }
  selectedMapping.value = { ...mapping }
  isModalOpen.value = true
}

const handleSave = async (formData) => {
  isSaving.value = true
  try {
    if (formData.id) {
      await mappingStore.updateMapping(formData.id, {
        account_id: formData.account_id,
        name: formData.name,
      })
      toast.success('تم تحديث التوجيه المحاسبي بنجاح.')
    } else {
      const created = await mappingStore.createMapping({
        key: formData.key,
        name: formData.name,
        account_id: formData.account_id,
      })
      const createdPrefix = created?.key ? created.key.split('_')[0] : null
      if (createdPrefix) {
        activeTab.value = createdPrefix
      }
      toast.success('تم إنشاء مفتاح الربط المحاسبي المخصص بنجاح.')
    }
    isModalOpen.value = false
  } catch (error) {
    const validationErrors = error.response?.data?.errors
    const firstValidationMsg = validationErrors
      ? Object.values(validationErrors).flat()[0]
      : null
    const errorMessage = firstValidationMsg || error.response?.data?.message || 'حدث خطأ أثناء الحفظ.'
    toast.error(errorMessage)
  } finally {
    isSaving.value = false
  }
}

// -- إدارة الحذف للمفاتيح المخصصة --
const isDeleteDialogOpen = ref(false)
const mappingToDelete = ref(null)

const openDeleteDialog = (mapping) => {
  if (!canManageMappings.value || mapping?.is_system) {
    return
  }
  mappingToDelete.value = mapping
  isDeleteDialogOpen.value = true
}

const confirmDelete = async () => {
  if (!mappingToDelete.value) return
  try {
    await mappingStore.deleteMapping(mappingToDelete.value.id)
    toast.success('تم حذف مفتاح الربط المخصص بنجاح.')
  } catch (error) {
    const errorMessage = error.response?.data?.message || 'تعذر حذف مفتاح الربط.'
    toast.error(errorMessage)
  } finally {
    mappingToDelete.value = null
  }
}
</script>
