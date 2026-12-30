<!-- src/modules/kitchen/views/components/SectionFormDialog.vue -->
<template>
  <AppDialog
    :model-value="true"
    :title="sectionId ? 'تعديل القسم' : 'قسم جديد'"
    size="2xl"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <p v-if="loading" class="py-10 text-center text-text-muted">جارٍ التحميل...</p>
    <form v-else id="section-form" class="space-y-5" dir="rtl" @submit.prevent="save">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <AppInput
            id="section-name"
            v-model="form.name"
            label="اسم القسم"
            placeholder="مثل: الشاورما"
          />
          <AppFieldError :message="errors.name" />
        </div>
        <div>
          <AppDropdown
            id="section-center"
            v-model="form.cost_center_id"
            label="مركز التكلفة (المطعم)"
            :options="centers"
            option-label="label"
            placeholder="اختر مركز التكلفة"
          />
          <AppFieldError :message="errors.cost_center_id" />
        </div>
      </div>

      <div class="space-y-2">
        <div>
          <p class="text-sm font-bold text-text-primary">ما الذي يحضّره القسم؟</p>
          <p class="text-xs text-text-muted">
            عند بيع هذه الأصناف تُخصم مواد وصفتها من القسم. الأصناف الجاهزة كالمشروبات لا تتأثر.
          </p>
        </div>
        <AppCategoryTreeSelect
          id="section-categories"
          v-model="form.sell_category_ids"
          label="تصنيفات كاملة"
          :categories="categoryStore.categories"
          :loading="categoryStore.loading"
          multiple
          placeholder="اختر التصنيفات"
        />
        <AppFieldError :message="errors.sell_category_ids" />
        <ProductSearch
          id="section-products"
          label="أو أصناف محددة"
          placeholder="ابحث باسم الوجبة لإضافتها"
          :filters="{ can_be_sold: 1 }"
          @select="addSellProduct"
        />
        <div v-if="form.sell_products.length > 0" class="flex flex-wrap gap-2">
          <span
            v-for="product in form.sell_products"
            :key="product.id"
            class="inline-flex items-center gap-2 rounded-md border border-primary/25 bg-primary/10 px-2 py-1 text-xs font-bold text-primary"
          >
            {{ product.name }}
            <button
              type="button"
              class="hover:text-danger"
              :aria-label="`إزالة ${product.name}`"
              @click="remove(form.sell_products, product)"
            >
              ×
            </button>
          </span>
        </div>
        <AppFieldError :message="errors.sell_product_ids" />
      </div>

      <div class="space-y-2">
        <div>
          <p class="text-sm font-bold text-text-primary">المواد المهمة</p>
          <p class="text-xs text-text-muted">
            يجب عدّها في كل تسليم، مثل اللحم والجبن. باقي المواد اختيارية.
          </p>
        </div>
        <ProductSearch
          id="section-count-items"
          placeholder="ابحث باسم المادة لإضافتها"
          @select="addCountItem"
        />
        <div
          v-for="item in form.count_items"
          :key="item.product_id"
          class="flex items-center gap-3 rounded-lg border border-surface-border bg-surface-ground px-3 py-2"
        >
          <span class="flex-1 text-sm font-bold text-text-primary">{{ item.product_name }}</span>
          <div class="w-36">
            <AppDropdown
              :id="`count-item-unit-${item.product_id}`"
              v-model="item.product_unit_id"
              :options="item.units"
              :filter="false"
              :show-clear="false"
              placeholder="تُعد بـ"
            />
          </div>
          <button
            type="button"
            class="text-xs font-bold text-danger hover:underline"
            @click="remove(form.count_items, item)"
          >
            إزالة
          </button>
        </div>
        <AppFieldError :message="errors.count_items" />
      </div>

      <button
        v-if="!showMore"
        type="button"
        class="text-sm font-bold text-primary hover:underline"
        @click="showMore = true"
      >
        + إعدادات إضافية (نسبة السماح، حساب المصروف)
      </button>
      <template v-else>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <AppInput
              id="section-tolerance"
              v-model="form.tolerance_percent"
              type="number"
              min="0"
              max="100"
              step="0.01"
              label="نسبة الفرق المسموح بها %"
            />
            <AppFieldError :message="errors.tolerance_percent" />
          </div>
          <div v-if="authStore.can('account.view')">
            <AppDropdown
              id="section-account"
              v-model="form.expense_account_id"
              label="حساب مصروف المواد"
              :options="accounts"
              option-label="label"
              :placeholder="sectionId ? 'اختر الحساب' : 'يُنشأ تلقائياً باسم القسم'"
            />
            <AppFieldError :message="errors.expense_account_id" />
          </div>
        </div>
        <AppCheckbox
          id="section-expected"
          v-model="form.show_expected"
          label="إظهار الكمية المتوقعة للطباخ وقت الجرد"
        />
        <AppCheckbox
          v-if="sectionId"
          id="section-active"
          v-model="form.is_active"
          label="القسم يعمل"
        />
        <AppTextarea id="section-notes" v-model="form.notes" label="ملاحظات" rows="2" />
      </template>

      <AppFieldError :message="generalError" />
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
      <AppButton type="submit" form="section-form" :disabled="saving || loading || !canSave">
        {{ saving ? 'جارٍ الحفظ...' : 'حفظ' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppCategoryTreeSelect from '@/components/ui/AppCategoryTreeSelect.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import ProductSearch from '@/modules/kitchen/components/ProductSearch.vue'
import accountService from '@/modules/accounting/services/account.service'
import costCenterService from '@/modules/accounting/services/costCenter.service'
import { useCategoryStore } from '@/modules/inventory/stores/categoryStore'
import { errorMessage, useFormErrors } from '@/composables/useFormErrors'
import service from '@/modules/kitchen/services/kitchen.service'

const props = defineProps({
  sectionId: { type: Number, default: null },
})

const emit = defineEmits(['close', 'saved'])

const authStore = useAuthStore()
const categoryStore = useCategoryStore()
const toast = useToast()

const form = ref({
  name: '',
  cost_center_id: null,
  expense_account_id: null,
  tolerance_percent: 0,
  show_expected: false,
  is_active: true,
  notes: '',
  sell_category_ids: [],
  sell_products: [],
  count_items: [],
})
const centers = ref([])
const accounts = ref([])
const loading = ref(true)
const saving = ref(false)
const showMore = ref(Boolean(props.sectionId))
const { errors, generalError, clearErrors, showErrors } = useFormErrors([
  'name',
  'cost_center_id',
  'expense_account_id',
  'tolerance_percent',
  'sell_category_ids',
  'sell_product_ids',
  'count_items',
])

const flatten = (nodes, level = 0) =>
  nodes.flatMap((node) => [
    { id: node.id, label: `${'— '.repeat(level)}${node.name}` },
    ...flatten(node.children || [], level + 1),
  ])

const accountOption = (account) => ({ id: account.id, label: `${account.code} — ${account.name}` })

const loadAccounts = async () => {
  if (!authStore.can('account.view')) return
  const { data } = await accountService.get({ nature: 'debit' })
  accounts.value = data.data
    .filter((account) => account.type === 'expense' && account.is_transactional)
    .map(accountOption)
}

const loadSection = async () => {
  if (!props.sectionId) return
  const { data } = await service.findSection(props.sectionId)
  const section = data.data
  form.value = {
    name: section.name,
    cost_center_id: section.cost_center_id,
    expense_account_id: section.expense_account_id,
    tolerance_percent: section.tolerance_percent,
    show_expected: section.show_expected,
    is_active: section.is_active,
    notes: section.notes || '',
    sell_category_ids: section.sell_categories.map((item) => item.id),
    sell_products: section.sell_products,
    count_items: section.count_items,
  }
}

onMounted(async () => {
  try {
    const [centerTree] = await Promise.all([
      costCenterService.get(),
      categoryStore.fetchCategories(),
      loadAccounts(),
      loadSection(),
    ])
    centers.value = flatten(centerTree.data.data)
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل بيانات القسم.'))
    emit('close')
  } finally {
    loading.value = false
  }
})

const addSellProduct = (product) => {
  if (form.value.sell_products.some((item) => item.id === product.id)) return
  form.value.sell_products.push({ id: product.id, name: product.name })
}
const addCountItem = (product) => {
  if (form.value.count_items.some((item) => item.product_id === product.id)) return
  const units = (product.units || []).map((unit) => ({ id: unit.id, name: unit.unit_name }))
  const baseUnit = (product.units || []).find((unit) => unit.is_base_unit)
  form.value.count_items.push({
    product_id: product.id,
    product_name: product.name,
    product_unit_id: baseUnit?.id || units[0]?.id || null,
    units,
  })
}
const remove = (list, item) => list.splice(list.indexOf(item), 1)

const canSave = computed(() => Boolean(form.value.name.trim() && form.value.cost_center_id))

const save = async () => {
  if (saving.value || !canSave.value) return

  clearErrors()
  saving.value = true
  try {
    const { sell_products, count_items, ...fields } = form.value
    const payload = {
      ...fields,
      tolerance_percent: Number(fields.tolerance_percent) || 0,
      notes: fields.notes || null,
      sell_product_ids: sell_products.map((item) => item.id),
      count_items: count_items.map((item) => ({
        product_id: item.product_id,
        product_unit_id: item.product_unit_id,
      })),
    }
    const { data } = props.sectionId
      ? await service.updateSection(props.sectionId, payload)
      : await service.createSection(payload)
    toast.success(data.message)
    emit('close')
    emit('saved')
  } catch (error) {
    showErrors(error)
    showMore.value = true
  } finally {
    saving.value = false
  }
}
</script>
