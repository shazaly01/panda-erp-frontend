<!-- src/modules/kitchen/components/ProductSearch.vue -->
<!-- بحث عن صنف وإضافته لقائمة: اكتب الاسم ثم Enter أو اضغط النتيجة -->
<template>
  <div>
    <AppInput
      :id="id"
      v-model="searchText"
      :label="label"
      :placeholder="placeholder"
      @keydown.enter.prevent="choose(results[0])"
      @keydown.esc.stop="searchText = ''"
    />
    <ul
      v-if="results.length > 0"
      class="mt-1 max-h-48 overflow-y-auto rounded-lg border border-surface-border bg-surface-section"
    >
      <li v-for="product in results" :key="product.id">
        <button
          type="button"
          class="w-full px-3 py-2 text-right text-sm font-bold text-text-primary hover:bg-surface-ground focus:bg-surface-ground focus:outline-none"
          @click="choose(product)"
        >
          {{ product.name }}
        </button>
      </li>
    </ul>
    <p v-else-if="notFound" class="mt-1 text-xs text-text-muted">لا يوجد صنف بهذا الاسم.</p>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import AppInput from '@/components/ui/AppInput.vue'
import { errorMessage } from '@/composables/useFormErrors'
import productService from '@/modules/inventory/services/product.service'

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, default: '' },
  placeholder: { type: String, default: 'ابحث باسم الصنف' },
  // can_be_sold أو غيرها من فلاتر الأصناف
  filters: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['select'])

const toast = useToast()
const searchText = ref('')
const results = ref([])
const notFound = ref(false)
let timer = null

const search = async (text) => {
  try {
    const { data } = await productService.get({
      is_active: 1,
      per_page: 10,
      ...props.filters,
      search: text,
    })
    // المستخدم غيّر البحث قبل وصول الرد
    if (text !== searchText.value.trim()) return
    results.value = data.data
    notFound.value = data.data.length === 0
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر البحث عن الأصناف.'))
  }
}

watch(searchText, (value) => {
  clearTimeout(timer)
  results.value = []
  notFound.value = false
  const text = value.trim()
  if (text) timer = setTimeout(() => search(text), 300)
})
onBeforeUnmount(() => clearTimeout(timer))

const choose = (product) => {
  if (!product) return
  emit('select', product)
  searchText.value = ''
}
</script>
