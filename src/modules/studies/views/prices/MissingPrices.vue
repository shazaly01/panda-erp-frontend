<!-- src/modules/studies/views/prices/MissingPrices.vue -->
<!-- أسعار تنتظرها الدراسات: يُكتب السعر مرة واحدة وإن احتاجته أكثر من دراسة -->
<template>
  <section class="rounded-xl border border-warning/40 bg-warning/5">
    <header class="border-b border-warning/30 px-4 py-3">
      <h2 class="text-sm font-bold text-text-primary">أسعار ناقصة ({{ rows.length }})</h2>
      <p class="text-xs text-text-muted">الدراسة لا تظهر في الولاية قبل أن تكتمل أسعارها.</p>
    </header>
    <ul class="divide-y divide-surface-border">
      <li
        v-for="row in rows"
        :key="row.key"
        class="grid grid-cols-1 gap-3 px-4 py-3 md:grid-cols-[1.3fr_1.2fr_1.5fr] md:items-center"
      >
        <div>
          <p class="text-sm font-bold text-text-primary">{{ row.name }}</p>
          <p class="text-xs text-text-muted">{{ row.type_label }} لكل {{ row.unit }}</p>
        </div>
        <p class="text-xs text-text-secondary">
          {{ row.studies.join('، ') }}
          <span class="block text-text-muted">{{ row.regions.map((r) => r.name).join('، ') }}</span>
        </p>
        <div v-if="canManage">
          <div class="flex items-center gap-2">
            <AppDropdown
              :id="`missing-region-${row.key}`"
              class="flex-1"
              :model-value="scopeOf(row)"
              :options="[{ id: ALL, name: 'كل الولايات' }, ...row.regions]"
              :filter="false"
              :show-clear="false"
              @update:model-value="changeScope(row, $event)"
            />
            <AppCurrencyInput
              :id="`missing-${row.key}`"
              data-price-input
              class="flex-1"
              :model-value="valueOf(target(row))"
              placeholder="السعر"
              input-class="placeholder:font-sans"
              :aria-label="`سعر ${row.name}`"
              @update:model-value="$emit('write', target(row), $event)"
            />
          </div>
          <AppFieldError :message="errorOf(target(row))" />
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { computed, reactive } from 'vue'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'

const ALL = 0

const props = defineProps({
  // [{ study, region, region_id, prices: [{ item_id, name, unit, type, type_label }] }]
  missing: { type: Array, required: true },
  canManage: { type: Boolean, default: false },
  valueOf: { type: Function, required: true },
  errorOf: { type: Function, required: true },
})

const emit = defineEmits(['write'])

const rows = computed(() => {
  const found = new Map()
  props.missing.forEach((group) => {
    group.prices.forEach((price) => {
      const key = `${price.item_id}-${price.type}`
      if (!found.has(key)) found.set(key, { ...price, key, studies: [], regions: [] })
      const row = found.get(key)
      if (!row.studies.includes(group.study)) row.studies.push(group.study)
      if (!row.regions.some((region) => region.id === group.region_id)) {
        row.regions.push({ id: group.region_id, name: group.region })
      }
    })
  })
  return [...found.values()]
})

// ولاية واحدة تنتظر السعر فهو سعرها، وأكثر من ولاية يبدأ بسعر عام
const scopes = reactive({})
const scopeOf = (row) => scopes[row.key] ?? (row.regions.length === 1 ? row.regions[0].id : ALL)
const target = (row) => ({ ...row, region_id: scopeOf(row) || null })

const changeScope = (row, scope) => {
  const price = props.valueOf(target(row))
  emit('write', target(row), null)
  scopes[row.key] = scope
  if (price) emit('write', target(row), price)
}
</script>
