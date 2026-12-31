<!-- src/modules/loyalty/views/offers/OfferItems.vue -->
<!-- أصناف العرض: أصناف بعينها أو تصنيفات كاملة أو كل الأصناف -->
<template>
  <div class="space-y-3">
    <template v-if="!disabled">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ProductSearch
          :id="`${id}-product`"
          label="صنف"
          placeholder="ابحث باسم الصنف لإضافته"
          :filters="{ can_be_sold: 1 }"
          @select="addProduct"
        />
        <AppCategoryTreeSelect
          :id="`${id}-category`"
          :model-value="null"
          label="أو تصنيف كامل"
          :categories="categories"
          placeholder="اختر تصنيفاً لإضافته"
          @update:model-value="addCategory"
        />
      </div>
      <button
        v-if="!hasAny"
        type="button"
        class="text-sm font-bold text-text-secondary underline-offset-4 hover:text-primary hover:underline"
        @click="$emit('update:rows', withQuantity ? [...rows, offerRow()] : [offerRow()])"
      >
        {{ withQuantity ? 'أو أي صنف في المحل' : 'أو كل أصناف المحل' }}
      </button>
    </template>

    <ul
      v-if="rows.length > 0"
      class="divide-y divide-surface-border rounded-xl border border-surface-border"
    >
      <li v-for="row in rows" :key="row.key" class="flex flex-wrap items-center gap-3 px-4 py-2.5">
        <span class="min-w-[8rem] flex-1">
          <span class="block text-sm font-bold text-text-primary">{{ row.title }}</span>
          <span v-if="row.category_id" class="text-xs text-text-secondary">تصنيف كامل</span>
        </span>
        <div v-if="withQuantity" class="w-24">
          <AppInput
            :id="`${id}-quantity-${row.key}`"
            :model-value="row.quantity"
            type="number"
            :disabled="disabled"
            input-class="text-center"
            @update:model-value="change(row, { quantity: $event })"
          />
        </div>
        <div v-if="row.product_id" class="w-36">
          <AppDropdown
            :id="`${id}-unit-${row.key}`"
            :model-value="row.product_unit_id"
            :options="row.units"
            :filter="false"
            :disabled="disabled || row.units.length === 0"
            :placeholder="withQuantity ? 'الوحدة الأساسية' : 'كل الوحدات'"
            @update:model-value="change(row, { product_unit_id: $event })"
          />
        </div>
        <button
          v-if="!disabled"
          type="button"
          class="text-xs font-bold hover:underline"
          :class="TONES.loss"
          @click="
            $emit(
              'update:rows',
              rows.filter((item) => item !== row),
            )
          "
        >
          إزالة
        </button>
      </li>
    </ul>
    <AppFieldError :message="error" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppCategoryTreeSelect from '@/components/ui/AppCategoryTreeSelect.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import ProductSearch from '@/modules/kitchen/components/ProductSearch.vue'
import { TONES } from '@/modules/loyalty/format'
import { offerRow, rowOfProduct } from '@/modules/loyalty/offerForm'

const props = defineProps({
  id: { type: String, required: true },
  rows: { type: Array, required: true },
  categories: { type: Array, default: () => [] },
  withQuantity: { type: Boolean, default: false }, // شراء الهدية بكميات
  disabled: { type: Boolean, default: false },
  error: { type: String, default: '' },
})
const emit = defineEmits(['update:rows'])

const isAny = (row) => !row.product_id && !row.category_id
const hasAny = computed(() => props.rows.some(isAny))

// «كل الأصناف» في عرض السعر يغني عن غيره، وإضافة صنف بعده تعني أن المستخدم يريد التحديد
const add = (row) => {
  const others = props.withQuantity ? props.rows : props.rows.filter((item) => !isAny(item))
  emit('update:rows', [...others, row])
}

const addProduct = (product) => {
  if (!props.rows.some((row) => row.product_id === product.id)) add(rowOfProduct(product))
}
const addCategory = (id) => {
  const category = props.categories.find((item) => Number(item.id) === Number(id))
  if (!category || props.rows.some((row) => row.category_id === category.id)) return
  add(offerRow({ category_id: category.id, title: category.name }))
}
const change = (row, values) =>
  emit(
    'update:rows',
    props.rows.map((item) => (item === row ? { ...row, ...values } : item)),
  )
</script>
